ALTER TABLE users ADD COLUMN deleted_at timestamptz;

CREATE TABLE legal_documents (
  id serial PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  slug text NOT NULL,
  version int NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, slug, version)
);

CREATE TABLE user_consents (
  id bigserial PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  user_id uuid NOT NULL REFERENCES users(id),
  doc_slug text NOT NULL,
  doc_version int NOT NULL,
  accepted_at timestamptz NOT NULL DEFAULT now(),
  ip text,
  user_agent text,
  UNIQUE (user_id, doc_slug, doc_version)
);
CREATE INDEX consents_user_idx ON user_consents(user_id);
CREATE TRIGGER consents_immutable BEFORE UPDATE OR DELETE ON user_consents
  FOR EACH ROW EXECUTE FUNCTION forbid_mutation();

UPDATE tenants SET settings = settings || '{"blockedCountries":["US","GB","CA","AU","IL","AT","BE","BG","HR","CY","CZ","DK","EE","FI","FR","DE","GR","HU","IE","IT","LV","LT","LU","MT","NL","PL","PT","RO","SK","SI","ES","SE","IS","LI","NO","IR","KP","SY","CU"],"allowedCountries":[],"legal":{"companyName":"","companyAddress":"","supportEmail":"","dpoEmail":"","licenseDetails":"","governingLaw":"","dataRegistration":"","reviewedByLawyer":false}}'::jsonb;
