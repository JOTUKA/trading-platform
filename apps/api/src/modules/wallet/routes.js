import { Router } from "express";
import crypto from "crypto";
import { pool } from "../../db/index.js";
import { requireAuth } from "../../middleware/auth.js";
import { ensureAccount, getBalance, postTransaction } from "../ledger/service.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const accountId = await ensureAccount(pool, req.tenant.id, "user_wallet", req.user.id);
    const balance = await getBalance(pool, accountId);
    res.json({ balance, currency: req.tenant.settings.currency });
  } catch (e) {
    next(e);
  }
});

router.get("/transactions", async (req, res, next) => {
  try {
    const accountId = await ensureAccount(pool, req.tenant.id, "user_wallet", req.user.id);
    const { rows } = await pool.query(
      `SELECT t.id, t.kind, t.created_at, e.amount::text AS amount
       FROM ledger_entries e JOIN ledger_transactions t ON t.id = e.transaction_id
       WHERE e.account_id = $1 ORDER BY e.id DESC LIMIT 50`,
      [accountId]
    );
    res.json({ transactions: rows });
  } catch (e) {
    next(e);
  }
});

router.post("/dev-credit", async (req, res, next) => {
  if (process.env.NODE_ENV === "production") return res.status(404).json({ error: "Not found" });
  const amount = Number(req.body?.amount);
  if (!(amount > 0) || amount > 10000) return res.status(400).json({ error: "Amount must be between 0 and 10000" });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const wallet = await ensureAccount(client, req.tenant.id, "user_wallet", req.user.id);
    const external = await ensureAccount(client, req.tenant.id, "external");
    const key = `${req.user.id}:${req.headers["idempotency-key"] || crypto.randomUUID()}`;
    const r = await postTransaction(client, {
      tenantId: req.tenant.id,
      kind: "dev_credit",
      idempotencyKey: key,
      entries: [
        { accountId: external, amount: -amount },
        { accountId: wallet, amount },
      ],
    });
    await client.query("COMMIT");
    res.status(r.duplicate ? 200 : 201).json({ ok: true, duplicate: r.duplicate });
  } catch (e) {
    await client.query("ROLLBACK");
    next(e);
  } finally {
    client.release();
  }
});

export default router;
