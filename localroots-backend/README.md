# LocalRoots AI — Backend (Phase 1)

REST API + PostgreSQL database for LocalRoots AI: customers discover genuine local businesses across India,
vendors list them, and admins verify them against defined standards.

**Stack (all free / open source):** Node.js 20+, TypeScript, Fastify, PostgreSQL 14+, Zod validation, JWT auth.

## Run it on your Mac (step by step)

1. Install Postgres (once): `brew install postgresql@16 && brew services start postgresql@16`
2. Create the databases (once):
   ```bash
   createdb localroots
   createdb localroots_test
   ```
3. In this folder:
   ```bash
   npm install
   cp .env.example .env
   ```
   Open `.env` and set `DATABASE_URL` to match your machine (usually
   `postgres://YOUR_MAC_USERNAME@localhost:5432/localroots`) and set `JWT_SECRET` to the output of `openssl rand -hex 32`.
4. Build the tables and starting data, then start the server:
   ```bash
   npm run migrate     # creates all tables (safe to re-run)
   npm run seed        # 28 states + 8 UTs, categories, small Karnataka dev sample
   npm run dev         # API on http://localhost:4000
   ```
5. Check it: open http://localhost:4000/health
6. Run `npm run doctor` any time: it checks your setup and tells you exactly what to fix.
7. Make yourself the first admin (register through the API first, then):
   `npm run make-admin -- you@example.com`

Tests: `npm test`. They use your `DATABASE_URL` with `_test` added to the database name (so create it once with `createdb localroots_test`) and refuse to run against any database whose name does not end in `_test`.

## What exists

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register`, `/auth/login`, `GET /auth/me`, `POST /auth/verify-email`, `/auth/resend-verification`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/become-vendor` |
| Reference data | `GET /categories`, `/geography/states`, `/geography/states/:id/districts`, `/geography/districts/:id/cities`, `/geography/cities/:id/localities` |
| Discovery (public) | `GET /businesses` (text, category, state/district/city/locality, PIN, verified-only, min rating, lat/lng + radius, sort, pagination), `GET /businesses/:idOrSlug`, `GET /businesses/:id/reviews` |
| Reviews | `POST /businesses/:id/reviews`, `PUT`/`DELETE /businesses/:id/reviews/mine` |
| Vendor | `POST/GET /vendor/businesses`, `GET/PATCH /vendor/businesses/:id`, team (`/members`), listings (`/listings`), media (`/media`), `POST /verification-requests` |
| Admin | verification queue approve/reject, publish/unpublish, revoke verification, review hide/unhide, users disable/enable, grant/revoke admin, geography create, audit log |
| AI queue | `POST /ai/tasks`, `GET /ai/tasks`, `GET /ai/tasks/:id` (workers come in the AI phase; claim/complete/retry primitives are in `src/lib/aiQueue.ts`) |

## Security rules built in

- **Role is read from the database on every request**, never from the token or request body. A `role` field in a register body is rejected.
- **Vendors cannot self-verify or self-publish.** Business update schemas reject `is_active`, `verification_status`, ratings, etc. New businesses start unpublished and unverified.
- Verification needs a complete listing, then an admin must confirm **all 5 standards** (identity document, location, contact, authentic photos, no misleading claims). Admins cannot review a business they belong to. A database constraint makes "verified but unpublished" impossible.
- Reviews: verified email required, one per person per business, the business team cannot review its own business, only published businesses can be reviewed, rating averages are maintained by database triggers, reviewer emails are never exposed.
- Location integrity: composite foreign keys guarantee a business's city really belongs to its district, and the district to its state.
- Passwords hashed with bcrypt (cost 12); login timing is equalised; password reset never reveals whether an email exists; one-time tokens are stored hashed.
- Helmet security headers, CORS allow-list, global plus stricter auth/AI rate limits, request-size limit, parameterised SQL everywhere (LIKE wildcards escaped), friendly mapping of database errors.
- Secrets live only in `.env` (git-ignored).

## Email (verification, password reset, verification decisions)

Works with any SMTP provider. Fill these in `.env`:

```
SMTP_HOST=...   SMTP_PORT=587   SMTP_USER=...   SMTP_PASS=...   SMTP_SECURE=false
MAIL_FROM=LocalRoots <no-reply@yourdomain.com>
APP_URL=https://your-website   # links in emails point here: /verify-email?token=... and /reset-password?token=...
```

Without `SMTP_HOST`, emails are printed in the server console (development only), so you can still click the link. If sending fails the sign-up still works (the error is logged). In production, verify/reset tokens are never returned in API responses.

## Uploads

`POST /vendor/businesses/:id/media/upload` (multipart, field `file`, optional field `caption` sent before the file). JPEG/PNG/WebP photos and MP4 videos only.
Files are identified by their real bytes (not name or declared type), photos are re-encoded to WebP (hidden GPS/camera metadata removed, max 1600px), limits are `MAX_IMAGE_MB` / `MAX_VIDEO_MB`, files are stored under `UPLOAD_DIR` with random names and served from `/uploads/...` with `nosniff`.
Storage sits behind a small interface (`src/lib/storage.ts`), so moving to S3 / Cloudflare R2 later changes one file. **On hosts with a temporary disk, use a persistent volume or switch to cloud storage.**

## Geography import

```bash
npm run import:geo -- --dir ./data/geo            # DRY RUN: exact counts + errors, writes nothing
npm run import:geo -- --dir ./data/geo --apply    # writes; new places are UNPUBLISHED
npm run import:geo -- --dir ./data/geo --apply --publish
```

CSV formats are in `data/geo-templates/README.md`. Safe by design: nothing is deleted or renamed, existing rows only get missing LGD codes/coordinates, coordinates outside India (swapped lat/lng) are rejected, rejected rows are listed with reasons (and stored in `import_run_errors`), every run is recorded with file checksums in `import_runs`, and an `--apply` aborts without writing if more than 5% of rows are rejected (`--max-reject-percent`).

## Payments (Razorpay)

Endpoints: `GET /billing/plans`, `POST /billing/businesses/:id/subscribe {plan}`, `POST /billing/businesses/:id/verify-payment`, `POST /billing/businesses/:id/cancel`, `GET /billing/businesses/:id`, and `POST /billing/webhook`.

- During the 30-day free trial the card is authorised at checkout and **first charged when the trial ends**.
- The webhook is the source of truth: it checks Razorpay's signature on the raw body, processes each event once (safe if Razorpay retries), and keeps status in sync (`active`, `past_due`, `cancelled` with access until the paid period ends, `expired`).
- `npm run job:expire` (also runs hourly inside the server) expires lapsed trials and ended plans. Paid features (AI) require an active plan or running trial.
- Set up: Razorpay Dashboard -> create two Plans (Basic, Growth) and copy their IDs; Settings -> API Keys for key id/secret; Settings -> Webhooks -> URL `https://YOUR-API/billing/webhook`, choose a secret, tick the `subscription.*` events (authenticated, activated, charged, pending, halted, cancelled, completed). Put all of it in `.env` (`RAZORPAY_*`). Start in Razorpay **test mode**.

## Security rules built in

- **Role is read from the database on every request**, never from the token or request body. A `role` field in a register body is rejected.
- **Vendors cannot self-verify or self-publish.** Business update schemas reject `is_active`, `verification_status`, ratings, etc. New businesses start unpublished and unverified.
- Verification needs a complete listing, then an admin must confirm **all 5 standards**. Admins cannot review a business they belong to. A database constraint makes "verified but unpublished" impossible.
- Reviews: verified email required, one per person per business, the business team cannot review its own business, rating averages are maintained by database triggers, reviewer emails are never exposed.
- Location integrity: composite foreign keys guarantee a business's city really belongs to its district, and the district to its state.
- Passwords hashed with bcrypt (cost 12); login timing equalised; password reset never reveals whether an email exists; one-time tokens stored hashed.
- Uploads verified by content, re-encoded, size-limited, path-traversal-proof. Payment webhooks signature-verified and replay-safe. Payment secrets never appear in any API response.
- Helmet security headers, CORS allow-list, global plus stricter auth/AI/payment rate limits, request-size limit, parameterised SQL everywhere, friendly mapping of database errors.
- Secrets live only in `.env` (git-ignored).

## Still open (needs decisions or real credentials)

- Real LGD/PIN data (the importer is ready; the data files are yours to supply).
- Live email and live payments are untested against the real providers (my sandbox cannot reach them); everything is tested with captured/mocked providers and signature checks. Use test mode first.
- Private document upload for verification evidence (today: registration numbers and links).
- Cloud storage for uploads if you host on a temporary-disk platform.
- No logout/token revocation list (tokens last 7 days; disabling a user blocks them instantly).
