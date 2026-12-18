# LocalRoots AI — Website (Frontend)

The website for LocalRoots AI: customers discover genuine local businesses, vendors manage their listings, admins verify them.
Built with Next.js, TypeScript, Tailwind CSS 3, Lucide icons and free OpenStreetMap maps (Leaflet).

## Run it on your Mac

You need the **backend** running first (it is a separate project: `localroots-backend`).

**Terminal 1 — backend** (in the `localroots-backend` folder):
```bash
npm run dev            # API on http://localhost:4000
```

**Terminal 2 — website** (in this folder, first time only: `npm install` and `cp .env.example .env.local`):
```bash
npm install
cp .env.example .env.local
npm run dev            # website on http://localhost:3000
```
Open http://localhost:3000.

In the backend's `.env`, `APP_URL` must be `http://localhost:3000` (it is in the example file) so links in emails point to this site.

## Try the whole journey (about 5 minutes)

1. **Sign up** (top right). In development there is no real email yet, so the page shows a **"Verify my email now"** link. Click it.
2. **List your business**: go to *My businesses* → *Switch to a business account* → *Add business*. Fill the form, choose the location from the dropdowns, and **click the map** to drop a pin.
3. Open the business → **Photos & videos** → upload a photo. Add a product under **Products & services**.
4. On the **Overview** tab, once the checklist is complete, send a **verification request**.
5. **Become an admin** to approve it. Sign up a second account, then in the *backend* folder run
   `npm run make-admin -- thatemail@example.com`
   and log in with that account → **Admin** → review the request, tick the 5 standards, **Approve & publish**.
6. Log in as a third account (a customer), find the business under **Explore**, and leave a **review**.

## What is in it

| Area | Pages |
|---|---|
| Public | Home, Explore (search, filters, list/map), Business page (gallery, map, products, hours, reviews) |
| Accounts | Sign up, log in, verify email, forgot/reset password |
| Vendor dashboard | My businesses, add/edit business (with map pin picker), photos & videos upload, products & services, team, verification request, plan & billing (Razorpay checkout) |
| Admin | Verification queue, business review (details, photos, map, evidence, 5-standard checklist, approve/reject), publish/unpublish/revoke, review moderation, users (disable, make admin), audit log |

## How security works (so you can explain it)

- **Login token never touches JavaScript.** It lives in an `httpOnly` cookie. The browser only ever talks to this website (`/api/...`); the website forwards to the backend and adds the token itself. So there is no CORS setup and a script injected into a page cannot steal the login.
- The forwarder only reaches a fixed list of backend areas, **cannot reach the payment webhook**, ignores any `Authorization` header sent by the browser, and refuses state-changing requests that come from another website.
- `/dashboard` and `/admin` redirect to the login page when you are logged out, and **roles are re-checked on the server** in every page (the backend also checks them again).
- Redirect targets after login are limited to this site (no `?next=https://evil.com`). Links shown from business data only allow `http(s)`.
- The "Verified" badge can only come from an admin approving a request. Owners cannot review their own business.

## Folder map

```
src/app/            pages (each folder = a URL)
src/app/api/        the secure forwarder to the backend
src/components/     reusable pieces (cards, forms, maps, admin buttons…)
src/lib/            helpers: API calls, types, formatting, guards
src/proxy.ts        login gate for /dashboard and /admin
tests/              unit tests for the helpers  (npm test)
```

## Commands

```bash
npm run dev         # development
npm run build       # production build (also type-checks everything)
npm start           # run the production build
npm test            # unit tests
```

## Going live later (notes)

- Set `BACKEND_URL` on the website host to your public backend address. In the backend set `APP_URL` (this site) and `API_URL` (the backend, used in uploaded-file links). Use HTTPS for both: login cookies become `Secure` automatically in production.
- Uploaded photos are served by the backend from `API_URL/uploads/...`. If your host wipes its disk on each deploy, use a persistent volume or move uploads to cloud storage.
- The free OpenStreetMap tile server is fine for development and small sites. For heavy traffic use a tile provider.

## Not done yet

- **AI assistant**: the buttons are in place ("Write a description with AI", AI card on the dashboard) and show "coming soon". The multi-model system is the last phase.
- English only (no Hindi/regional-language switch yet).
- No admin screen for editing places (use the importer in the backend for districts/cities/localities).
- No "my reviews" page and no business owner reply to reviews.
- Razorpay checkout and real email are untested against the live services (they work in test/mock mode only until you add keys).
