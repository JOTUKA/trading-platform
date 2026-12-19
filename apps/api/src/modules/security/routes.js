import { Router } from "express";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import QRCode from "qrcode";
import { pool } from "../../db/index.js";
import { requireAuth } from "../../middleware/auth.js";
import { encrypt, decrypt, sha256 } from "../../lib/crypto.js";
import { newSecret, verifyTotp, keyUri } from "../../lib/totp.js";
import { audit } from "../../lib/audit.js";
import { checkSecondFactor } from "./service.js";

const router = Router();
router.use(requireAuth);

const getUser = async (req) =>
  (await pool.query("SELECT * FROM users WHERE id=$1 AND tenant_id=$2", [req.user.id, req.tenant.id])).rows[0];

router.get("/status", async (req, res, next) => {
  try {
    const u = await getUser(req);
    const left = await pool.query("SELECT COUNT(*)::int AS n FROM recovery_codes WHERE user_id=$1 AND used_at IS NULL", [u.id]);
    res.json({ totpEnabled: u.totp_enabled, recoveryCodesLeft: left.rows[0].n, hasPassword: !!u.password_hash });
  } catch (e) {
    next(e);
  }
});

router.post("/2fa/setup", async (req, res, next) => {
  try {
    const u = await getUser(req);
    if (u.totp_enabled) return res.status(409).json({ error: "Two-factor authentication is already enabled" });
    const secret = newSecret();
    await pool.query("UPDATE users SET totp_secret_enc=$2 WHERE id=$1", [u.id, encrypt(secret)]);
    const qr = await QRCode.toDataURL(keyUri(req.tenant.name, u.email, secret), { margin: 1, width: 220 });
    res.json({ secret, qr });
  } catch (e) {
    next(e);
  }
});

router.post("/2fa/enable", async (req, res, next) => {
  const client = await pool.connect();
  try {
    const u = await getUser(req);
    if (u.totp_enabled || !u.totp_secret_enc) return res.status(400).json({ error: "Start setup first" });
    const step = verifyTotp(decrypt(u.totp_secret_enc), req.body?.code);
    if (!step) return res.status(400).json({ error: "Invalid code. Check your phone's clock and try again." });

    const codes = Array.from({ length: 10 }, () => crypto.randomBytes(5).toString("hex"));
    await client.query("BEGIN");
    await client.query("UPDATE users SET totp_enabled=true, totp_last_step=$2 WHERE id=$1", [u.id, step]);
    await client.query("DELETE FROM recovery_codes WHERE user_id=$1", [u.id]);
    for (const c of codes) {
      await client.query("INSERT INTO recovery_codes (user_id, code_hash) VALUES ($1,$2)", [u.id, sha256(c)]);
    }
    await client.query("COMMIT");
    await audit(req, "2fa_enabled");
    res.json({ recoveryCodes: codes.map((c) => `${c.slice(0, 5)}-${c.slice(5)}`) });
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    next(e);
  } finally {
    client.release();
  }
});

router.post("/2fa/disable", async (req, res, next) => {
  try {
    const u = await getUser(req);
    if (!u.totp_enabled) return res.status(400).json({ error: "Two-factor authentication is not enabled" });
    if (u.password_hash && !(await bcrypt.compare(req.body?.password || "", u.password_hash))) {
      return res.status(401).json({ error: "Incorrect password" });
    }
    if (!(await checkSecondFactor(u, req.body?.code))) return res.status(401).json({ error: "Invalid code" });
    await pool.query("UPDATE users SET totp_enabled=false, totp_secret_enc=NULL, totp_last_step=0 WHERE id=$1", [u.id]);
    await pool.query("DELETE FROM recovery_codes WHERE user_id=$1", [u.id]);
    await audit(req, "2fa_disabled");
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

router.post("/password", async (req, res, next) => {
  try {
    const { currentPassword, newPassword, code } = req.body || {};
    if (!newPassword || String(newPassword).length < 8) {
      return res.status(400).json({ error: "New password must be at least 8 characters" });
    }
    const u = await getUser(req);
    if (u.password_hash && !(await bcrypt.compare(currentPassword || "", u.password_hash))) {
      return res.status(401).json({ error: "Current password is incorrect" });
    }
    if (u.totp_enabled && !(await checkSecondFactor(u, code))) {
      return res.status(401).json({ error: "Invalid authenticator code" });
    }
    await pool.query("UPDATE users SET password_hash=$2, password_changed_at=now() WHERE id=$1", [
      u.id,
      await bcrypt.hash(newPassword, 12),
    ]);
    await audit(req, "password_changed");
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

export default router;
