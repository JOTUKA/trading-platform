import crypto from "crypto";
import { pool } from "../../db/index.js";
import { SYMBOLS, CONTRACT_TYPES, validateContract, quotePayout } from "@platform/engine";
import { ensureAccount, lockAndCheckFunds, postTransaction } from "../ledger/service.js";

const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });

export const tenantLimits = (s = {}) => ({
  houseEdge: s.houseEdge ?? 0.05,
  minStake: s.minStake ?? 0.5,
  maxStake: s.maxStake ?? 1000,
});

export async function buyContract({ tenant, userId, input }) {
  const { houseEdge, minStake, maxStake } = tenantLimits(tenant.settings);
  const { symbol, type } = input;
  const stake = Number(input.stake);
  const duration = Number(input.durationTicks);

  if (!SYMBOLS.some((s) => s.symbol === symbol)) throw bad("Unknown market");
  const def = CONTRACT_TYPES[type];
  const barrier = def && def.needsBarrier ? Number(input.barrier) : null;
  const err = validateContract(type, barrier);
  if (err) throw bad(err);
  if (!Number.isInteger(duration) || duration < 1 || duration > 10) throw bad("Duration must be 1 to 10 ticks");
  if (!Number.isFinite(stake) || Math.round(stake * 100) / 100 !== stake) throw bad("Invalid stake");
  if (stake < minStake || stake > maxStake) throw bad(`Stake must be between ${minStake} and ${maxStake}`);

  const key = String(input.idempotencyKey || crypto.randomUUID()).slice(0, 100);
  const payout = quotePayout(type, barrier, stake, houseEdge);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const wallet = await ensureAccount(client, tenant.id, "user_wallet", userId);
    const house = await ensureAccount(client, tenant.id, "house");

    // Lock the wallet first so concurrent or repeated requests are serialized
    await client.query("SELECT id FROM accounts WHERE id=$1 FOR UPDATE", [wallet]);

    const dup = await client.query(
      "SELECT * FROM contracts WHERE tenant_id=$1 AND user_id=$2 AND idempotency_key=$3",
      [tenant.id, userId, key]
    );
    if (dup.rows[0]) {
      await client.query("ROLLBACK");
      return { duplicate: true, contract: dup.rows[0] };
    }

    await lockAndCheckFunds(client, wallet, stake);

    const ins = await client.query(
      `INSERT INTO contracts (tenant_id, user_id, idempotency_key, symbol, type, barrier, stake, payout, duration_ticks, start_ms)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [tenant.id, userId, key, symbol, type, barrier, stake, payout, duration, Date.now()]
    );
    const contract = ins.rows[0];

    await postTransaction(client, {
      tenantId: tenant.id,
      kind: "stake",
      idempotencyKey: `buy:${contract.id}`,
      entries: [
        { accountId: wallet, amount: -stake },
        { accountId: house, amount: stake },
      ],
      metadata: { contractId: contract.id },
    });

    await client.query("COMMIT");
    return { duplicate: false, contract };
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
