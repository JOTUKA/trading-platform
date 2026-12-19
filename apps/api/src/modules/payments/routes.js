import { Router } from "express";
import { pool } from "../../db/index.js";
import { requireAuth } from "../../middleware/auth.js";
import { createDeposit, createWithdrawal, paymentSettings, providerName } from "./service.js";

const router = Router();
router.use(requireAuth);

const dto = (p) => ({
  id: p.id,
  kind: p.kind,
  amountUsd: Number(p.amount_usd),
  amountKes: p.amount_kes,
  status: p.status,
  receipt: p.receipt,
  failureReason: p.failure_reason,
  createdAt: p.created_at,
});

const fail = (e, res, next) => {
  if (e.status) return res.status(e.status).json({ error: e.message });
  if (e.message === "Insufficient funds") return res.status(400).json({ error: e.message });
  next(e);
};

router.get("/config", (req, res) => {
  res.json({ ...paymentSettings(req.tenant.settings), provider: providerName() });
});

router.get("/", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM payments WHERE tenant_id=$1 AND user_id=$2 ORDER BY created_at DESC LIMIT 30",
      [req.tenant.id, req.user.id]
    );
    res.json({ payments: rows.map(dto) });
  } catch (e) {
    next(e);
  }
});

router.post("/deposits", async (req, res, next) => {
  try {
    const p = await createDeposit({
      tenant: req.tenant,
      userId: req.user.id,
      amount: req.body?.amount,
      phone: req.body?.phone,
      key: req.body?.idempotencyKey,
    });
    res.status(201).json({ payment: dto(p) });
  } catch (e) {
    fail(e, res, next);
  }
});

router.post("/withdrawals", async (req, res, next) => {
  try {
    const p = await createWithdrawal({
      tenant: req.tenant,
      userId: req.user.id,
      amount: req.body?.amount,
      phone: req.body?.phone,
      key: req.body?.idempotencyKey,
    });
    res.status(201).json({ payment: dto(p) });
  } catch (e) {
    fail(e, res, next);
  }
});

export default router;
