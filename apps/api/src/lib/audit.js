import { pool } from "../db/index.js";

export async function audit(req, action, { userId = null, tenantId = null, metadata = {} } = {}) {
  try {
    await pool.query(
      "INSERT INTO audit_log (tenant_id,user_id,action,ip,user_agent,metadata) VALUES ($1,$2,$3,$4,$5,$6)",
      [
        tenantId ?? req.tenant?.id ?? null,
        userId ?? req.user?.id ?? null,
        action,
        req.ip,
        String(req.headers["user-agent"] || "").slice(0, 200),
        JSON.stringify(metadata),
      ]
    );
  } catch (e) {
    console.error("audit failed:", e.message);
  }
}
