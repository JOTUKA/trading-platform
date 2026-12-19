import crypto from "crypto";
import { pool } from "../../db/index.js";
import { ensureAccount, lockAndCheckFunds, postTransaction } from "../ledger/service.js";
import * as mock from "./providers/mock.js";
import * as mpesa from "./providers/mpesa.js";

const bad = (m, s = 400) => Object.assign(new Error(m), { status: s });

export const providerName = () => (process.env.PAYMENTS_PROVIDER === "mpesa" ? "mpesa" : "mock");
const provider = () => (providerName() === "mpesa" ? mpesa : mock);

export const paymentSettings = (s = {}) => ({
  minDeposit: s.minDeposit ?? 10,
  maxDeposit: s.maxDeposit ?? 1000,
  minWithdrawal: s.minWithdrawal ?? 1000,
  kesPerUsd: s.kesPerUsd ?? 129,
});

export function normalizePhone(p) {
  let s = String(p || "").replace(/[\s\-+]/g, "");
  if (/^0[17]\d{8}$/.test(s)) s = "254" + s.slice(1);
  else if (/^[17]\d{8}$/.test(s)) s = "254" + s;
  return /^254[17]\d{8}$/.test(s) ? s : null;
}

function parseAmount(amount) {
  const usd = Number(amount);
  if (!Number.isFinite(usd) || Math.round(usd * 100) / 100 !== usd) throw bad("Invalid amount");
  return usd;
}

const keyOf = (k) => String(k || crypto.randomUUID()).slice(0, 100);

export async function createDeposit({ tenant, userId, amount, phone, key }) {
  const s = paymentSettings(tenant.settings);
  const usd = parseAmount(amount);
  if (usd < s.minDeposit || usd > s.maxDeposit) throw bad(`Deposit must be between ${s.minDeposit} and ${s.maxDeposit}`);
  const msisdn = normalizePhone(phone);
  if (!msisdn) throw bad("Enter a valid Safaricom number, e.g. 0712345678");
  const kes = Math.ceil(usd * s.kesPerUsd);
  const idem = keyOf(key);

  const ins = await pool.query(
    `INSERT INTO payments (tenant_id,user_id,kind,amount_usd,amount_kes,phone,provider,idempotency_key)
     VALUES ($1,$2,'deposit',$3,$4,$5,$6,$7)
     ON CONFLICT (tenant_id,user_id,idempotency_key) DO NOTHING RETURNING *`,
    [tenant.id, userId, usd, kes, msisdn, providerName(), idem]
  );
  if (!ins.rows[0]) {
    const ex = await pool.query(
      "SELECT * FROM payments WHERE tenant_id=$1 AND user_id=$2 AND idempotency_key=$3",
      [tenant.id, userId, idem]
    );
    return ex.rows[0];
  }
  const p = ins.rows[0];

  try {
    const { providerRef } = await provider().initiateDeposit({ payment: p, phone: msisdn, amountKes: kes });
    await pool.query("UPDATE payments SET provider_ref=$2, updated_at=now() WHERE id=$1", [p.id, providerRef]);
    p.provider_ref = providerRef;
    if (providerName() === "mock") {
      setTimeout(
        () => completeDeposit({ ref: providerRef, paidKes: kes, receipt: "MOCK" + p.id.slice(0, 6).toUpperCase() }).catch(console.error),
        3000
      );
    }
  } catch (e) {
    await pool.query("UPDATE payments SET status='failed', failure_reason=$2, updated_at=now() WHERE id=$1", [
      p.id,
      String(e.message).slice(0, 200),
    ]);
    throw bad(`Could not start payment: ${e.message}`, 502);
  }
  return p;
}

export async function completeDeposit({ ref, paidKes, receipt }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      "SELECT * FROM payments WHERE provider_ref=$1 AND kind='deposit' FOR UPDATE",
      [ref]
    );
    const p = rows[0];
    if (!p || p.status !== "pending") {
      await client.query("ROLLBACK");
      return false;
    }
    if (Number(paidKes) < p.amount_kes) {
      await client.query(
        "UPDATE payments SET status='failed', failure_reason='Amount mismatch - review manually', receipt=$2, updated_at=now() WHERE id=$1",
        [p.id, receipt || null]
      );
      await client.query("COMMIT");
      return false;
    }
    const wallet = await ensureAccount(client, p.tenant_id, "user_wallet", p.user_id);
    const external = await ensureAccount(client, p.tenant_id, "external");
    await postTransaction(client, {
      tenantId: p.tenant_id,
      kind: "deposit",
      idempotencyKey: `deposit:${p.id}`,
      entries: [
        { accountId: external, amount: -Number(p.amount_usd) },
        { accountId: wallet, amount: Number(p.amount_usd) },
      ],
      metadata: { paymentId: p.id, receipt },
    });
    await client.query("UPDATE payments SET status='completed', receipt=$2, updated_at=now() WHERE id=$1", [p.id, receipt || null]);
    await client.query("COMMIT");
    return true;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export async function failDeposit({ ref, reason }) {
  await pool.query(
    "UPDATE payments SET status='failed', failure_reason=$2, updated_at=now() WHERE provider_ref=$1 AND kind='deposit' AND status='pending'",
    [ref, String(reason || "Cancelled").slice(0, 200)]
  );
}

export async function createWithdrawal({ tenant, userId, amount, phone, key }) {
  const s = paymentSettings(tenant.settings);
  const usd = parseAmount(amount);
  if (usd < s.minWithdrawal) throw bad(`Minimum withdrawal is ${s.minWithdrawal}`);
  const msisdn = normalizePhone(phone);
  if (!msisdn) throw bad("Enter a valid Safaricom number, e.g. 0712345678");
  const kes = Math.floor(usd * s.kesPerUsd);
  const idem = keyOf(key);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const wallet = await ensureAccount(client, tenant.id, "user_wallet", userId);
    const hold = await ensureAccount(client, tenant.id, "withdrawal_hold");
    await client.query("SELECT id FROM accounts WHERE id=$1 FOR UPDATE", [wallet]);

    const dup = await client.query(
      "SELECT * FROM payments WHERE tenant_id=$1 AND user_id=$2 AND idempotency_key=$3",
      [tenant.id, userId, idem]
    );
    if (dup.rows[0]) {
      await client.query("ROLLBACK");
      return dup.rows[0];
    }

    await lockAndCheckFunds(client, wallet, usd);
    const ins = await client.query(
      `INSERT INTO payments (tenant_id,user_id,kind,amount_usd,amount_kes,phone,provider,idempotency_key)
       VALUES ($1,$2,'withdrawal',$3,$4,$5,$6,$7) RETURNING *`,
      [tenant.id, userId, usd, kes, msisdn, providerName(), idem]
    );
    const p = ins.rows[0];
    await postTransaction(client, {
      tenantId: tenant.id,
      kind: "withdrawal",
      idempotencyKey: `wd:${p.id}:hold`,
      entries: [
        { accountId: wallet, amount: -usd },
        { accountId: hold, amount: usd },
      ],
      metadata: { paymentId: p.id },
    });
    await client.query("COMMIT");
    return p;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}

export async function resolveWithdrawal({ tenantId, id, approve, adminId }) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      "SELECT * FROM payments WHERE id=$1 AND tenant_id=$2 AND kind='withdrawal' FOR UPDATE",
      [id, tenantId]
    );
    const p = rows[0];
    if (!p) throw bad("Withdrawal not found", 404);
    if (p.status !== "pending") throw bad("Already processed", 409);

    const hold = await ensureAccount(client, tenantId, "withdrawal_hold");
    const amount = Number(p.amount_usd);

    if (approve) {
      const external = await ensureAccount(client, tenantId, "external");
      await postTransaction(client, {
        tenantId,
        kind: "withdrawal_paid",
        idempotencyKey: `wd:${p.id}:paid`,
        entries: [
          { accountId: hold, amount: -amount },
          { accountId: external, amount },
        ],
        metadata: { paymentId: p.id },
      });
    } else {
      const wallet = await ensureAccount(client, tenantId, "user_wallet", p.user_id);
      await postTransaction(client, {
        tenantId,
        kind: "withdrawal_refund",
        idempotencyKey: `wd:${p.id}:reject`,
        entries: [
          { accountId: hold, amount: -amount },
          { accountId: wallet, amount },
        ],
        metadata: { paymentId: p.id },
      });
    }
    await client.query(
      "UPDATE payments SET status=$2, resolved_by=$3, updated_at=now() WHERE id=$1",
      [p.id, approve ? "completed" : "rejected", adminId]
    );
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
