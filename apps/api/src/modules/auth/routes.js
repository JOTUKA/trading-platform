import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import { pool } from "../../db/index.js";
import { requireAuth } from "../../middleware/auth.js";

const router = Router();
const google = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const sign = (u) =>
  jwt.sign({ sub: u.id, tid: u.tenant_id, role: u.role }, process.env.JWT_SECRET, { expiresIn: "7d" });

const publicUser = (u) => ({
  id: u.id,
  email: u.email,
  fullName: u.full_name,
  role: u.role,
  emailVerified: u.email_verified,
  referralCode: u.referral_code,
});

const newCode = () => crypto.randomBytes(4).toString("hex").toUpperCase();

async function createUser(tenantId, { email, fullName, passwordHash = null, googleId = null, verified = false, refCode }) {
  let referredBy = null;
  if (refCode) {
    const r = await pool.query(
      "SELECT id FROM users WHERE tenant_id=$1 AND referral_code=$2",
      [tenantId, String(refCode).toUpperCase()]
    );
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

router.post("/signup", async (req, res, next) => {
  try {
    const { email, password, fullName, ref } = req.body || {};
    const clean = String(email || "").trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(clean)) return res.status(400).json({ error: "Valid email required" });
    if (!password || password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters" });

    const hash = await bcrypt.hash(password, 12);
    const user = await createUser(req.tenant.id, { email: clean, fullName, passwordHash: hash, refCode: ref });
    res.status(201).json({ token: sign(user), user: publicUser(user) });
  } catch (e) {
    if (e.code === "23505") return res.status(409).json({ error: "Email already registered" });
    next(e);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    const { rows } = await pool.query(
      "SELECT * FROM users WHERE tenant_id=$1 AND email=$2",
      [req.tenant.id, String(email || "").trim().toLowerCase()]
    );
    const user = rows[0];
    if (!user || !user.password_hash || !(await bcrypt.compare(password || "", user.password_hash))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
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
      const upd = await pool.query(
        "UPDATE users SET google_id=$1, email_verified=true WHERE id=$2 RETURNING *",
        [p.sub, user.id]
      );
      user = upd.rows[0];
    } else {
      user = await createUser(req.tenant.id, { email, fullName: p.name, googleId: p.sub, verified: true, refCode: ref });
    }
    res.json({ token: sign(user), user: publicUser(user) });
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
