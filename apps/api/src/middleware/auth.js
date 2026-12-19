import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Not authenticated" });
  try {
    const p = jwt.verify(token, process.env.JWT_SECRET);
    if (p.tid !== req.tenant.id) return res.status(403).json({ error: "Wrong tenant" });
    req.user = { id: p.sub, role: p.role };
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}
