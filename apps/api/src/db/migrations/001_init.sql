CREATE TABLE tenants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'active',
  branding jsonb NOT NULL DEFAULT '{"logoUrl":null,"primaryColor":"#0f766e","secondaryColor":"#f59e0b"}',
  settings jsonb NOT NULL DEFAULT '{"minDeposit":10,"minWithdrawal":1000,"payoutPercent":90,"referralLevels":1,"referralRate":0.1,"botPrice":500,"currency":"USD"}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE tenant_domains (
  domain text PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  is_primary boolean NOT NULL DEFAULT false
);

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email text NOT NULL,
  email_verified boolean NOT NULL DEFAULT false,
  google_id text,
  password_hash text,
  full_name text,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('super_admin','tenant_admin','user')),
  referral_code text NOT NULL,
  referred_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, email),
  UNIQUE (tenant_id, referral_code)
);

CREATE INDEX users_tenant_idx ON users(tenant_id);

INSERT INTO tenants (name, slug) VALUES ('My Platform', 'main');
INSERT INTO tenant_domains (domain, tenant_id, is_primary)
  SELECT 'localhost', id, true FROM tenants WHERE slug = 'main';
