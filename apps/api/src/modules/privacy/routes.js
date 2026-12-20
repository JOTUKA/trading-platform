import { Router } from "express";
import bcrypt from "bcryptjs";
import { pool } from "../../db/index.js";
import { requireAuth } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { ensureAccount, getBalance } from "../ledger/service.js";
import { checkSecondFactor } from "../security/service.js";

const router = Router();
router.use(requireAuth);

router.get("/export", async (req, res, next) => {
  try {
    const id = req.user.id;
    const q = (sql) => pool.query(sql, [id]).then((r) => r.rows);
    const [profile, consents, contracts, payments, wallet, activity] = await Promise.all([
      q("SELECT email, full_name, phone, country, to_char(date_of_birth,'YYYY-MM-DD') AS date_of_birth, kyc_status, referral_code, created_at FROM users WHERE id=$1"),
      q("SELECT doc_slug, doc_version, accepted_at, ip FROM user_consents WHERE user_id=$1 ORDER BY id"),
      q("SELECT id, symbol, type, barrier, stake, payout, duration_ticks, status, exit_price, exit_digit, created_at, settled_at FROM contracts WHERE user_id=$1 ORDER BY created_at"),
      q("SELECT kind, amount_usd, amount_kes, phone, status, receipt, created_at FROM payments WHERE user_id=$1 ORDER BY created_at"),
      q("SELECT t.kind, e.amount, t.created_at FROM ledger_entries e JOIN ledger_transactions t ON t.id=e.transaction_id JOIN accounts a ON a.id=e.account_id WHERE a.user_id=$1 AND a.type='user_wallet' ORDER BY e.id"),
      q("SELECT action, ip, created_at FROM audit_log WHERE user_id=$1 ORDER BY id DESC LIMIT 500"),
    ]);
    await audit(req, "data_exported");
    res.setHeader("Content-Disposition", 'attachment; filename="my-data.json"');
    res.json({ exportedAt: new Date().toISOString(), profile: profile[0], consents, contracts, payments, walletHistory: wallet, accountActivity: activity });
  } catch (e) {
    next(e);
  }
});

// Closes the account and anonymises personal data. Financial records are kept because the law requires it.
router.post("/delete", async (req, res, next) => {
  const client = await pool.connect();
  try {
    const { rows } = await pool.query("SELECT * FROM users WHERE id=$1 AND tenant_id=$2", [req.user.id, req.tenant.id]);
    const u = rows[0];
    if (!u || u.deleted_at) return res.status(400).json({ error: "Account not found" });
    if (req.body?.confirm !== "DELETE") return res.status(400).json({ error: "Type DELETE to confirm" });
    if (u.password_hash && !(await bcrypt.compare(req.body?.password || "", u.password_hash))) {
      return res.status(401).json({ error: "Incorrect password" });
    }
    if (u.totp_enabled && !(await checkSecondFactor(u, req.body?.code))) {
      return res.status(401).json({ error: "Invalid authenticator code" });
    }

    const wallet = await ensureAccount(pool, req.tenant.id, "user_wallet", u.id);
    if (Number(await getBalance(pool, wallet)) > 0) {
      return res.status(400).json({ error: "Withdraw your balance before closing your account" });
    }
    const open = await pool.query("SELECT 1 FROM contracts WHERE user_id=$1 AND status='open' LIMIT 1", [u.id]);
    const pending = await pool.query("SELECT 1 FROM payments WHERE user_id=$1 AND status='pending' LIMIT 1", [u.id]);
    if (open.rowCount || pending.rowCount) {
      return res.status(400).json({ error: "Wait for open trades and pending payments to finish first" });
    }

    await client.query("BEGIN");
    await client.query(
      `UPDATE users SET email = 'deleted-' || id || '@deleted.invalid', full_name=NULL, phone=NULL, date_of_birth=NULL,
         google_id=NULL, password_hash=NULL, totp_secret_enc=NULL, totp_enabled=false, deleted_at=now()
       WHERE id=$1`,
      [u.id]
    );
    await client.query("UPDATE users SET referred_by=NULL WHERE referred_by=$1", [u.id]);
    await client.query("DELETE FROM recovery_codes WHERE user_id=$1", [u.id]);
    await client.query("COMMIT");
    await audit(req, "account_closed", { userId: u.id });
    res.json({ ok: true });
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    next(e);
  } finally {
    client.release();
  }
});

export default router;
