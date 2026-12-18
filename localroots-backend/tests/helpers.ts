import { buildApp } from '../src/app.js';
import { query } from '../src/db.js';

export type App = Awaited<ReturnType<typeof buildApp>>;
let n = 0;
export const uniq = (p = 'u') => `${p}${Date.now()}${n++}`;

export async function call(app: App, method: string, url: string, opts: { token?: string; body?: any } = {}) {
  const res = await app.inject({
    method: method as any, url,
    headers: opts.token ? { authorization: `Bearer ${opts.token}` } : {},
    ...(opts.body !== undefined ? { payload: opts.body } : {}),
  });
  let json: any = null;
  try { json = res.json(); } catch { /* empty body */ }
  return { status: res.statusCode, body: json };
}

export const PASSWORD = 'Sup3rSecret99';
/** Registers a user and (optionally) verifies their email. Returns token + id. */
export async function makeUser(app: App, opts: { verify?: boolean; role?: 'customer' | 'vendor' | 'admin' } = {}) {
  const email = `${uniq()}@example.com`;
  const r = await call(app, 'POST', '/auth/register', { body: { email, password: PASSWORD, fullName: 'Test Person' } });
  if (r.status !== 201) throw new Error('register failed ' + JSON.stringify(r.body));
  const token = r.body.token as string;
  if (opts.verify !== false) await call(app, 'POST', '/auth/verify-email', { body: { token: r.body.devVerifyToken } });
  if (opts.role === 'vendor') await call(app, 'POST', '/auth/become-vendor', { token });
  if (opts.role === 'admin') await query(`UPDATE users SET role='admin', email_verified=true WHERE id=$1`, [r.body.user.id]);
  return { token, id: r.body.user.id as string, email };
}

export async function geo() {
  const s = (await query(`SELECT id FROM states WHERE code='KA'`)).rows[0].id;
  const d = (await query(`SELECT id FROM districts WHERE name='Bengaluru Urban'`)).rows[0].id;
  const c = (await query(`SELECT id FROM cities WHERE name='Bengaluru'`)).rows[0].id;
  const l = (await query(`SELECT id FROM localities WHERE name='Indiranagar'`)).rows[0].id;
  const mysuruCity = (await query(`SELECT id FROM cities WHERE name='Mysuru'`)).rows[0].id;
  const cat = (await query(`SELECT id FROM categories WHERE slug='food-restaurants'`)).rows[0].id;
  return { stateId: s, districtId: d, cityId: c, localityId: l, mysuruCity, categoryId: cat };
}

export async function makeBusiness(app: App, vendorToken: string, over: Record<string, any> = {}) {
  const g = await geo();
  const r = await call(app, 'POST', '/vendor/businesses', { token: vendorToken, body: {
    name: `Test Cafe ${uniq('')}`, categoryId: g.categoryId, stateId: g.stateId, districtId: g.districtId, cityId: g.cityId,
    localityId: g.localityId, description: 'A cosy neighbourhood cafe serving filter coffee and snacks.',
    phone: '+919876543210', addressLine: '12 Main Road', pincode: '560038', latitude: 12.9784, longitude: 77.6408, ...over } });
  if (r.status !== 201) throw new Error('makeBusiness failed ' + JSON.stringify(r.body));
  return r.body.business as { id: string; slug: string };
}
