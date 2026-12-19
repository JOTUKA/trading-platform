import { Router } from "express";
import { pool } from "../../db/index.js";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import { resolveWithdrawal } from "../payments/service.js";

const router = Router();
router.use(requireAuth, requireRole("tenant_admin", "super_admin"));

router.get("/withdrawals", async (req, res, next) => {
  try {
    const status = ["pending", "completed", "rejected"].includes(req.query.status) ? req.query.status : "pending";
    const { rows } = await pool.query(
      `SELECT p.id, p.amount_usd, p.amount_kes, p.phone, p.status, p.created_at, u.email
       FROM payments p JOIN users u ON u.id = p.user_id
       WHERE p.tenant_id=$1 AND p.kind='withdrawal' AND p.status=$2
       ORDER BY p.created_at ASC LIMIT 100`,
      [req.tenant.id, status]
    );
    res.json({
      withdrawals: rows.map((r) => ({
        id: r.id,
        email: r.email,
        phone: r.phone,
        amountUsd: Number(r.amount_usd),
        amountKes: r.amount_kes,
        status: r.status,
        createdAt: r.created_at,
      })),
    });
  } catch (e) {
    next(e);
  }
});

const act = (approve) => async (req, res, next) => {
  try {
    await resolveWithdrawal({ tenantId: req.tenant.id, id: req.params.id, approve, adminId: req.user.id });
    res.json({ ok: true });
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    next(e);
  }
};

router.post("/withdrawals/:id/approve", act(true));
router.post("/withdrawals/:id/reject", act(false));

export default router;
