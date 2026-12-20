import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import { pool } from "../../db/index.js";
import { requireAuth } from "../../middleware/auth.js";
import { requireHuman } from "../../middleware/human.js";
import { audit } from "../../lib/audit.js";
import { checkSecondFactor } from "../security/service.js";
import { COUNTRY_CODES } from "@platform/engine";
import { countryAllowed, ipCountry } from "../legal/policy.js";
import { recordConsents } from "../legal/service.js";

const router = Router();
const google = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12); // keeps login timing the same for unknown emails

const sign = (u) => jwt.sign({ sub: u.id, tid: u.tenant_id, role: u.role }, process.env.JWT_SECRET, { expiresIn: "1d" });
const challengeToken = (u) =>
  jwt.sign({ sub: u.id, tid: u.tenant_id, purpose: "2fa" }, process.env.JWT_SECRET, { expiresIn: "5m" });

const publicUser = (u) => ({
  id: u.id,
  email: u.email,
  fullName: u.full_name,
  role: u.role,
  emailVerified: u.email_verified,
  referralCode: u.referral_code,
  totpEnabled: u.totp_enabled,
  kycStatus: u.kyc_status,
  country: u.country ? u.country.trim() : null,
});

const newCode = () => crypto.randomBytes(4).toString("hex").toUpperCase();
const isLocked = (u) => u.locked_until && u.locked_until > new Date();

async function registerFailure(user) {
  await pool.query(
    `UPDATE users SET
       failed_logins = CASE WHEN failed_logins + 1 >= 5 THEN 0 ELSE failed_logins + 1 END,
       locked_until = CASE WHEN failed_logins + 1 >= 5 THEN now() + interval '15 minutes' ELSE locked_until END
     WHERE id=$1`,
    [user.id]
  );
}

const clearFailures = (user) =>
  pool.query("UPDATE users SET failed_logins=0, locked_until=NULL WHERE id=$1", [user.id]);

async function createUser(tenantId, { email, fullName, passwordHash = null, googleId = null, verified = false, refCode }) {
  let referredBy = null;
  if (refCode) {
    const r = await pool.query("SELECT id FROM users WHERE tenant_id=$1 AND referral_code=$2", [
      tenantId,
      String(refCode).toUpperCase(),
    ]);
    referredBy = r.rows[0]?.id || null;
  }
  for (let i = 0; i < 5; i++) {
    try {
      const { rows } = await pool.query(
        `INSERT INTO users (tenant_id,email,email_verified,google_id,password_hash,full_name,referral_code,referred_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [tenantId, email, verified, googleId, passwordHash, fullName, newCode(), referredBy]
      );
      return rows[0];
    } catch (e) {
      if (e.code === "23505" && String(e.constraint).includes("referral_code")) continue;
      throw e;
    }
  }
  throw new Error("Could not generate referral code");
}

// Completes a login: asks for a 2FA code if the account has one
async function finishLogin(req, res, user, method) {
  await clearFailures(user);
  if (user.totp_enabled) {
    await audit(req, "login_2fa_required", { userId: user.id });
    return res.json({ requires2fa: true, challenge: challengeToken(user) });
  }
  await audit(req, "login", { userId: user.id, metadata: { method } });
  return res.json({ token: sign(user), user: publicUser(user) });
}

router.post("/signup", requireHuman, async (req, res, next) => {
  try {
    const { email, password, fullName, ref, country, acceptTerms, confirm18 } = req.body || {};
    const clean = String(email || "").trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(clean)) return res.status(400).json({ error: "Valid email required" });
    if (!password || password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters" });
    const cc = String(country || "").toUpperCase();
    if (!COUNTRY_CODES.includes(cc)) return res.status(400).json({ error: "Please select your country" });
    if (!countryAllowed(req.tenant.settings, cc)) return res.status(403).json({ error: "Sorry, our services are not available in your country." });
    const ipc = ipCountry(req);
    if (ipc && !countryAllowed(req.tenant.settings, ipc)) return res.status(403).json({ error: "Sorry, our services are not available in your location." });
    if (acceptTerms !== true || confirm18 !== true) return res.status(400).json({ error: "You must confirm you are 18 or older and accept the legal terms" });

    const hash = await bcrypt.hash(password, 12);
    const user = await createUser(req.tenant.id, { email: clean, fullName, passwordHash: hash, refCode: ref });
    await pool.query("UPDATE users SET country=$2 WHERE id=$1", [user.id, cc]);
    user.country = cc;
    await recordConsents(req, req.tenant, user.id);
    await audit(req, "signup", { userId: user.id });
    res.status(201).json({ token: sign(user), user: publicUser(user) });
  } catch (e) {
    if (e.code === "23505") return res.status(409).json({ error: "Email already registered" });
    next(e);
  }
});

router.post("/login", requireHuman, async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const clean = String(email || "").trim().toLowerCase();
    const { rows } = await pool.query("SELECT * FROM users WHERE tenant_id=$1 AND email=$2", [req.tenant.id, clean]);
    const user = rows[0];

    if (user && isLocked(user)) {
      await audit(req, "login_blocked_locked", { userId: user.id });
      return res.status(429).json({ error: "Account temporarily locked after too many attempts. Try again in 15 minutes." });
    }

    const ok = await bcrypt.compare(String(password || ""), user?.password_hash || DUMMY_HASH);
    if (!user || !user.password_hash || !ok) {
      if (user) await registerFailure(user);
      await audit(req, "login_failed", { userId: user?.id ?? null, metadata: { email: clean } });
      return res.status(401).json({ error: "Invalid email or password" });
    }
    await finishLogin(req, res, user, "password");
  } catch (e) {
    next(e);
  }
});

router.post("/2fa/verify", async (req, res, next) => {
  try {
    const { challenge, code } = req.body || {};
    let p;
    try {
      p = jwt.verify(String(challenge || ""), process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ error: "Session expired. Please log in again." });
    }
    if (p.purpose !== "2fa" || p.tid !== req.tenant.id) return res.status(401).json({ error: "Invalid request" });

    const { rows } = await pool.query("SELECT * FROM users WHERE id=$1 AND tenant_id=$2", [p.sub, req.tenant.id]);
    const user = rows[0];
    if (!user || !user.totp_enabled) return res.status(401).json({ error: "Invalid request" });
    if (isLocked(user)) return res.status(429).json({ error: "Account temporarily locked. Try again in 15 minutes." });

    if (!(await checkSecondFactor(user, code))) {
      await registerFailure(user);
      await audit(req, "2fa_failed", { userId: user.id });
      return res.status(401).json({ error: "Invalid code" });
    }
    await clearFailures(user);
    await audit(req, "login", { userId: user.id, metadata: { method: "2fa" } });
    res.json({ token: sign(user), user: publicUser(user) });
  } catch (e) {
    next(e);
  }
});

router.post("/google", async (req, res, next) => {
  try {
    const { credential, ref } = req.body || {};
    const ticket = await google.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
    const p = ticket.getPayload();
    if (!p.email || !p.email_verified) return res.status(401).json({ error: "Google email not verified" });

    const email = p.email.toLowerCase();
    const found = await pool.query("SELECT * FROM users WHERE tenant_id=$1 AND email=$2", [req.tenant.id, email]);
    let user = found.rows[0];

    if (user) {
      const upd = await pool.query("UPDATE users SET google_id=$1, email_verified=true WHERE id=$2 RETURNING *", [p.sub, user.id]);
      user = upd.rows[0];
    } else {
      user = await createUser(req.tenant.id, { email, fullName: p.name, googleId: p.sub, verified: true, refCode: ref });
      await audit(req, "signup", { userId: user.id, metadata: { method: "google" } });
    }
    await finishLogin(req, res, user, "google");
  } catch (e) {
    if (String(e.message).includes("Token used too late") || String(e.message).includes("Wrong recipient")) {
      return res.status(401).json({ error: "Invalid Google token" });
    }
    next(e);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT * FROM users WHERE id=$1", [req.user.id]);
    if (!rows[0]) return res.status(404).json({ error: "User not found" });
    res.json({ user: publicUser(rows[0]) });
  } catch (e) {
    next(e);
  }
});

export default router;




