import { Router } from "express";
import { pool } from "../../db/index.js";
import { requireAuth } from "../../middleware/auth.js";
import { ensureAccount } from "../ledger/service.js";

const router = Router();
router.use(requireAuth);

const mask = (email) => {
  const [name, domain] = email.split("@");
  return `${name[0]}${"*".repeat(Math.max(name.length - 1, 2))}@${domain}`;
};

router.get("/", async (req, res, next) => {
  try {
    const s = req.tenant.settings || {};
    const edge = s.houseEdge ?? 0.05;
    const rate = s.referralRate ?? 0;
    const levels = Math.min(Math.max(s.referralLevels ?? 1, 0), 2);

    const wallet = await ensureAccount(pool, req.tenant.id, "user_wallet", req.user.id);
    const me = await pool.query("SELECT referral_code FROM users WHERE id=$1", [req.user.id]);

    const total = await pool.query(
      `SELECT COALESCE(SUM(e.amount),0)::text AS total
       FROM ledger_entries e JOIN ledger_transactions t ON t.id = e.transaction_id
       WHERE e.account_id=$1 AND t.kind='referral'`,
      [wallet]
    );

    const direct = await pool.query(
      `SELECT u.id, u.email, u.created_at,
         COALESCE((SELECT SUM(e.amount) FROM ledger_entries e
                   JOIN ledger_transactions t ON t.id = e.transaction_id
                   WHERE e.account_id=$2 AND t.kind='referral'
                     AND t.metadata->>'fromUserId' = u.id::text), 0)::text AS earned
       FROM users u
       WHERE u.tenant_id=$1 AND u.referred_by=$3
       ORDER BY u.created_at DESC LIMIT 100`,
      [req.tenant.id, wallet, req.user.id]
    );

    const second = await pool.query(
      `SELECT COUNT(*)::int AS n FROM users
       WHERE tenant_id=$1 AND referred_by IN (SELECT id FROM users WHERE referred_by=$2)`,
      [req.tenant.id, req.user.id]
    );

    const level1Percent = Number((rate * edge * 100).toFixed(3));
    res.json({
      code: me.rows[0].referral_code,
      levels,
      level1Percent,
      level2Percent: Number((level1Percent / 2).toFixed(3)),
      totalEarned: total.rows[0].total,
      secondLevelCount: second.rows[0].n,
      referrals: direct.rows.map((r) => ({
        id: r.id,
        email: mask(r.email),
        joinedAt: r.created_at,
        earned: r.earned,
      })),
    });
  } catch (e) {
    next(e);
  }
});

export default router;
