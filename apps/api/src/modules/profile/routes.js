import { Router } from "express";
import { pool } from "../../db/index.js";
import { requireAuth } from "../../middleware/auth.js";
import { audit } from "../../lib/audit.js";
import { COUNTRY_CODES } from "@platform/engine";
import { countryAllowed } from "../legal/policy.js";

const router = Router();
router.use(requireAuth);

const SELECT = `SELECT email, email_verified, full_name, phone, country, kyc_status,
                to_char(date_of_birth,'YYYY-MM-DD') AS dob FROM users WHERE id=$1 AND tenant_id=$2`;

const dto = (u) => ({
  email: u.email,
  emailVerified: u.email_verified,
  fullName: u.full_name,
  phone: u.phone,
  country: u.country ? u.country.trim() : null,
  dateOfBirth: u.dob,
  kycStatus: u.kyc_status,
});

const bad = (msg) => Object.assign(new Error(msg), { status: 400 });

function ageOf(dobStr) {
  const d = new Date(dobStr + "T00:00:00Z");
  if (isNaN(d) || d.toISOString().slice(0, 10) !== dobStr) throw bad("Invalid date of birth");
  const now = new Date();
  let age = now.getUTCFullYear() - d.getUTCFullYear();
  const m = now.getUTCMonth() - d.getUTCMonth();
  if (m < 0 || (m === 0 && now.getUTCDate() < d.getUTCDate())) age--;
  return age;
}

router.get("/", async (req, res, next) => {
  try {
    const { rows } = await pool.query(SELECT, [req.user.id, req.tenant.id]);
    res.json({ profile: dto(rows[0]) });
  } catch (e) {
    next(e);
  }
});

router.patch("/", async (req, res, next) => {
  try {
    const cur = (await pool.query(SELECT, [req.user.id, req.tenant.id])).rows[0];
    const locked = cur.kyc_status === "verified";
    const sets = [];
    const vals = [];
    const add = (col, v) => { vals.push(v); sets.push(`${col}=$${vals.length + 1}`); };
    const lockCheck = () => { if (locked) throw bad("This detail is locked after identity verification. Contact support to change it."); };
    const { fullName, phone, country, dateOfBirth } = req.body || {};

    if (fullName !== undefined) {
      lockCheck();
      const n = String(fullName).trim();
      if (n.length < 2 || n.length > 80) throw bad("Name must be 2 to 80 characters");
      add("full_name", n);
    }
    if (phone !== undefined) {
      const p = String(phone).replace(/[\s\-()]/g, "");
      if (p && !/^\+?\d{7,15}$/.test(p)) throw bad("Enter a valid phone number");
      add("phone", p || null);
    }
    if (country !== undefined) {
      lockCheck();
      const c = String(country).toUpperCase();
      if (c && !COUNTRY_CODES.includes(c)) throw bad("Invalid country");
      if (c && !countryAllowed(req.tenant.settings, c)) throw bad("Our services are not available in that country.");
      add("country", c || null);
    }
    if (dateOfBirth !== undefined) {
      lockCheck();
      if (dateOfBirth) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) throw bad("Invalid date of birth");
        const age = ageOf(dateOfBirth);
        if (age < 18) throw bad("You must be at least 18 years old");
        if (age > 120) throw bad("Invalid date of birth");
      }
      add("date_of_birth", dateOfBirth || null);
    }

    if (sets.length) {
      await pool.query(`UPDATE users SET ${sets.join(", ")} WHERE id=$1 AND tenant_id=$${vals.length + 2}`, [req.user.id, ...vals, req.tenant.id]);
      await audit(req, "profile_updated", { metadata: { fields: Object.keys(req.body || {}) } });
    }
    const { rows } = await pool.query(SELECT, [req.user.id, req.tenant.id]);
    res.json({ profile: dto(rows[0]) });
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    next(e);
  }
});

export default router;


