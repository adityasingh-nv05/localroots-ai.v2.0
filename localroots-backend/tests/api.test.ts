import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import { pool, query } from '../src/db.js';
import { claimNextTask, completeTask, failTask } from '../src/lib/aiQueue.js';
import { call, makeUser, makeBusiness, geo, PASSWORD, uniq, type App } from './helpers.js';

let app: App;
beforeAll(async () => { app = await buildApp({ rateLimitMax: 100000 }); });
afterAll(async () => { await app.close(); await pool.end(); });

const GOOD_CHECKLIST = { identityDocumentChecked: true, locationConfirmed: true, contactConfirmed: true, photosAuthentic: true, noMisleadingClaims: true };

async function readyForVerification(vendor: string, bizId: string) {
  await call(app, 'POST', `/vendor/businesses/${bizId}/media`, { token: vendor, body: { kind: 'image', url: 'https://example.com/shop.jpg' } });
}

describe('health & reference data', () => {
  it('health ok, 36 states/UTs, categories', async () => {
    expect((await call(app, 'GET', '/health')).body.status).toBe('ok');
    const s = await call(app, 'GET', '/geography/states');
    expect(s.body.states).toHaveLength(36);
    expect(s.body.states.filter((x: any) => x.type === 'union_territory')).toHaveLength(8);
    expect((await call(app, 'GET', '/categories')).body.categories.length).toBeGreaterThan(5);
  });
  it('geography cascade works', async () => {
    const g = await geo();
    const d = await call(app, 'GET', `/geography/states/${g.stateId}/districts`);
    expect(d.body.districts.map((x: any) => x.name)).toContain('Bengaluru Urban');
    const c = await call(app, 'GET', `/geography/districts/${g.districtId}/cities`);
    expect(c.body.cities[0].name).toBe('Bengaluru');
  });
});

describe('auth', () => {
  it('registers as customer, ignores/rejects role escalation', async () => {
    const email = `${uniq()}@example.com`;
    const bad = await call(app, 'POST', '/auth/register', { body: { email, password: PASSWORD, fullName: 'X', role: 'admin' } });
    expect(bad.status).toBe(400);
    const ok = await call(app, 'POST', '/auth/register', { body: { email, password: PASSWORD, fullName: 'X' } });
    expect(ok.status).toBe(201);
    expect(ok.body.user.role).toBe('customer');
    expect(ok.body.user.passwordHash).toBeUndefined();
    expect(JSON.stringify(ok.body)).not.toContain('password_hash');
  });
  it('rejects weak passwords and duplicate emails', async () => {
    const email = `${uniq()}@example.com`;
    expect((await call(app, 'POST', '/auth/register', { body: { email, password: 'short1', fullName: 'X' } })).status).toBe(400);
    expect((await call(app, 'POST', '/auth/register', { body: { email, password: 'onlyletters', fullName: 'X' } })).status).toBe(400);
    await call(app, 'POST', '/auth/register', { body: { email, password: PASSWORD, fullName: 'X' } });
    expect((await call(app, 'POST', '/auth/register', { body: { email: email.toUpperCase(), password: PASSWORD, fullName: 'X' } })).status).toBe(409);
  });
  it('login, wrong password, /me, bad token', async () => {
    const u = await makeUser(app);
    expect((await call(app, 'POST', '/auth/login', { body: { email: u.email, password: 'Wrong123456' } })).status).toBe(401);
    const ok = await call(app, 'POST', '/auth/login', { body: { email: u.email, password: PASSWORD } });
    expect(ok.status).toBe(200);
    expect((await call(app, 'GET', '/auth/me', { token: ok.body.token })).body.user.email).toBe(u.email);
    expect((await call(app, 'GET', '/auth/me', { token: 'garbage' })).status).toBe(401);
    expect((await call(app, 'GET', '/auth/me')).status).toBe(401);
  });
  it('email verification token is single-use', async () => {
    const email = `${uniq()}@example.com`;
    const r = await call(app, 'POST', '/auth/register', { body: { email, password: PASSWORD, fullName: 'X' } });
    expect((await call(app, 'POST', '/auth/verify-email', { body: { token: r.body.devVerifyToken } })).status).toBe(200);
    expect((await call(app, 'POST', '/auth/verify-email', { body: { token: r.body.devVerifyToken } })).status).toBe(400);
    expect((await call(app, 'GET', '/auth/me', { token: r.body.token })).body.user.emailVerified).toBe(true);
  });
  it('password reset works, old password stops working, no account enumeration', async () => {
    const u = await makeUser(app);
    const f = await call(app, 'POST', '/auth/forgot-password', { body: { email: u.email } });
    const ghost = await call(app, 'POST', '/auth/forgot-password', { body: { email: 'nobody@example.com' } });
    expect(ghost.status).toBe(200); expect(ghost.body.ok).toBe(true);
    const r = await call(app, 'POST', '/auth/reset-password', { body: { token: f.body.devResetToken, password: 'NewPassw0rd77' } });
    expect(r.status).toBe(200);
    expect((await call(app, 'POST', '/auth/login', { body: { email: u.email, password: PASSWORD } })).status).toBe(401);
    expect((await call(app, 'POST', '/auth/login', { body: { email: u.email, password: 'NewPassw0rd77' } })).status).toBe(200);
  });
  it('become-vendor needs verified email; role comes from DB, not token', async () => {
    const unverified = await makeUser(app, { verify: false });
    expect((await call(app, 'POST', '/auth/become-vendor', { token: unverified.token })).status).toBe(403);
    const u = await makeUser(app);
    expect((await call(app, 'POST', '/vendor/businesses', { token: u.token, body: {} })).status).toBe(403); // customer
    await call(app, 'POST', '/auth/become-vendor', { token: u.token });
    expect((await call(app, 'GET', '/auth/me', { token: u.token })).body.user.role).toBe('vendor'); // same old token
  });
  it('disabled users are locked out immediately', async () => {
    const admin = await makeUser(app, { role: 'admin' });
    const u = await makeUser(app);
    expect((await call(app, 'POST', `/admin/users/${u.id}/disable`, { token: admin.token })).status).toBe(200);
    expect((await call(app, 'GET', '/auth/me', { token: u.token })).status).toBe(401);
    expect((await call(app, 'POST', '/auth/login', { body: { email: u.email, password: PASSWORD } })).status).toBe(401);
  });
});

describe('vendor business lifecycle & trust rules', () => {
  it('new business is unpublished, unverified, has a free trial, and is invisible publicly', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const b = await makeBusiness(app, v.token);
    const mine = await call(app, 'GET', `/vendor/businesses/${b.id}`, { token: v.token });
    expect(mine.body.business.is_active).toBe(false);
    expect(mine.body.business.verification_status).toBe('unverified');
    expect(mine.body.subscription.status).toBe('trialing');
    expect(mine.body.myRole).toBe('owner');
    expect((await call(app, 'GET', `/businesses/${b.slug}`)).status).toBe(404);
    const search = await call(app, 'GET', `/businesses?q=${encodeURIComponent('Test Cafe')}&pageSize=50`);
    expect(search.body.results.find((r: any) => r.id === b.id)).toBeUndefined();
  });
  it('vendors cannot set trust fields (verified, active, ratings)', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const b = await makeBusiness(app, v.token);
    for (const field of [{ is_active: true }, { isActive: true }, { verification_status: 'verified' }, { verificationStatus: 'verified' }, { ratingAvg: 5 }]) {
      expect((await call(app, 'PATCH', `/vendor/businesses/${b.id}`, { token: v.token, body: field })).status).toBe(400);
    }
    const create = await call(app, 'POST', '/vendor/businesses', { token: v.token, body: { ...(await geo()), name: 'Sneaky', verificationStatus: 'verified' } });
    expect(create.status).toBe(400);
  });
  it('rejects a city that is not inside the chosen district', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const g = await geo();
    const r = await call(app, 'POST', '/vendor/businesses', { token: v.token, body: {
      name: 'Wrong Place Cafe', categoryId: g.categoryId, stateId: g.stateId, districtId: g.districtId, cityId: g.mysuruCity } });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe('invalid_reference');
  });
  it('validates input (pincode, phone, coords pairing)', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const g = await geo();
    const base = { name: 'Valid Name', categoryId: g.categoryId, stateId: g.stateId, districtId: g.districtId, cityId: g.cityId };
    expect((await call(app, 'POST', '/vendor/businesses', { token: v.token, body: { ...base, pincode: '012345' } })).status).toBe(400);
    expect((await call(app, 'POST', '/vendor/businesses', { token: v.token, body: { ...base, phone: 'abc' } })).status).toBe(400);
    expect((await call(app, 'POST', '/vendor/businesses', { token: v.token, body: { ...base, latitude: 12.9 } })).status).toBe(400);
    expect((await call(app, 'POST', '/vendor/businesses', { token: v.token, body: { ...base, latitude: 95, longitude: 77 } })).status).toBe(400);
  });
  it('another vendor cannot see or edit my business (404), staff has limited rights', async () => {
    const owner = await makeUser(app, { role: 'vendor' });
    const other = await makeUser(app, { role: 'vendor' });
    const staff = await makeUser(app, { role: 'vendor' });
    const b = await makeBusiness(app, owner.token);
    expect((await call(app, 'GET', `/vendor/businesses/${b.id}`, { token: other.token })).status).toBe(404);
    expect((await call(app, 'PATCH', `/vendor/businesses/${b.id}`, { token: other.token, body: { name: 'Hijacked' } })).status).toBe(404);
    expect((await call(app, 'POST', `/vendor/businesses/${b.id}/members`, { token: owner.token, body: { email: staff.email, role: 'staff' } })).status).toBe(201);
    // staff: can add listings, cannot edit business or manage team or verify
    expect((await call(app, 'POST', `/vendor/businesses/${b.id}/listings`, { token: staff.token, body: { name: 'Filter Coffee', priceInr: 40 } })).status).toBe(201);
    expect((await call(app, 'PATCH', `/vendor/businesses/${b.id}`, { token: staff.token, body: { name: 'Nope Cafe' } })).status).toBe(403);
    expect((await call(app, 'POST', `/vendor/businesses/${b.id}/members`, { token: staff.token, body: { email: other.email, role: 'manager' } })).status).toBe(403);
    expect((await call(app, 'POST', `/vendor/businesses/${b.id}/verification-requests`, { token: staff.token, body: {} })).status).toBe(403);
    // owner edits fine
    expect((await call(app, 'PATCH', `/vendor/businesses/${b.id}`, { token: owner.token, body: { name: 'Renamed Cafe' } })).status).toBe(200);
  });
  it('products: CRUD + validation', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const b = await makeBusiness(app, v.token);
    const c = await call(app, 'POST', `/vendor/businesses/${b.id}/listings`, { token: v.token, body: { kind: 'service', name: 'Catering', priceInr: 5000.5 } });
    expect(c.status).toBe(201);
    expect((await call(app, 'POST', `/vendor/businesses/${b.id}/listings`, { token: v.token, body: { name: 'Bad', priceInr: -1 } })).status).toBe(400);
    const id = c.body.listing.id;
    expect((await call(app, 'PATCH', `/vendor/businesses/${b.id}/listings/${id}`, { token: v.token, body: { isAvailable: false } })).body.listing.is_available).toBe(false);
    expect((await call(app, 'DELETE', `/vendor/businesses/${b.id}/listings/${id}`, { token: v.token })).status).toBe(204);
  });
  it('moving location requires a consistent set of ids', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const b = await makeBusiness(app, v.token);
    const g = await geo();
    expect((await call(app, 'PATCH', `/vendor/businesses/${b.id}`, { token: v.token, body: { cityId: g.mysuruCity } })).status).toBe(400);
  });
});

describe('verification workflow (vendors cannot self-verify)', () => {
  it('incomplete listings cannot request verification', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const b = await makeBusiness(app, v.token, { description: 'short' });
    const r = await call(app, 'POST', `/vendor/businesses/${b.id}/verification-requests`, { token: v.token, body: { registrationNumber: 'GSTIN123' } });
    expect(r.status).toBe(422);
    expect(r.body.message).toContain('description');
    expect(r.body.message).toContain('photo');
  });
  it('full flow: request -> admin rejects incomplete checklist -> approves -> verified + published + searchable', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const admin = await makeUser(app, { role: 'admin' });
    const b = await makeBusiness(app, v.token, { name: 'Verified Dosa Corner' });
    await readyForVerification(v.token, b.id);
    const req = await call(app, 'POST', `/vendor/businesses/${b.id}/verification-requests`, { token: v.token, body: { registrationNumber: 'FSSAI-1234', registrationType: 'fssai' } });
    expect(req.status).toBe(201);
    expect((await call(app, 'POST', `/vendor/businesses/${b.id}/verification-requests`, { token: v.token, body: { registrationNumber: 'x' } })).status).toBe(409); // already pending
    const id = req.body.request.id;
    // vendor and customers cannot decide
    expect((await call(app, 'POST', `/admin/verification-requests/${id}/approve`, { token: v.token, body: { checklist: GOOD_CHECKLIST } })).status).toBe(403);
    // admin: partial checklist refused
    const partial = await call(app, 'POST', `/admin/verification-requests/${id}/approve`, { token: admin.token, body: { checklist: { ...GOOD_CHECKLIST, photosAuthentic: false } } });
    expect(partial.status).toBe(422);
    expect((await call(app, 'GET', `/businesses/${b.slug}`)).status).toBe(404);
    // approve
    expect((await call(app, 'POST', `/admin/verification-requests/${id}/approve`, { token: admin.token, body: { checklist: GOOD_CHECKLIST, note: 'Visited' } })).status).toBe(200);
    expect((await call(app, 'POST', `/admin/verification-requests/${id}/approve`, { token: admin.token, body: { checklist: GOOD_CHECKLIST } })).status).toBe(409); // decided already
    const pub = await call(app, 'GET', `/businesses/${b.slug}`);
    expect(pub.status).toBe(200);
    expect(pub.body.business.is_verified).toBe(true);
    const s = await call(app, 'GET', `/businesses?q=dosa&verifiedOnly=true`);
    expect(s.body.results.map((r: any) => r.id)).toContain(b.id);
  });
  it('rejection records a note and allows re-request', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const admin = await makeUser(app, { role: 'admin' });
    const b = await makeBusiness(app, v.token);
    await readyForVerification(v.token, b.id);
    const req = await call(app, 'POST', `/vendor/businesses/${b.id}/verification-requests`, { token: v.token, body: { registrationNumber: 'ABC' } });
    expect((await call(app, 'POST', `/admin/verification-requests/${req.body.request.id}/reject`, { token: admin.token, body: { note: 'Photos look copied' } })).status).toBe(200);
    const hist = await call(app, 'GET', `/vendor/businesses/${b.id}/verification-requests`, { token: v.token });
    expect(hist.body.requests[0].decision_note).toBe('Photos look copied');
    expect((await call(app, 'POST', `/vendor/businesses/${b.id}/verification-requests`, { token: v.token, body: { registrationNumber: 'ABC' } })).status).toBe(201);
  });
  it('an admin cannot verify a business they belong to', async () => {
    const adminVendor = await makeUser(app, { role: 'vendor' });
    const b = await makeBusiness(app, adminVendor.token);
    await readyForVerification(adminVendor.token, b.id);
    const req = await call(app, 'POST', `/vendor/businesses/${b.id}/verification-requests`, { token: adminVendor.token, body: { registrationNumber: 'ABC' } });
    await query(`UPDATE users SET role='admin' WHERE id=$1`, [adminVendor.id]);
    const r = await call(app, 'POST', `/admin/verification-requests/${req.body.request.id}/approve`, { token: adminVendor.token, body: { checklist: GOOD_CHECKLIST } });
    expect(r.status).toBe(403);
  });
  it('admin can publish without verifying, unpublish (revokes verification), and DB blocks verified+inactive', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const admin = await makeUser(app, { role: 'admin' });
    const b = await makeBusiness(app, v.token);
    expect((await call(app, 'POST', `/admin/businesses/${b.id}/publish`, { token: admin.token })).status).toBe(200);
    expect((await call(app, 'GET', `/businesses/${b.slug}`)).body.business.is_verified).toBe(false);
    expect((await call(app, 'POST', `/admin/businesses/${b.id}/unpublish`, { token: admin.token, body: { note: 'spam reports' } })).status).toBe(200);
    expect((await call(app, 'GET', `/businesses/${b.slug}`)).status).toBe(404);
    await expect(query(`UPDATE businesses SET verification_status='verified', verified_at=now(), is_active=false WHERE id=$1`, [b.id])).rejects.toThrow();
  });
  it('non-admins are blocked from every admin route', async () => {
    const c = await makeUser(app);
    const v = await makeUser(app, { role: 'vendor' });
    for (const t of [c.token, v.token]) {
      expect((await call(app, 'GET', '/admin/verification-requests', { token: t })).status).toBe(403);
      expect((await call(app, 'GET', '/admin/users', { token: t })).status).toBe(403);
      expect((await call(app, 'GET', '/admin/audit-log', { token: t })).status).toBe(403);
    }
    expect((await call(app, 'GET', '/admin/users')).status).toBe(401);
  });
  it('audit log records sensitive actions', async () => {
    const admin = await makeUser(app, { role: 'admin' });
    const log = await call(app, 'GET', '/admin/audit-log', { token: admin.token });
    const actions = log.body.entries.map((e: any) => e.action);
    expect(actions).toContain('verification.approve');
    expect(actions).toContain('business.create');
  });
});

describe('search & discovery', () => {
  it('filters by category, pincode, location, text; paginates; distance sort', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const admin = await makeUser(app, { role: 'admin' });
    const g = await geo();
    const near = await makeBusiness(app, v.token, { name: 'Zebra Bakery Near', pincode: '560038', latitude: 12.9784, longitude: 77.6408 });
    const far = await makeBusiness(app, v.token, { name: 'Zebra Bakery Far', pincode: '570001', latitude: 12.2958, longitude: 76.6394 });
    for (const b of [near, far]) await call(app, 'POST', `/admin/businesses/${b.id}/publish`, { token: admin.token });
    const all = await call(app, 'GET', '/businesses?q=zebra');
    expect(all.body.total).toBe(2);
    expect((await call(app, 'GET', '/businesses?q=zebra&pincode=570001')).body.results.map((r: any) => r.id)).toEqual([far.id]);
    expect((await call(app, 'GET', `/businesses?q=zebra&cityId=${g.cityId}`)).body.total).toBe(2);
    expect((await call(app, 'GET', '/businesses?q=zebra&category=services')).body.total).toBe(0);
    const radius = await call(app, 'GET', '/businesses?q=zebra&lat=12.9716&lng=77.5946&radiusKm=10');
    expect(radius.body.results.map((r: any) => r.id)).toEqual([near.id]);
    const sorted = await call(app, 'GET', '/businesses?q=zebra&lat=12.9716&lng=77.5946&sort=distance');
    expect(sorted.body.results[0].id).toBe(near.id);
    expect(sorted.body.results[0].distance_km).toBeLessThan(sorted.body.results[1].distance_km);
    const page = await call(app, 'GET', '/businesses?q=zebra&pageSize=1&page=2');
    expect(page.body.results).toHaveLength(1); expect(page.body.totalPages).toBe(2);
    // partial text + LIKE wildcard safety
    expect((await call(app, 'GET', '/businesses?q=zebr')).body.total).toBeGreaterThanOrEqual(2);
    expect((await call(app, 'GET', '/businesses?q=%25')).body.total).toBe(0);
  });
  it('rejects bad query params', async () => {
    expect((await call(app, 'GET', '/businesses?pageSize=1000')).status).toBe(400);
    expect((await call(app, 'GET', '/businesses?lat=12')).status).toBe(400);
    expect((await call(app, 'GET', '/businesses?sort=distance')).status).toBe(400);
    expect((await call(app, 'GET', '/businesses?stateId=not-a-uuid')).status).toBe(400);
    expect((await call(app, 'GET', "/businesses?q=';DROP TABLE users;--")).status).toBe(200);
    expect((await call(app, 'GET', '/businesses/not-a-real-slug')).status).toBe(404);
  });
});

describe('reviews', () => {
  it('genuine-review rules, aggregates, moderation', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const admin = await makeUser(app, { role: 'admin' });
    const b = await makeBusiness(app, v.token);
    await call(app, 'POST', `/admin/businesses/${b.id}/publish`, { token: admin.token });
    const a = await makeUser(app), c = await makeUser(app), unverified = await makeUser(app, { verify: false });

    expect((await call(app, 'POST', `/businesses/${b.id}/reviews`, { body: { rating: 5 } })).status).toBe(401);
    expect((await call(app, 'POST', `/businesses/${b.id}/reviews`, { token: unverified.token, body: { rating: 5 } })).status).toBe(403);
    expect((await call(app, 'POST', `/businesses/${b.id}/reviews`, { token: a.token, body: { rating: 6 } })).status).toBe(400);
    expect((await call(app, 'POST', `/businesses/${b.id}/reviews`, { token: v.token, body: { rating: 5 } })).status).toBe(400); // owner reviewing self

    const r1 = await call(app, 'POST', `/businesses/${b.id}/reviews`, { token: a.token, body: { rating: 5, title: 'Great', body: 'Loved it' } });
    expect(r1.status).toBe(201);
    expect((await call(app, 'POST', `/businesses/${b.id}/reviews`, { token: a.token, body: { rating: 1 } })).status).toBe(409); // one per person
    await call(app, 'POST', `/businesses/${b.id}/reviews`, { token: c.token, body: { rating: 2 } });

    let pub = (await call(app, 'GET', `/businesses/${b.slug}`)).body.business;
    expect(pub.rating_count).toBe(2); expect(pub.rating_avg).toBe(3.5);

    // edit own review
    await call(app, 'PUT', `/businesses/${b.id}/reviews/mine`, { token: c.token, body: { rating: 4 } });
    pub = (await call(app, 'GET', `/businesses/${b.slug}`)).body.business;
    expect(pub.rating_avg).toBe(4.5);

    // admin hides a review -> removed from list and average
    expect((await call(app, 'POST', `/admin/reviews/${r1.body.review.id}/hide`, { token: a.token })).status).toBe(403);
    await call(app, 'POST', `/admin/reviews/${r1.body.review.id}/hide`, { token: admin.token });
    pub = (await call(app, 'GET', `/businesses/${b.slug}`)).body.business;
    expect(pub.rating_count).toBe(1); expect(pub.rating_avg).toBe(4);

    const list = await call(app, 'GET', `/businesses/${b.id}/reviews`);
    expect(list.body.reviews).toHaveLength(1);
    expect(list.body.reviews[0].author_first_name).toBe('Test');
    expect(JSON.stringify(list.body)).not.toContain('@example.com');   // reviewer emails never exposed

    // delete own review
    expect((await call(app, 'DELETE', `/businesses/${b.id}/reviews/mine`, { token: c.token })).status).toBe(204);
    expect((await call(app, 'GET', `/businesses/${b.slug}`)).body.business.rating_count).toBe(0);
  });
  it('cannot review an unpublished business', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const b = await makeBusiness(app, v.token);
    const a = await makeUser(app);
    expect((await call(app, 'POST', `/businesses/${b.id}/reviews`, { token: a.token, body: { rating: 5 } })).status).toBe(404);
  });
});

describe('AI task queue', () => {
  it('vendor enqueues, subscription gating, access control, worker claim/complete/retry', async () => {
    await query(`DELETE FROM ai_tasks`);   // isolate from tasks other test files queued
    const v = await makeUser(app, { role: 'vendor' });
    const other = await makeUser(app, { role: 'vendor' });
    const b = await makeBusiness(app, v.token);
    expect((await call(app, 'POST', '/ai/tasks', { token: v.token, body: { type: 'listing_description' } })).status).toBe(400); // businessId needed
    expect((await call(app, 'POST', '/ai/tasks', { token: other.token, body: { type: 'listing_description', businessId: b.id } })).status).toBe(404);
    expect((await call(app, 'POST', '/ai/tasks', { token: v.token, body: { type: 'search_rerank' } })).status).toBe(403);
    const t = await call(app, 'POST', '/ai/tasks', { token: v.token, body: { type: 'listing_description', businessId: b.id, input: { tone: 'friendly' } } });
    expect(t.status).toBe(202);
    expect((await call(app, 'GET', `/ai/tasks/${t.body.task.id}`, { token: other.token })).status).toBe(404);

    // worker side
    const claimed = await claimNextTask(['listing_description']);
    expect(claimed?.id).toBe(t.body.task.id);
    await failTask(claimed!.id, 'model timeout');
    expect((await call(app, 'GET', `/ai/tasks/${t.body.task.id}`, { token: v.token })).body.task.status).toBe('queued'); // retried
    const again = await claimNextTask(['listing_description']);
    await completeTask(again!.id, { text: 'Hello' });
    const done = await call(app, 'GET', `/ai/tasks/${t.body.task.id}`, { token: v.token });
    expect(done.body.task.status).toBe('succeeded'); expect(done.body.task.output.text).toBe('Hello');

    // trial expired -> payment required
    await query(`UPDATE subscriptions SET trial_ends_at = now() - interval '1 day' WHERE business_id=$1`, [b.id]);
    expect((await call(app, 'POST', '/ai/tasks', { token: v.token, body: { type: 'listing_description', businessId: b.id } })).status).toBe(402);
  });
  it('two workers never claim the same task', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const b = await makeBusiness(app, v.token);
    await query(`DELETE FROM ai_tasks`);
    for (let i = 0; i < 5; i++) await call(app, 'POST', '/ai/tasks', { token: v.token, body: { type: 'review_summary', businessId: b.id } });
    const claims = await Promise.all(Array.from({ length: 8 }, () => claimNextTask()));
    const ids = claims.filter(Boolean).map((c) => c!.id);
    expect(ids).toHaveLength(5);
    expect(new Set(ids).size).toBe(5);
  });
});
