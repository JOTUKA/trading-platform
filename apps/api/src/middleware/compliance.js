import { pool } from "../db/index.js";
import { countryAllowed } from "../modules/legal/policy.js";
import { pendingConsents } from "../modules/legal/service.js";

// Applied to trading and deposits. Withdrawals are deliberately not gated by country.
export async function requireCompliance(req, res, next) {
  try {
    const { rows } = await pool.query("SELECT country, deleted_at FROM users WHERE id=$1 AND tenant_id=$2", [req.user.id, req.tenant.id]);
    const u = rows[0];
    if (!u || u.deleted_at) return res.status(403).json({ error: "Account closed" });
    const c = u.country ? u.country.trim() : null;
    if (!c) {
      return res.status(403).json({ code: "COUNTRY_REQUIRED", error: "Please add your country in Profile before trading or depositing." });
    }
    if (!countryAllowed(req.tenant.settings, c)) {
      return res.status(403).json({ code: "COUNTRY_BLOCKED", error: "Our services are not available in your country." });
    }
    if ((await pendingConsents(req.tenant, req.user.id)).length) {
      return res.status(403).json({ code: "CONSENT_REQUIRED", error: "Please accept the updated legal terms to continue." });
    }
    next();
  } catch (e) {
    next(e);
  }
}
