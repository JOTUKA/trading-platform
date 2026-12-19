import { pool } from "../db/index.js";

const cache = new Map();
const TTL = 60_000;

export async function resolveTenant(req, res, next) {
  const raw = req.headers["x-tenant-domain"] || req.headers.host || "";
  const domain = String(raw).split(":")[0].toLowerCase();

  const hit = cache.get(domain);
  if (hit && hit.exp > Date.now()) {
    req.tenant = hit.tenant;
    return next();
  }

  try {
    const { rows } = await pool.query(
      `SELECT t.id, t.name, t.slug, t.status, t.branding, t.settings
       FROM tenant_domains d JOIN tenants t ON t.id = d.tenant_id
       WHERE d.domain = $1`,
      [domain]
    );
    const tenant = rows[0];
    if (!tenant || tenant.status !== "active") {
      return res.status(404).json({ error: "Unknown or inactive tenant" });
    }
    cache.set(domain, { tenant, exp: Date.now() + TTL });
    req.tenant = tenant;
    next();
  } catch (e) {
    next(e);
  }
}
