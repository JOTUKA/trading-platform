ALTER TABLE accounts DROP CONSTRAINT accounts_type_check;
ALTER TABLE accounts ADD CONSTRAINT accounts_type_check
  CHECK (type IN ('user_wallet','house','external','withdrawal_hold'));

CREATE TABLE payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  user_id uuid NOT NULL REFERENCES users(id),
  kind text NOT NULL CHECK (kind IN ('deposit','withdrawal')),
  amount_usd numeric(18,2) NOT NULL CHECK (amount_usd > 0),
  amount_kes integer NOT NULL,
  phone text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','completed','failed','rejected')),
  provider text NOT NULL,
  provider_ref text,
  receipt text,
  failure_reason text,
  resolved_by uuid REFERENCES users(id),
  idempotency_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, user_id, idempotency_key)
);
CREATE INDEX payments_ref_idx ON payments(provider_ref);
CREATE INDEX payments_tenant_status_idx ON payments(tenant_id, status);

UPDATE tenants SET settings = settings || '{"kesPerUsd":129,"maxDeposit":1000}'::jsonb;
ALTER TABLE tenants ALTER COLUMN settings SET DEFAULT '{"minDeposit":10,"maxDeposit":1000,"minWithdrawal":1000,"houseEdge":0.05,"minStake":0.5,"maxStake":1000,"referralLevels":1,"referralRate":0.1,"botPrice":500,"kesPerUsd":129,"currency":"USD"}';
