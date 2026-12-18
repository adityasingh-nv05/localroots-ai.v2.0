import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { buildApp } from '../src/app.js';
import { pool, query } from '../src/db.js';
import { outbox } from '../src/lib/mailer.js';
import { setRazorpayFetch } from '../src/lib/razorpay.js';
import { expireSubscriptions } from '../src/lib/billing.js';
import { runImport } from '../src/geo/importer.js';
import { call, makeUser, makeBusiness, PASSWORD, uniq, type App } from './helpers.js';

let app: App;
beforeAll(async () => { app = await buildApp({ rateLimitMax: 100000 }); });
afterAll(async () => { await app.close(); await pool.end(); fs.rmSync('.test-uploads', { recursive: true, force: true }); });

const GOOD = { identityDocumentChecked: true, locationConfirmed: true, contactConfirmed: true, photosAuthentic: true, noMisleadingClaims: true };

/* ------------------------------------------------------------------ email */
describe('email', () => {
  it('sends a verification email with a working link on register', async () => {
    outbox.length = 0;
    const email = `${uniq()}@example.com`;
    const r = await call(app, 'POST', '/auth/register', { body: { email, password: PASSWORD, fullName: 'Asha Rao' } });
    const mail = outbox.find((m) => m.to === email)!;
    expect(mail.subject).toContain('Verify');
    expect(mail.text).toContain(`/verify-email?token=${r.body.devVerifyToken}`);
    expect(mail.html).toContain('Asha Rao');
  });
  it('escapes HTML in names (no markup injection into emails)', async () => {
    outbox.length = 0;
    const email = `${uniq()}@example.com`;
    await call(app, 'POST', '/auth/register', { body: { email, password: PASSWORD, fullName: '<script>alert(1)</script>' } });
    expect(outbox.find((m) => m.to === email)!.html).not.toContain('<script>');
  });
  it('password reset email goes only to real accounts', async () => {
    const u = await makeUser(app);
    outbox.length = 0;
    await call(app, 'POST', '/auth/forgot-password', { body: { email: 'nobody-here@example.com' } });
    expect(outbox).toHaveLength(0);
    const f = await call(app, 'POST', '/auth/forgot-password', { body: { email: u.email } });
    expect(outbox).toHaveLength(1);
    expect(outbox[0].text).toContain(`/reset-password?token=${f.body.devResetToken}`);
  });
  it('vendor is emailed when verification is approved or rejected', async () => {
    const v = await makeUser(app, { role: 'vendor' }), admin = await makeUser(app, { role: 'admin' });
    const b = await makeBusiness(app, v.token, { name: 'Mailed Bakery' });
    await call(app, 'POST', `/vendor/businesses/${b.id}/media`, { token: v.token, body: { kind: 'image', url: 'https://example.com/a.jpg' } });
    const req = await call(app, 'POST', `/vendor/businesses/${b.id}/verification-requests`, { token: v.token, body: { registrationNumber: 'X1' } });
    outbox.length = 0;
    await call(app, 'POST', `/admin/verification-requests/${req.body.request.id}/reject`, { token: admin.token, body: { note: 'Photos look copied' } });
    expect(outbox.find((m) => m.to === v.email)!.text).toContain('Photos look copied');
    const req2 = await call(app, 'POST', `/vendor/businesses/${b.id}/verification-requests`, { token: v.token, body: { registrationNumber: 'X1' } });
    outbox.length = 0;
    await call(app, 'POST', `/admin/verification-requests/${req2.body.request.id}/approve`, { token: admin.token, body: { checklist: GOOD } });
    expect(outbox.find((m) => m.to === v.email)!.subject).toContain('Mailed Bakery');
  });
});

/* ---------------------------------------------------------------- uploads */
function multipart(filename: string, data: Buffer, fields: Record<string, string> = {}) {
  const boundary = '----lrtest' + crypto.randomBytes(6).toString('hex');
  const parts: Buffer[] = [];
  for (const [k, v] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: application/octet-stream\r\n\r\n`), data, Buffer.from(`\r\n--${boundary}--\r\n`));
  return { payload: Buffer.concat(parts), headers: { 'content-type': `multipart/form-data; boundary=${boundary}` } };
}
async function upload(token: string, bizId: string, filename: string, data: Buffer, fields: Record<string, string> = {}) {
  const m = multipart(filename, data, fields);
  const res = await app.inject({ method: 'POST', url: `/vendor/businesses/${bizId}/media/upload`, headers: { ...m.headers, authorization: `Bearer ${token}` }, payload: m.payload });
  return { status: res.statusCode, body: res.json() as any };
}
const jpegWithExif = () => sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#3a7' } })
  .withMetadata({ exif: { IFD0: { Copyright: 'LeakyCameraSecret' } } }).jpeg().toBuffer();

describe('uploads', () => {
  it('accepts a real photo, strips metadata, shrinks it, serves it safely', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const b = await makeBusiness(app, v.token);
    const original = await jpegWithExif();
    expect(original.includes(Buffer.from('LeakyCameraSecret'))).toBe(true);
    const r = await upload(v.token, b.id, 'holiday.jpg', original, { caption: 'Front of shop' });
    expect(r.status).toBe(201);
    expect(r.body.media.kind).toBe('image');
    expect(r.body.media.url).toMatch(/\/uploads\/.+\.webp$/);
    expect(r.body.media.caption).toBe('Front of shop');
    const key = r.body.media.url.split('/uploads/')[1];
    const onDisk = fs.readFileSync(path.resolve('.test-uploads', key));
    expect(onDisk.includes(Buffer.from('LeakyCameraSecret'))).toBe(false);
    const meta = await sharp(onDisk).metadata();
    expect(meta.exif).toBeUndefined();
    expect(Math.max(meta.width!, meta.height!)).toBeLessThanOrEqual(1600);
    const served = await app.inject({ method: 'GET', url: `/uploads/${key}` });
    expect(served.statusCode).toBe(200);
    expect(served.headers['content-type']).toBe('image/webp');
    expect(served.headers['x-content-type-options']).toBe('nosniff');
    expect(served.headers['cross-origin-resource-policy']).toBe('cross-origin');
    // delete removes DB row AND file
    expect((await call(app, 'DELETE', `/vendor/businesses/${b.id}/media/${r.body.media.id}`, { token: v.token })).status).toBe(204);
    expect(fs.existsSync(path.resolve('.test-uploads', key))).toBe(false);
  });
  it('rejects disguised / dangerous / oversized files', async () => {
    const v = await makeUser(app, { role: 'vendor' });
    const b = await makeBusiness(app, v.token);
    expect((await upload(v.token, b.id, 'pic.png', Buffer.from('<html><script>alert(1)</script></html>'.padEnd(100, ' ')))).status).toBe(415);
    expect((await upload(v.token, b.id, 'run.jpg', Buffer.from('MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00\xff\xff'.padEnd(100, '\0'), 'latin1'))).status).toBe(415);
    expect((await upload(v.token, b.id, 'x.svg', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>1</script></svg>'.padEnd(100, ' ')))).status).toBe(415);
    const big = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(9 * 1024 * 1024)]);
    expect((await upload(v.token, b.id, 'big.png', big)).status).toBe(413);
    // valid header but corrupt body
    const corrupt = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('not really a jpeg at all'.repeat(10))]);
    expect((await upload(v.token, b.id, 'bad.jpg', corrupt)).status).toBe(422);
    expect((await query('SELECT count(*)::int n FROM business_media WHERE business_id=$1', [b.id])).rows[0].n).toBe(0);
  });
  it('accepts an MP4 by its bytes; enforces permissions', async () => {
    const owner = await makeUser(app, { role: 'vendor' }), other = await makeUser(app, { role: 'vendor' }), staff = await makeUser(app, { role: 'vendor' });
    const b = await makeBusiness(app, owner.token);
    await call(app, 'POST', `/vendor/businesses/${b.id}/members`, { token: owner.token, body: { email: staff.email, role: 'staff' } });
    const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 0x18]), Buffer.from('ftypisom'), Buffer.alloc(40)]);
    expect((await upload(owner.token, b.id, 'tour.mp4', mp4)).body.media.kind).toBe('video');
    expect((await upload(other.token, b.id, 'tour.mp4', mp4)).status).toBe(404);
    expect((await upload(staff.token, b.id, 'tour.mp4', mp4)).status).toBe(403);
    const cust = await makeUser(app);
    expect((await upload(cust.token, b.id, 'tour.mp4', mp4)).status).toBe(403);
  });
  it('cannot read files outside the upload folder', async () => {
    for (const u of ['/uploads/../.env', '/uploads/%2e%2e/.env', '/uploads/..%2f..%2fpackage.json', '/uploads/']) {
      const r = await app.inject({ method: 'GET', url: u });
      expect([400, 403, 404]).toContain(r.statusCode);
      expect(r.body).not.toContain('JWT_SECRET');
    }
  });
});

/* ---------------------------------------------------------------- billing */
const hmac = (secret: string, body: string | Buffer) => crypto.createHmac('sha256', secret).update(body).digest('hex');
const rzpCalls: { url: string; body: any }[] = [];
let subCounter = 0;
setRazorpayFetch((async (url: any, init: any) => {
  const body = init?.body ? JSON.parse(init.body) : {};
  rzpCalls.push({ url: String(url), body });
  if (String(url).endsWith('/subscriptions')) return new Response(JSON.stringify({ id: `sub_test_${++subCounter}_${Date.now()}`, status: 'created' }), { status: 200 });
  return new Response(JSON.stringify({ status: 'cancelled' }), { status: 200 });
}) as any);

async function webhook(event: object, opts: { secret?: string; id?: string; omitSig?: boolean } = {}) {
  const raw = JSON.stringify(event);
  const headers: Record<string, string> = { 'content-type': 'application/json', 'x-razorpay-event-id': opts.id ?? `evt_${uniq()}` };
  if (!opts.omitSig) headers['x-razorpay-signature'] = hmac(opts.secret ?? 'test_webhook_secret', raw);
  const res = await app.inject({ method: 'POST', url: '/billing/webhook', headers, payload: raw });
  return { status: res.statusCode, body: res.json() as any };
}
const subEvent = (event: string, subId: string, extra: any = {}, payment?: any) => ({
  event, payload: { subscription: { entity: { id: subId, status: 'x', ...extra } }, ...(payment ? { payment: { entity: payment } } : {}) },
});

describe('billing (Razorpay)', () => {
  async function setup() {
    const v = await makeUser(app, { role: 'vendor' });
    const b = await makeBusiness(app, v.token);
    const sub = async () => (await query('SELECT * FROM subscriptions WHERE business_id=$1', [b.id])).rows[0];
    return { v, b, sub };
  }
  it('lists plans', async () => {
    const r = await call(app, 'GET', '/billing/plans');
    expect(r.body.billingEnabled).toBe(true);
    expect(r.body.plans).toEqual([{ plan: 'basic', available: true }, { plan: 'growth', available: true }]);
    expect(JSON.stringify(r.body)).not.toContain('test_key_secret');
  });
  it('subscribe during trial: first charge is scheduled for trial end; only the owner can do it', async () => {
    const { v, b, sub } = await setup();
    const other = await makeUser(app, { role: 'vendor' });
    expect((await call(app, 'POST', `/billing/businesses/${b.id}/subscribe`, { token: other.token, body: { plan: 'basic' } })).status).toBe(404);
    expect((await call(app, 'POST', `/billing/businesses/${b.id}/subscribe`, { token: v.token, body: { plan: 'platinum' } })).status).toBe(400);
    rzpCalls.length = 0;
    const r = await call(app, 'POST', `/billing/businesses/${b.id}/subscribe`, { token: v.token, body: { plan: 'basic' } });
    expect(r.status).toBe(200);
    expect(r.body.startsAfterTrial).toBe(true);
    expect(r.body.keyId).toBe('rzp_test_key');
    expect(JSON.stringify(r.body)).not.toContain('test_key_secret');
    const sent = rzpCalls[0];
    expect(sent.body.plan_id).toBe('plan_basic_test');
    expect(sent.body.notes.business_id).toBe(b.id);
    expect(sent.body.start_at).toBe(Math.floor(new Date((await sub()).trial_ends_at).getTime() / 1000));
    expect((await sub()).pending_plan).toBe('basic');
  });
  it('checkout verification checks the signature', async () => {
    const { v, b, sub } = await setup();
    const { body } = await call(app, 'POST', `/billing/businesses/${b.id}/subscribe`, { token: v.token, body: { plan: 'growth' } });
    const sid = body.subscriptionId, pid = 'pay_123';
    expect((await call(app, 'POST', `/billing/businesses/${b.id}/verify-payment`, { token: v.token, body: { paymentId: pid, subscriptionId: sid, signature: 'f'.repeat(64) } })).status).toBe(400);
    expect((await call(app, 'POST', `/billing/businesses/${b.id}/verify-payment`, { token: v.token, body: { paymentId: pid, subscriptionId: 'sub_someone_elses', signature: hmac('test_key_secret', `${pid}|sub_someone_elses`) } })).status).toBe(400);
    const ok = await call(app, 'POST', `/billing/businesses/${b.id}/verify-payment`, { token: v.token, body: { paymentId: pid, subscriptionId: sid, signature: hmac('test_key_secret', `${pid}|${sid}`) } });
    expect(ok.body.verified).toBe(true);
    const s = await sub();
    expect(s.plan).toBe('growth'); expect(s.status).toBe('trialing');       // authorised, not yet charged
  });
  it('webhook: rejects bad/missing signatures, ignores unknown subscriptions', async () => {
    expect((await webhook(subEvent('subscription.activated', 'sub_x'), { omitSig: true })).status).toBe(400);
    expect((await webhook(subEvent('subscription.activated', 'sub_x'), { secret: 'wrong' })).status).toBe(400);
    expect((await webhook(subEvent('subscription.activated', 'sub_unknown_zzz'))).status).toBe(200);
  });
  it('webhook lifecycle: activate -> charge -> replay-safe -> halted -> cancelled -> expired', async () => {
    const { v, b, sub } = await setup();
    const sid = (await call(app, 'POST', `/billing/businesses/${b.id}/subscribe`, { token: v.token, body: { plan: 'basic' } })).body.subscriptionId;
    const periodEnd = Math.floor(Date.now() / 1000) + 30 * 86400;

    const evId = `evt_${uniq()}`;
    expect((await webhook(subEvent('subscription.activated', sid, { current_end: periodEnd }), { id: evId })).status).toBe(200);
    let s = await sub();
    expect(s.status).toBe('active'); expect(s.plan).toBe('basic');
    expect(Math.abs(new Date(s.current_period_end).getTime() / 1000 - periodEnd)).toBeLessThan(2);

    // replay of the same event id does nothing (even if content changed)
    await query(`UPDATE subscriptions SET status='past_due' WHERE business_id=$1`, [b.id]);
    expect((await webhook(subEvent('subscription.activated', sid, { current_end: periodEnd }), { id: evId })).status).toBe(200);
    expect((await sub()).status).toBe('past_due');
    expect((await query('SELECT count(*)::int n FROM billing_events WHERE event_id=$1', [evId])).rows[0].n).toBe(1);

    // a charge records a payment (idempotent per payment id) and re-activates
    const pay = { id: `pay_${uniq()}`, amount: 49900, currency: 'INR', status: 'captured', subscription_id: sid };
    await webhook(subEvent('subscription.charged', sid, { current_end: periodEnd }, pay));
    await webhook(subEvent('subscription.charged', sid, { current_end: periodEnd }, pay));
    expect((await sub()).status).toBe('active');
    const pays = await call(app, 'GET', `/billing/businesses/${b.id}`, { token: v.token });
    expect(pays.body.payments).toHaveLength(1);
    expect(pays.body.payments[0].amount_paise).toBe(49900);

    // failed renewals -> past_due -> paid features blocked
    await webhook(subEvent('subscription.halted', sid));
    expect((await sub()).status).toBe('past_due');
    expect((await call(app, 'POST', '/ai/tasks', { token: v.token, body: { type: 'listing_description', businessId: b.id } })).status).toBe(402);

    // cancelled but paid period still running -> access continues
    await webhook(subEvent('subscription.cancelled', sid, { current_end: periodEnd }));
    expect((await sub()).status).toBe('cancelled');
    expect((await call(app, 'POST', '/ai/tasks', { token: v.token, body: { type: 'listing_description', businessId: b.id } })).status).toBe(202);

    // period over -> expiry job -> blocked
    await query(`UPDATE subscriptions SET current_period_end = now() - interval '1 hour' WHERE business_id=$1`, [b.id]);
    expect(await expireSubscriptions()).toBeGreaterThanOrEqual(1);
    expect((await sub()).status).toBe('expired');
    expect((await call(app, 'POST', '/ai/tasks', { token: v.token, body: { type: 'listing_description', businessId: b.id } })).status).toBe(402);
  });
  it('cancel asks the provider to stop at period end', async () => {
    const { v, b, sub } = await setup();
    expect((await call(app, 'POST', `/billing/businesses/${b.id}/cancel`, { token: v.token })).status).toBe(400); // nothing to cancel yet
    const sid = (await call(app, 'POST', `/billing/businesses/${b.id}/subscribe`, { token: v.token, body: { plan: 'basic' } })).body.subscriptionId;
    rzpCalls.length = 0;
    expect((await call(app, 'POST', `/billing/businesses/${b.id}/cancel`, { token: v.token })).status).toBe(200);
    expect(rzpCalls[0].url).toContain(`/subscriptions/${sid}/cancel`);
    expect(rzpCalls[0].body.cancel_at_cycle_end).toBe(1);
    expect((await sub()).cancel_at_period_end).toBe(true);
  });
  it('expiry job: lapsed trials expire, but a trial with a pending card authorisation gets a grace period', async () => {
    const a = await setup(), c = await setup();
    await query(`UPDATE subscriptions SET trial_ends_at = now() - interval '1 day' WHERE business_id = ANY($1)`, [[a.b.id, c.b.id]]);
    await query(`UPDATE subscriptions SET provider='razorpay', provider_subscription_id=$2, pending_plan='basic' WHERE business_id=$1`, [c.b.id, `sub_grace_${uniq()}`]);
    await expireSubscriptions();
    expect((await a.sub()).status).toBe('expired');
    expect((await c.sub()).status).toBe('trialing');
  });
});

/* -------------------------------------------------------- geography import */
function writeCsvs(files: Record<string, string>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'geo-'));
  for (const [n, c] of Object.entries(files)) fs.writeFileSync(path.join(dir, n), c);
  return dir;
}
const opts = (dir: string, over: any = {}) => ({ dir, apply: false, publish: false, source: 'test-import', maxRejectPercent: 100, ...over });
const FILES = {
  'states.csv': 'lgd_code,name\nTS29,Karnataka\nTS07,NCT of Delhi\nTS99,Atlantis\n',
  'districts.csv': 'lgd_code,name,state_lgd_code,state_name\nTD1,Bengaluru Urban,TS29,\nTD2,Tumakuru,TS29,\nTD3,Nowhere District,,Atlantis\n',
  'cities.csv': 'lgd_code,name,type,district_lgd_code,latitude,longitude\nTC1,Bengaluru,metro,TD1,12.9716,77.5946\nTC2,Tumakuru,city,TD2,13.3379,77.1173\nTC3,Swapped Town,town,TD2,77.1,13.3\nTC4,Odd Type,megacity,TD2,,\n',
  'localities.csv': 'name,city_lgd_code,latitude,longitude\nSira Gate,TC2,,\nSira Gate,TC2,,\nKoramangala,TC1,,\nGhost Locality,TC404,,\n',
  'pincodes.csv': 'pincode,district_lgd_code\n572101,TD2\n12345,TD2\n560038,TD1\n',
};
describe('geography importer', () => {
  it('dry run reports exact numbers and writes nothing', async () => {
    const dir = writeCsvs(FILES);
    const before = (await query('SELECT (SELECT count(*) FROM districts)::int d, (SELECT count(*) FROM cities)::int c, (SELECT count(*) FROM pincodes)::int p')).rows[0];
    const rep = await runImport(opts(dir));
    expect(rep.mode).toBe('dry_run');
    expect(rep.entities.states).toMatchObject({ rows: 3, updated: 2, rejected: 1 });      // Karnataka, Delhi (via alias); Atlantis rejected
    expect(rep.entities.districts).toMatchObject({ rows: 3, created: 1, updated: 1, rejected: 1 });
    expect(rep.entities.cities).toMatchObject({ rows: 4, created: 1, updated: 1, rejected: 2 });
    expect(rep.entities.localities).toMatchObject({ rows: 4, created: 1, unchanged: 1 + 1, rejected: 1 }); // dup in file + existing Koramangala? see below
    expect(rep.entities.pincodes).toMatchObject({ rows: 3, created: 2, rejected: 1 });
    expect(rep.errors.some((e) => e.reason.includes('swapped'))).toBe(true);
    expect(Object.keys(rep.checksums)).toHaveLength(5);
    const after = (await query('SELECT (SELECT count(*) FROM districts)::int d, (SELECT count(*) FROM cities)::int c, (SELECT count(*) FROM pincodes)::int p')).rows[0];
    expect(after).toEqual(before);
    expect((await query(`SELECT lgd_code FROM states WHERE code='KA'`)).rows[0].lgd_code).toBeNull();
  });
  it('apply is idempotent, matches existing rows, and imports UNPUBLISHED by default', async () => {
    const dir = writeCsvs(FILES);
    const first = await runImport(opts(dir, { apply: true }));
    expect(first.aborted).toBe(false);
    expect((await query(`SELECT lgd_code FROM states WHERE code='KA'`)).rows[0].lgd_code).toBe('TS29');
    expect((await query(`SELECT lgd_code FROM states WHERE code='DL'`)).rows[0].lgd_code).toBe('TS07');
    const bu = (await query(`SELECT lgd_code,is_published FROM districts WHERE name='Bengaluru Urban'`)).rows;
    expect(bu).toEqual([{ lgd_code: 'TD1', is_published: true }]);                          // matched the dev sample row, did not duplicate it
    const tk = (await query(`SELECT is_published, source FROM districts WHERE lgd_code='TD2'`)).rows[0];
    expect(tk).toEqual({ is_published: false, source: 'test-import' });
    const bl = (await query(`SELECT latitude FROM cities WHERE lgd_code='TC1'`)).rows[0];
    expect(bl.latitude).toBeCloseTo(12.9716, 3);
    // new places are not visible to the public yet
    const ka = (await query(`SELECT id FROM states WHERE code='KA'`)).rows[0].id;
    expect((await call(app, 'GET', `/geography/states/${ka}/districts`)).body.districts.map((d: any) => d.name)).not.toContain('Tumakuru');

    const second = await runImport(opts(dir, { apply: true }));
    for (const e of ['districts', 'cities', 'localities', 'pincodes']) expect(second.entities[e].created).toBe(0);
    expect((await query(`SELECT count(*)::int n FROM districts WHERE name='Tumakuru'`)).rows[0].n).toBe(1);
    expect((await query(`SELECT count(*)::int n FROM pincodes WHERE code='572101'`)).rows[0].n).toBe(1);
    expect((await query(`SELECT count(*)::int n FROM import_runs WHERE source='test-import'`)).rows[0].n).toBeGreaterThanOrEqual(3);
  });
  it('--publish makes imported places visible', async () => {
    const dir = writeCsvs(FILES);
    await runImport(opts(dir, { apply: true, publish: true }));
    const ka = (await query(`SELECT id FROM states WHERE code='KA'`)).rows[0].id;
    const names = (await call(app, 'GET', `/geography/states/${ka}/districts`)).body.districts.map((d: any) => d.name);
    expect(names).toContain('Tumakuru');
  });
  it('aborts and writes nothing when too many rows are bad', async () => {
    const dir = writeCsvs({
      'states.csv': 'lgd_code,name\n',
      'districts.csv': 'lgd_code,name,state_name\nZ1,Good Place,Karnataka\nZ2,Bad,Nowhereland\nZ3,Bad2,Nowhereland\n',
    });
    const rep = await runImport(opts(dir, { apply: true, maxRejectPercent: 5 }));
    expect(rep.aborted).toBe(true);
    expect((await query(`SELECT count(*)::int n FROM districts WHERE name='Good Place'`)).rows[0].n).toBe(0);
  });
  it('fails clearly when there are no CSV files, and rejects conflicting codes', async () => {
    await expect(runImport(opts(writeCsvs({})))).rejects.toThrow(/No CSV files/);
    const rep = await runImport(opts(writeCsvs({ 'districts.csv': 'lgd_code,name,state_name\nOTHER-CODE,Bengaluru Urban,Karnataka\n' }), { apply: true }));
    expect(rep.entities.districts.rejected).toBe(1);
    expect(rep.errors[0].reason).toContain('already has lgd_code');
  });
});
