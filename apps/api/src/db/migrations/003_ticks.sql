CREATE TABLE tick_seeds (
  id serial PRIMARY KEY,
  day date UNIQUE NOT NULL,
  seed text NOT NULL,
  seed_hash text NOT NULL,
  revealed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ticks (
  id bigserial PRIMARY KEY,
  symbol text NOT NULL,
  seed_id int NOT NULL REFERENCES tick_seeds(id),
  seq int NOT NULL,
  price numeric(18,2) NOT NULL,
  ts timestamptz NOT NULL DEFAULT now(),
  UNIQUE (symbol, seed_id, seq)
);
CREATE INDEX ticks_symbol_ts_idx ON ticks(symbol, ts DESC);
