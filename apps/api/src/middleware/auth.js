import jwt from "jsonwebtoken";
import { pool } from "../db/index.js";

export function requireAuth(req, res, next) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Not authenticated" });
  try {
    const p = jwt.verify(token, process.env.JWT_SECRET);
    if (p.purpose) return res.status(401).json({ error: "Invalid token" }); // 2FA challenge tokens are not sessions
    if (p.tid !== req.tenant.id) return res.status(403).json({ error: "Wrong tenant" });
    req.user = { id: p.sub, role: p.role };
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

// Reads the role from the database, so promotions and demotions apply immediately
export function requireRole(...roles) {
  return async (req, res, next) => {
    try {
      const { rows } = await pool.query("SELECT role FROM users WHERE id=$1 AND tenant_id=$2", [req.user.id, req.tenant.id]);
      if (!rows[0] || !roles.includes(rows[0].role)) return res.status(403).json({ error: "Forbidden" });
      next();
    } catch (e) {
      next(e);
    }
  };
}
