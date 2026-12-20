import { pool } from "../../db/index.js";
import { audit } from "../../lib/audit.js";
import { TEMPLATES } from "./templates.js";

export const REQUIRED = ["terms", "privacy", "risk"];

// Adds any template version a tenant does not have yet. Never overwrites existing text.
export async function seedLegal() {
  const { rows: tenants } = await pool.query("SELECT id FROM tenants");
  for (const t of tenants) {
    for (const d of TEMPLATES) {
      await pool.query(
        `INSERT INTO legal_documents (tenant_id, slug, version, title, body) VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (tenant_id, slug, version) DO NOTHING`,
        [t.id, d.slug, d.version, d.title, d.body]
      );
    }
  }
}

export async function currentDocs(tenantId) {
  const { rows } = await pool.query(
    `SELECT DISTINCT ON (slug) slug, version, title, body FROM legal_documents
     WHERE tenant_id=$1 ORDER BY slug, version DESC`,
    [tenantId]
  );
  return rows;
}

export function render(body, tenant) {
  const l = tenant.settings?.legal || {};
  const map = {
    PLATFORM_NAME: tenant.name,
    COMPANY_NAME: l.companyName,
    COMPANY_ADDRESS: l.companyAddress,
    SUPPORT_EMAIL: l.supportEmail,
    DPO_EMAIL: l.dpoEmail,
    LICENSE_DETAILS: l.licenseDetails,
    GOVERNING_LAW: l.governingLaw,
    DATA_REGISTRATION: l.dataRegistration,
  };
  let missing = false;
  const text = body.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => {
    if (map[k]) return map[k];
    missing = true;
    return `[${k} NOT SET]`;
  });
  return { text, missing };
}

export async function pendingConsents(tenant, userId) {
  const docs = await currentDocs(tenant.id);
  const acc = await pool.query(
    "SELECT doc_slug, MAX(doc_version) AS v FROM user_consents WHERE user_id=$1 GROUP BY doc_slug",
    [userId]
  );
  const have = new Map(acc.rows.map((r) => [r.doc_slug, Number(r.v)]));
  return docs
    .filter((d) => REQUIRED.includes(d.slug) && (have.get(d.slug) ?? 0) < d.version)
    .map((d) => ({ slug: d.slug, title: d.title, version: d.version }));
}

export async function recordConsents(req, tenant, userId) {
  const docs = (await currentDocs(tenant.id)).filter((d) => REQUIRED.includes(d.slug));
  for (const d of docs) {
    await pool.query(
      `INSERT INTO user_consents (tenant_id,user_id,doc_slug,doc_version,ip,user_agent)
       VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (user_id, doc_slug, doc_version) DO NOTHING`,
      [tenant.id, userId, d.slug, d.version, req.ip, String(req.headers["user-agent"] || "").slice(0, 200)]
    );
  }
  await audit(req, "consent_accepted", { userId, metadata: { docs: docs.map((d) => `${d.slug}@${d.version}`) } });
}
