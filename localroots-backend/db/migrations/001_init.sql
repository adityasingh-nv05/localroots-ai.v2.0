-- LocalRoots AI: initial schema
-- Principles: additive, constraint-heavy, trust fields (verification, ratings, publish status)
-- are only ever changed by server code paths / triggers, never by vendor input.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS citext;

-- ---------- enums ----------
CREATE TYPE user_role AS ENUM ('customer', 'vendor', 'admin');
CREATE TYPE verification_status AS ENUM ('unverified', 'pending', 'verified', 'rejected');
CREATE TYPE member_role AS ENUM ('owner', 'manager', 'staff');
CREATE TYPE listing_kind AS ENUM ('product', 'service');
CREATE TYPE subscription_plan AS ENUM ('free_trial', 'basic', 'growth');
CREATE TYPE subscription_status AS ENUM ('trialing', 'active', 'past_due', 'cancelled', 'expired');
CREATE TYPE ai_task_type AS ENUM (
  'listing_description', 'category_suggestion', 'image_tagging',
  'review_summary', 'trend_suggestion', 'search_rerank', 'vendor_assistant'
);
CREATE TYPE ai_task_status AS ENUM ('queued', 'running', 'succeeded', 'failed', 'cancelled');
CREATE TYPE geo_type AS ENUM ('state', 'union_territory');
CREATE TYPE settlement_type AS ENUM ('metro', 'city', 'town', 'village');

-- ---------- helpers ----------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

-- ---------- users & auth ----------
CREATE TABLE users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email         citext NOT NULL UNIQUE,
  password_hash text NOT NULL,
  full_name     text NOT NULL CHECK (char_length(full_name) BETWEEN 1 AND 120),
  phone         text CHECK (phone IS NULL OR phone ~ '^\+?[0-9]{8,15}$'),
  role          user_role NOT NULL DEFAULT 'customer',
  email_verified boolean NOT NULL DEFAULT false,
  is_disabled   boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER users_updated BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- one-time tokens for email verification / password reset (only hashes are stored)
CREATE TABLE auth_tokens (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose    text NOT NULL CHECK (purpose IN ('verify_email', 'reset_password')),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_tokens_user_idx ON auth_tokens(user_id, purpose);

-- ---------- geography: State/UT -> District -> City -> Locality, plus PIN codes ----------
CREATE TABLE states (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL UNIQUE,
  code        text NOT NULL UNIQUE,          -- ISO 3166-2:IN style, e.g. KA
  type        geo_type NOT NULL,
  lgd_code    text UNIQUE,                    -- Local Government Directory code, when imported
  source      text,
  is_published boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER states_updated BEFORE UPDATE ON states FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE districts (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  state_id    uuid NOT NULL REFERENCES states(id) ON DELETE RESTRICT,
  name        text NOT NULL,
  lgd_code    text UNIQUE,
  source      text,
  is_published boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (state_id, name),
  UNIQUE (id, state_id)
);
CREATE TRIGGER districts_updated BEFORE UPDATE ON districts FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE cities (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  district_id uuid NOT NULL REFERENCES districts(id) ON DELETE RESTRICT,
  name        text NOT NULL,
  type        settlement_type NOT NULL DEFAULT 'city',
  lgd_code    text UNIQUE,
  latitude    numeric(9,6) CHECK (latitude BETWEEN -90 AND 90),
  longitude   numeric(9,6) CHECK (longitude BETWEEN -180 AND 180),
  source      text,
  is_published boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (district_id, name),
  UNIQUE (id, district_id),
  CHECK ((latitude IS NULL) = (longitude IS NULL))
);
CREATE TRIGGER cities_updated BEFORE UPDATE ON cities FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE localities (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id     uuid NOT NULL REFERENCES cities(id) ON DELETE RESTRICT,
  name        text NOT NULL,
  latitude    numeric(9,6) CHECK (latitude BETWEEN -90 AND 90),
  longitude   numeric(9,6) CHECK (longitude BETWEEN -180 AND 180),
  source      text,
  is_published boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (city_id, name),
  UNIQUE (id, city_id),
  CHECK ((latitude IS NULL) = (longitude IS NULL))
);
CREATE TRIGGER localities_updated BEFORE UPDATE ON localities FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE pincodes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code        text NOT NULL CHECK (code ~ '^[1-9][0-9]{5}$'),
  district_id uuid REFERENCES districts(id) ON DELETE RESTRICT,
  source      text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX pincodes_code_district_uq ON pincodes (code, COALESCE(district_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- ---------- categories ----------
CREATE TABLE categories (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug       text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name       text NOT NULL UNIQUE,
  parent_id  uuid REFERENCES categories(id) ON DELETE SET NULL,
  sort_order int NOT NULL DEFAULT 0
);

-- ---------- businesses ----------
CREATE TABLE businesses (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name          text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 160),
  description   text CHECK (description IS NULL OR char_length(description) <= 5000),
  category_id   uuid NOT NULL REFERENCES categories(id),
  phone         text CHECK (phone IS NULL OR phone ~ '^\+?[0-9]{8,15}$'),
  email         citext,
  website_url   text CHECK (website_url IS NULL OR website_url ~* '^https?://'),
  social_links  jsonb NOT NULL DEFAULT '{}'::jsonb,
  address_line  text,
  pincode       text CHECK (pincode IS NULL OR pincode ~ '^[1-9][0-9]{5}$'),
  state_id      uuid NOT NULL REFERENCES states(id),
  district_id   uuid NOT NULL,
  city_id       uuid NOT NULL,
  locality_id   uuid,
  latitude      numeric(9,6) CHECK (latitude BETWEEN -90 AND 90),
  longitude     numeric(9,6) CHECK (longitude BETWEEN -180 AND 180),
  opening_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  -- trust fields: NEVER writable from vendor input
  is_active           boolean NOT NULL DEFAULT false,   -- published (visible to public)
  verification_status verification_status NOT NULL DEFAULT 'unverified',
  verified_at         timestamptz,
  rating_avg          numeric(3,2) NOT NULL DEFAULT 0,
  rating_count        int NOT NULL DEFAULT 0,
  created_by    uuid NOT NULL REFERENCES users(id),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  search_vector tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('simple', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(description, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(address_line, '')), 'C')
  ) STORED,
  -- geography consistency: selected child must belong to selected parent
  FOREIGN KEY (district_id, state_id)  REFERENCES districts(id, state_id),
  FOREIGN KEY (city_id, district_id)   REFERENCES cities(id, district_id),
  FOREIGN KEY (locality_id, city_id)   REFERENCES localities(id, city_id),
  CHECK ((latitude IS NULL) = (longitude IS NULL)),
  CHECK (verification_status <> 'verified' OR verified_at IS NOT NULL),
  CHECK (verification_status <> 'verified' OR is_active)      -- verified implies published
);
CREATE TRIGGER businesses_updated BEFORE UPDATE ON businesses FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE INDEX businesses_search_idx ON businesses USING gin (search_vector);
CREATE INDEX businesses_category_idx ON businesses (category_id) WHERE is_active;
CREATE INDEX businesses_geo_idx ON businesses (state_id, district_id, city_id) WHERE is_active;
CREATE INDEX businesses_pincode_idx ON businesses (pincode) WHERE is_active;
CREATE INDEX businesses_coords_idx ON businesses (latitude, longitude) WHERE is_active AND latitude IS NOT NULL;

CREATE TABLE business_members (
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role        member_role NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (business_id, user_id)
);
CREATE INDEX business_members_user_idx ON business_members(user_id);
-- exactly one owner per business
CREATE UNIQUE INDEX business_one_owner_uq ON business_members(business_id) WHERE role = 'owner';

CREATE TABLE business_media (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  kind        text NOT NULL CHECK (kind IN ('image', 'video')),
  url         text NOT NULL CHECK (url ~* '^https?://'),
  caption     text CHECK (caption IS NULL OR char_length(caption) <= 300),
  sort_order  int NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX business_media_biz_idx ON business_media(business_id, sort_order);

-- ---------- products / services ----------
CREATE TABLE products (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  kind        listing_kind NOT NULL DEFAULT 'product',
  name        text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 160),
  description text CHECK (description IS NULL OR char_length(description) <= 3000),
  price_inr   numeric(12,2) CHECK (price_inr IS NULL OR price_inr >= 0),
  image_url   text CHECK (image_url IS NULL OR image_url ~* '^https?://'),
  is_available boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER products_updated BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE INDEX products_biz_idx ON products(business_id);

-- ---------- reviews ----------
CREATE TABLE reviews (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating      int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title       text CHECK (title IS NULL OR char_length(title) <= 120),
  body        text CHECK (body IS NULL OR char_length(body) <= 3000),
  status      text NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'hidden')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (business_id, user_id)       -- one review per person per business
);
CREATE TRIGGER reviews_updated BEFORE UPDATE ON reviews FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE INDEX reviews_biz_idx ON reviews(business_id, created_at DESC);

-- A business's own team may not review it (keeps reviews genuine)
CREATE OR REPLACE FUNCTION reviews_no_self_review() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM business_members WHERE business_id = NEW.business_id AND user_id = NEW.user_id)
     OR EXISTS (SELECT 1 FROM businesses WHERE id = NEW.business_id AND created_by = NEW.user_id) THEN
    RAISE EXCEPTION 'business team members cannot review their own business' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER reviews_self_check BEFORE INSERT ON reviews FOR EACH ROW EXECUTE FUNCTION reviews_no_self_review();

-- keep rating aggregates correct automatically
CREATE OR REPLACE FUNCTION refresh_business_rating(biz uuid) RETURNS void LANGUAGE sql AS $$
  UPDATE businesses b SET
    rating_count = s.c,
    rating_avg = COALESCE(s.a, 0)
  FROM (SELECT count(*)::int AS c, round(avg(rating)::numeric, 2) AS a
        FROM reviews WHERE business_id = biz AND status = 'published') s
  WHERE b.id = biz;
$$;
CREATE OR REPLACE FUNCTION reviews_rating_trigger() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN PERFORM refresh_business_rating(OLD.business_id); RETURN OLD; END IF;
  PERFORM refresh_business_rating(NEW.business_id);
  RETURN NEW;
END $$;
CREATE TRIGGER reviews_rating_aiud AFTER INSERT OR UPDATE OR DELETE ON reviews
  FOR EACH ROW EXECUTE FUNCTION reviews_rating_trigger();

-- ---------- verification ----------
CREATE TABLE verification_requests (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id   uuid NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  submitted_by  uuid NOT NULL REFERENCES users(id),
  status        text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  evidence      jsonb NOT NULL DEFAULT '{}'::jsonb,    -- vendor-supplied: GST/licence no., photos, notes
  checklist     jsonb NOT NULL DEFAULT '{}'::jsonb,    -- admin-filled standards checklist
  decision_note text,
  reviewed_by   uuid REFERENCES users(id),
  reviewed_at   timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (status = 'pending' OR (reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL))
);
-- only one open request per business
CREATE UNIQUE INDEX verification_one_pending_uq ON verification_requests(business_id) WHERE status = 'pending';

-- ---------- subscriptions (billing integration comes later) ----------
CREATE TABLE subscriptions (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id        uuid NOT NULL UNIQUE REFERENCES businesses(id) ON DELETE CASCADE,
  plan               subscription_plan NOT NULL DEFAULT 'free_trial',
  status             subscription_status NOT NULL DEFAULT 'trialing',
  trial_ends_at      timestamptz,
  current_period_end timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER subscriptions_updated BEFORE UPDATE ON subscriptions FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------- AI task queue (workers for the multi-model system plug in here later) ----------
CREATE TABLE ai_tasks (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id  uuid REFERENCES businesses(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES users(id),
  type         ai_task_type NOT NULL,
  status       ai_task_status NOT NULL DEFAULT 'queued',
  input        jsonb NOT NULL DEFAULT '{}'::jsonb,
  output       jsonb,
  error        text,
  attempts     int NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT now(),
  started_at   timestamptz,
  finished_at  timestamptz
);
CREATE INDEX ai_tasks_queue_idx ON ai_tasks(status, created_at) WHERE status = 'queued';
CREATE INDEX ai_tasks_biz_idx ON ai_tasks(business_id, created_at DESC);

-- ---------- audit log ----------
CREATE TABLE audit_log (
  id          bigserial PRIMARY KEY,
  actor_id    uuid REFERENCES users(id),
  action      text NOT NULL,
  target_type text,
  target_id   text,
  details     jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_log_created_idx ON audit_log(created_at DESC);
