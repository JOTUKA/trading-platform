import { Router } from "express";
import { pool } from "../../db/index.js";
import { requireAuth } from "../../middleware/auth.js";
import { SYMBOLS } from "@platform/engine";
import { buyContract, tenantLimits } from "./service.js";

const router = Router();
router.use(requireAuth);

const dto = (c) => ({
  id: c.id,
  symbol: c.symbol,
  type: c.type,
  barrier: c.barrier,
  stake: Number(c.stake),
  payout: Number(c.payout),
  durationTicks: c.duration_ticks,
  ticksSeen: c.ticks_seen,
  status: c.status,
  exitPrice: c.exit_price === null ? null : Number(c.exit_price),
  exitDigit: c.exit_digit,
  createdAt: c.created_at,
  settledAt: c.settled_at,
});

const fail = (e, res, next) => {
  if (e.status) return res.status(e.status).json({ error: e.message });
  if (e.message === "Insufficient funds") return res.status(400).json({ error: e.message });
  next(e);
};

router.get("/config", (req, res) => {
  res.json({
    ...tenantLimits(req.tenant.settings),
    symbols: SYMBOLS.map(({ symbol, name }) => ({ symbol, name })),
  });
});

router.get("/", async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    const { rows } = await pool.query(
      "SELECT * FROM contracts WHERE tenant_id=$1 AND user_id=$2 ORDER BY created_at DESC LIMIT $3",
      [req.tenant.id, req.user.id, limit]
    );
    res.json({ contracts: rows.map(dto) });
  } catch (e) {
    next(e);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const r = await buyContract({ tenant: req.tenant, userId: req.user.id, input: req.body || {} });
    res.status(r.duplicate ? 200 : 201).json({ contract: dto(r.contract), duplicate: r.duplicate });
  } catch (e) {
    fail(e, res, next);
  }
});

export default router;
