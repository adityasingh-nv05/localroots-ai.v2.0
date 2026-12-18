-- 002: uploaded files, billing (Razorpay), geography import tracking

-- ---------- uploaded media ----------
ALTER TABLE business_media ADD COLUMN storage_key text UNIQUE;   -- set for files we host; NULL for external links
ALTER TABLE business_media ADD COLUMN bytes int CHECK (bytes IS NULL OR bytes >= 0);

-- ---------- billing ----------
ALTER TABLE subscriptions
  ADD COLUMN provider text CHECK (provider IS NULL OR provider IN ('razorpay')),
  ADD COLUMN provider_subscription_id text UNIQUE,
  ADD COLUMN pending_plan subscription_plan,           -- plan chosen at checkout, applied when the provider confirms
  ADD COLUMN cancel_at_period_end boolean NOT NULL DEFAULT false;

CREATE TABLE payments (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id          uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  provider             text NOT NULL DEFAULT 'razorpay',
  provider_payment_id  text NOT NULL UNIQUE,
  amount_paise         bigint NOT NULL CHECK (amount_paise >= 0),
  currency             text NOT NULL DEFAULT 'INR',
  status               text NOT NULL,
  created_at           timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX payments_biz_idx ON payments(business_id, created_at DESC);

-- webhook idempotency: each provider event is processed at most once
CREATE TABLE billing_events (
  event_id     text PRIMARY KEY,
  event_type   text NOT NULL,
  payload      jsonb NOT NULL,
  received_at  timestamptz NOT NULL DEFAULT now()
);

-- ---------- geography import tracking ----------
CREATE TABLE import_runs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source      text NOT NULL,
  mode        text NOT NULL CHECK (mode IN ('dry_run', 'apply')),
  status      text NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'succeeded', 'failed')),
  published   boolean NOT NULL DEFAULT false,
  summary     jsonb NOT NULL DEFAULT '{}'::jsonb,
  checksums   jsonb NOT NULL DEFAULT '{}'::jsonb,
  started_at  timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE TABLE import_run_errors (
  id         bigserial PRIMARY KEY,
  run_id     uuid NOT NULL REFERENCES import_runs(id) ON DELETE CASCADE,
  entity     text NOT NULL,
  row_number int,
  reason     text NOT NULL,
  raw        jsonb
);
CREATE INDEX import_run_errors_run_idx ON import_run_errors(run_id);
