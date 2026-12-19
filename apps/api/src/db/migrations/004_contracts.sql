CREATE TABLE contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  user_id uuid NOT NULL REFERENCES users(id),
  idempotency_key text NOT NULL,
  symbol text NOT NULL,
  type text NOT NULL CHECK (type IN ('DIGITOVER','DIGITUNDER','DIGITEVEN','DIGITODD','DIGITMATCH','DIGITDIFF')),
  barrier smallint CHECK (barrier BETWEEN 0 AND 9),
  stake numeric(18,2) NOT NULL CHECK (stake > 0),
  payout numeric(18,2) NOT NULL CHECK (payout > stake),
  duration_ticks int NOT NULL CHECK (duration_ticks BETWEEN 1 AND 10),
  ticks_seen int NOT NULL DEFAULT 0,
  start_ms bigint NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','won','lost')),
  exit_price numeric(18,2),
  exit_digit smallint,
  created_at timestamptz NOT NULL DEFAULT now(),
  settled_at timestamptz,
  UNIQUE (tenant_id, user_id, idempotency_key)
);
CREATE INDEX contracts_open_idx ON contracts(symbol) WHERE status = 'open';
CREATE INDEX contracts_user_idx ON contracts(user_id, created_at DESC);

ALTER TABLE tenants ALTER COLUMN settings SET DEFAULT '{"minDeposit":10,"minWithdrawal":1000,"houseEdge":0.05,"minStake":0.5,"maxStake":1000,"referralLevels":1,"referralRate":0.1,"botPrice":500,"currency":"USD"}';
UPDATE tenants SET settings = (settings - 'payoutPercent') || '{"houseEdge":0.05,"minStake":0.5,"maxStake":1000}'::jsonb;
