import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { query, withTx, audit } from '../db.js';
import { authenticate, requireRole, requireVerifiedEmail, requireBusinessRole } from '../lib/auth.js';
import { badRequest, conflict, notFound, parse } from '../lib/http.js';
import { UUID_RE, uniqueBusinessSlug } from '../lib/util.js';
import crypto from 'node:crypto';
import { config, routeLimit } from '../config.js';
import { storage } from '../lib/storage.js';
import { sniff, cleanImage } from '../lib/mediaFiles.js';
import { AppError } from '../lib/http.js';

const uuid = z.string().regex(UUID_RE, 'must be a UUID');
const phone = z.string().trim().regex(/^\+?[0-9]{8,15}$/, 'digits only, 8-15 long');
const url = z.string().trim().max(500).regex(/^https?:\/\//i, 'must start with http:// or https://');

// Editable business fields. .strict() => trust fields (is_active, verification_status, rating_*) are REJECTED if sent.
const editable = {
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(5000).nullable(),
  categoryId: uuid,
  phone: phone.nullable(),
  email: z.string().trim().toLowerCase().email().nullable(),
  websiteUrl: url.nullable(),
  socialLinks: z.record(z.string().max(40), url).refine((o) => Object.keys(o).length <= 10, 'at most 10 links'),
  addressLine: z.string().trim().max(300).nullable(),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/).nullable(),
  stateId: uuid, districtId: uuid, cityId: uuid, localityId: uuid.nullable(),
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),
  openingHours: z.record(z.string().max(20), z.string().max(60)),
};
const createSchema = z.object({
  name: editable.name, categoryId: editable.categoryId, stateId: editable.stateId, districtId: editable.districtId,
  cityId: editable.cityId, localityId: editable.localityId.optional(),
  description: editable.description.optional(), phone: editable.phone.optional(), email: editable.email.optional(),
  websiteUrl: editable.websiteUrl.optional(), socialLinks: editable.socialLinks.optional(),
  addressLine: editable.addressLine.optional(), pincode: editable.pincode.optional(),
  latitude: editable.latitude.optional(), longitude: editable.longitude.optional(), openingHours: editable.openingHours.optional(),
}).strict();
const updateSchema = z.object(editable).partial().strict().refine((o) => Object.keys(o).length > 0, 'nothing to update');

const COLUMN: Record<string, string> = {
  name: 'name', description: 'description', categoryId: 'category_id', phone: 'phone', email: 'email',
  websiteUrl: 'website_url', socialLinks: 'social_links', addressLine: 'address_line', pincode: 'pincode',
  stateId: 'state_id', districtId: 'district_id', cityId: 'city_id', localityId: 'locality_id',
  latitude: 'latitude', longitude: 'longitude', openingHours: 'opening_hours',
};
const JSON_COLS = new Set(['socialLinks', 'openingHours']);

const productSchema = z.object({
  kind: z.enum(['product', 'service']).default('product'),
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(3000).nullable().optional(),
  priceInr: z.number().min(0).max(100000000).nullable().optional(),
  imageUrl: url.nullable().optional(),
  isAvailable: z.boolean().optional(),
}).strict();
const mediaSchema = z.object({
  kind: z.enum(['image', 'video']), url, caption: z.string().trim().max(300).optional(), sortOrder: z.number().int().min(0).max(1000).optional(),
}).strict();

const mine = [authenticate, requireRole('vendor')];

export async function vendorRoutes(app: FastifyInstance) {
  // ---- create business (starts UNPUBLISHED + UNVERIFIED; an admin must publish/verify) ----
  app.post('/vendor/businesses', { preHandler: mine }, async (req, reply) => {
    requireVerifiedEmail(req);
    const b = parse(createSchema, req.body);
    if ((b.latitude == null) !== (b.longitude == null)) throw badRequest('latitude and longitude must be given together');
    const slug = await uniqueBusinessSlug(b.name);
    const biz = await withTx(async (c) => {
      const r = await c.query(
        `INSERT INTO businesses(slug,name,description,category_id,phone,email,website_url,social_links,address_line,pincode,
           state_id,district_id,city_id,locality_id,latitude,longitude,opening_hours,created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
         RETURNING id,slug,name,is_active,verification_status`,
        [slug, b.name, b.description ?? null, b.categoryId, b.phone ?? null, b.email ?? null, b.websiteUrl ?? null,
         JSON.stringify(b.socialLinks ?? {}), b.addressLine ?? null, b.pincode ?? null, b.stateId, b.districtId, b.cityId,
         b.localityId ?? null, b.latitude ?? null, b.longitude ?? null, JSON.stringify(b.openingHours ?? {}), req.user.id]);
      const biz = r.rows[0];
      await c.query(`INSERT INTO business_members(business_id,user_id,role) VALUES ($1,$2,'owner')`, [biz.id, req.user.id]);
      // one-month free trial
      await c.query(`INSERT INTO subscriptions(business_id,plan,status,trial_ends_at) VALUES ($1,'free_trial','trialing', now() + interval '30 days')`, [biz.id]);
      await audit(req.user.id, 'business.create', 'business', biz.id, {}, c as any);
      return biz;
    });
    return reply.status(201).send({ business: biz });
  });

  app.get('/vendor/businesses', { preHandler: mine }, async (req) => ({
    businesses: (await query(
      `SELECT b.id,b.slug,b.name,b.is_active,b.verification_status,b.rating_avg,b.rating_count,m.role AS my_role,
              s.plan, s.status AS subscription_status, s.trial_ends_at
         FROM business_members m JOIN businesses b ON b.id=m.business_id LEFT JOIN subscriptions s ON s.business_id=b.id
        WHERE m.user_id=$1 ORDER BY b.created_at DESC`, [req.user.id])).rows,
  }));

  app.get<{ Params: { id: string } }>('/vendor/businesses/:id', { preHandler: mine }, async (req) => {
    if (!UUID_RE.test(req.params.id)) throw notFound('Business not found');
    const my_role = await requireBusinessRole(req, req.params.id, ['owner', 'manager', 'staff']);
    const b = (await query('SELECT * FROM businesses WHERE id=$1', [req.params.id])).rows[0];
    const [media, products, sub] = await Promise.all([
      query('SELECT id,kind,url,caption,sort_order FROM business_media WHERE business_id=$1 ORDER BY sort_order,created_at', [b.id]),
      query('SELECT * FROM products WHERE business_id=$1 ORDER BY created_at', [b.id]),
      query('SELECT plan,status,trial_ends_at,current_period_end FROM subscriptions WHERE business_id=$1', [b.id]),
    ]);
    delete b.search_vector;
    return { business: b, myRole: my_role, media: media.rows, listings: products.rows, subscription: sub.rows[0] ?? null };
  });

  app.patch<{ Params: { id: string } }>('/vendor/businesses/:id', { preHandler: mine }, async (req) => {
    if (!UUID_RE.test(req.params.id)) throw notFound('Business not found');
    await requireBusinessRole(req, req.params.id, ['owner', 'manager']);
    const body = parse(updateSchema, req.body);
    // geography moves must be sent as a consistent set, otherwise stale child ids would remain
    const geoKeys = ['stateId', 'districtId', 'cityId', 'localityId'].filter((k) => k in body);
    if (geoKeys.length && !['stateId', 'districtId', 'cityId'].every((k) => k in body))
      throw badRequest('To change location send stateId, districtId and cityId together (localityId optional)');
    if (('latitude' in body) !== ('longitude' in body)) throw badRequest('latitude and longitude must be updated together');
    const sets: string[] = []; const vals: any[] = [req.params.id];
    for (const [k, v] of Object.entries(body)) {
      vals.push(JSON_COLS.has(k) ? JSON.stringify(v) : v);
      sets.push(`${COLUMN[k]} = $${vals.length}`);
    }
    if (geoKeys.length && !('localityId' in body)) sets.push('locality_id = NULL');
    const r = await query(`UPDATE businesses SET ${sets.join(', ')} WHERE id=$1 RETURNING id,slug,name`, vals);
    await audit(req.user.id, 'business.update', 'business', req.params.id, { fields: Object.keys(body) });
    return { business: r.rows[0] };
  });

  // ---- team ----
  app.get<{ Params: { id: string } }>('/vendor/businesses/:id/members', { preHandler: mine }, async (req) => {
    if (!UUID_RE.test(req.params.id)) throw notFound('Business not found');
    await requireBusinessRole(req, req.params.id, ['owner', 'manager']);
    return { members: (await query(`SELECT u.id,u.full_name,u.email,m.role FROM business_members m JOIN users u ON u.id=m.user_id WHERE m.business_id=$1 ORDER BY m.created_at`, [req.params.id])).rows };
  });
  app.post<{ Params: { id: string } }>('/vendor/businesses/:id/members', { preHandler: mine }, async (req, reply) => {
    if (!UUID_RE.test(req.params.id)) throw notFound('Business not found');
    await requireBusinessRole(req, req.params.id, ['owner']);
    const b = parse(z.object({ email: z.string().trim().toLowerCase().email(), role: z.enum(['manager', 'staff']) }).strict(), req.body);
    const u = (await query(`SELECT id,role FROM users WHERE email=$1 AND NOT is_disabled`, [b.email])).rows[0];
    if (!u) throw notFound('No account with that email. Ask them to register first.');
    if (u.role !== 'vendor') throw badRequest('That person must first switch their account to a vendor account');
    try {
      await query('INSERT INTO business_members(business_id,user_id,role) VALUES ($1,$2,$3)', [req.params.id, u.id, b.role]);
    } catch (e: any) { if (e.code === '23505') throw conflict('Already a member of this business'); throw e; }
    await audit(req.user.id, 'business.member_add', 'business', req.params.id, { userId: u.id, role: b.role });
    return reply.status(201).send({ ok: true });
  });
  app.delete<{ Params: { id: string; userId: string } }>('/vendor/businesses/:id/members/:userId', { preHandler: mine }, async (req, reply) => {
    if (!UUID_RE.test(req.params.id) || !UUID_RE.test(req.params.userId)) throw notFound();
    await requireBusinessRole(req, req.params.id, ['owner']);
    const r = await query(`DELETE FROM business_members WHERE business_id=$1 AND user_id=$2 AND role <> 'owner'`, [req.params.id, req.params.userId]);
    if (!r.rowCount) throw notFound('Member not found (the owner cannot be removed)');
    await audit(req.user.id, 'business.member_remove', 'business', req.params.id, { userId: req.params.userId });
    return reply.status(204).send();
  });

  // ---- products / services (owner, manager, staff) ----
  const crudRoles: Array<'owner' | 'manager' | 'staff'> = ['owner', 'manager', 'staff'];
  app.post<{ Params: { id: string } }>('/vendor/businesses/:id/listings', { preHandler: mine }, async (req, reply) => {
    if (!UUID_RE.test(req.params.id)) throw notFound('Business not found');
    await requireBusinessRole(req, req.params.id, crudRoles);
    const b = parse(productSchema, req.body);
    const r = await query(
      `INSERT INTO products(business_id,kind,name,description,price_inr,image_url,is_available)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [req.params.id, b.kind, b.name, b.description ?? null, b.priceInr ?? null, b.imageUrl ?? null, b.isAvailable ?? true]);
    return reply.status(201).send({ listing: r.rows[0] });
  });
  app.patch<{ Params: { id: string; listingId: string } }>('/vendor/businesses/:id/listings/:listingId', { preHandler: mine }, async (req) => {
    if (!UUID_RE.test(req.params.id) || !UUID_RE.test(req.params.listingId)) throw notFound();
    await requireBusinessRole(req, req.params.id, crudRoles);
    const b = parse(productSchema.partial(), req.body);
    const map: Record<string, string> = { kind: 'kind', name: 'name', description: 'description', priceInr: 'price_inr', imageUrl: 'image_url', isAvailable: 'is_available' };
    const entries = Object.entries(b);
    if (!entries.length) throw badRequest('nothing to update');
    const vals: any[] = [req.params.listingId, req.params.id];
    const sets = entries.map(([k, v]) => { vals.push(v); return `${map[k]} = $${vals.length}`; });
    const r = await query(`UPDATE products SET ${sets.join(', ')} WHERE id=$1 AND business_id=$2 RETURNING *`, vals);
    if (!r.rows[0]) throw notFound('Listing not found');
    return { listing: r.rows[0] };
  });
  app.delete<{ Params: { id: string; listingId: string } }>('/vendor/businesses/:id/listings/:listingId', { preHandler: mine }, async (req, reply) => {
    if (!UUID_RE.test(req.params.id) || !UUID_RE.test(req.params.listingId)) throw notFound();
    await requireBusinessRole(req, req.params.id, crudRoles);
    const r = await query('DELETE FROM products WHERE id=$1 AND business_id=$2', [req.params.listingId, req.params.id]);
    if (!r.rowCount) throw notFound('Listing not found');
    return reply.status(204).send();
  });

  // ---- media (URLs for now; file upload/storage comes with the frontend phase) ----
  app.post<{ Params: { id: string } }>('/vendor/businesses/:id/media', { preHandler: mine }, async (req, reply) => {
    if (!UUID_RE.test(req.params.id)) throw notFound('Business not found');
    await requireBusinessRole(req, req.params.id, ['owner', 'manager']);
    const b = parse(mediaSchema, req.body);
    const count = (await query('SELECT count(*)::int AS n FROM business_media WHERE business_id=$1', [req.params.id])).rows[0].n;
    if (count >= 30) throw badRequest('Media limit (30) reached');
    const r = await query(`INSERT INTO business_media(business_id,kind,url,caption,sort_order) VALUES ($1,$2,$3,$4,$5) RETURNING id,kind,url,caption,sort_order`,
      [req.params.id, b.kind, b.url, b.caption ?? null, b.sortOrder ?? count]);
    return reply.status(201).send({ media: r.rows[0] });
  });
  // Upload a photo (JPEG/PNG/WebP, re-encoded to WebP) or short video (MP4). Field order: caption first, then file.
  app.post<{ Params: { id: string } }>('/vendor/businesses/:id/media/upload',
    { preHandler: mine, config: { rateLimit: { max: routeLimit(30), timeWindow: '1 minute' } } }, async (req, reply) => {
    if (!UUID_RE.test(req.params.id)) throw notFound('Business not found');
    await requireBusinessRole(req, req.params.id, ['owner', 'manager']);
    if (!req.isMultipart()) throw badRequest('Send the file as multipart/form-data');
    const count = (await query('SELECT count(*)::int AS n FROM business_media WHERE business_id=$1', [req.params.id])).rows[0].n;
    if (count >= 30) throw badRequest('Media limit (30) reached');
    const part = await req.file();
    if (!part) throw badRequest('No file received (use the field name "file")');
    const raw = await part.toBuffer();
    if (part.file.truncated) throw new AppError(413, 'file_too_large', 'File is too large');
    const kindInfo = sniff(raw);
    if (!kindInfo) throw new AppError(415, 'unsupported_type', 'Only JPEG, PNG, WebP images and MP4 videos are allowed');
    const limitMb = kindInfo.kind === 'image' ? config.MAX_IMAGE_MB : config.MAX_VIDEO_MB;
    if (raw.length > limitMb * 1024 * 1024) throw new AppError(413, 'file_too_large', `${kindInfo.kind === 'image' ? 'Images' : 'Videos'} must be under ${limitMb} MB`);
    let data = raw, ext = kindInfo.ext;
    if (kindInfo.kind === 'image') {
      try { data = await cleanImage(raw); ext = 'webp'; }
      catch { throw new AppError(422, 'bad_image', 'That image could not be processed. Try a different file.'); }
    }
    const caption = z.string().trim().max(300).optional().parse((part.fields as any).caption?.value || undefined);
    const key = `${req.params.id}/${crypto.randomUUID()}.${ext}`;
    await storage.put(key, data);
    try {
      const r = await query(`INSERT INTO business_media(business_id,kind,url,caption,sort_order,storage_key,bytes) VALUES ($1,$2,$3,$4,$5,$6,$7)
                             RETURNING id,kind,url,caption,sort_order`, [req.params.id, kindInfo.kind, storage.urlFor(key), caption ?? null, count, key, data.length]);
      return reply.status(201).send({ media: r.rows[0] });
    } catch (e) { await storage.remove(key); throw e; }
  });
  app.delete<{ Params: { id: string; mediaId: string } }>('/vendor/businesses/:id/media/:mediaId', { preHandler: mine }, async (req, reply) => {
    if (!UUID_RE.test(req.params.id) || !UUID_RE.test(req.params.mediaId)) throw notFound();
    await requireBusinessRole(req, req.params.id, ['owner', 'manager']);
    const r = await query('DELETE FROM business_media WHERE id=$1 AND business_id=$2 RETURNING storage_key', [req.params.mediaId, req.params.id]);
    if (!r.rowCount) throw notFound('Media not found');
    if (r.rows[0].storage_key) await storage.remove(r.rows[0].storage_key);
    return reply.status(204).send();
  });

  // ---- verification request (owner only). Vendors can NEVER set their own verified status. ----
  app.post<{ Params: { id: string } }>('/vendor/businesses/:id/verification-requests', { preHandler: mine }, async (req, reply) => {
    if (!UUID_RE.test(req.params.id)) throw notFound('Business not found');
    await requireBusinessRole(req, req.params.id, ['owner']);
    const evidence = parse(z.object({
      registrationNumber: z.string().trim().max(60).optional(),   // e.g. GSTIN / Udyam / shop-act licence no.
      registrationType: z.enum(['gstin', 'udyam', 'shop_act', 'fssai', 'other']).optional(),
      notes: z.string().trim().max(1000).optional(),
      documentUrls: z.array(url).max(5).optional(),
    }).strict(), req.body ?? {});
    const out = await withTx(async (c) => {
      const b = (await c.query('SELECT * FROM businesses WHERE id=$1 FOR UPDATE', [req.params.id])).rows[0];
      if (b.verification_status === 'verified') throw conflict('This business is already verified');
      if (b.verification_status === 'pending') throw conflict('A verification request is already pending');
      const imgs = (await c.query(`SELECT count(*)::int AS n FROM business_media WHERE business_id=$1 AND kind='image'`, [b.id])).rows[0].n;
      const missing: string[] = [];
      if (!b.description || b.description.length < 30) missing.push('description (at least 30 characters)');
      if (!b.phone && !b.website_url) missing.push('phone number or website');
      if (!b.address_line) missing.push('street address');
      if (!b.pincode) missing.push('PIN code');
      if (b.latitude == null) missing.push('map location (latitude/longitude)');
      if (imgs < 1) missing.push('at least one photo');
      if (!evidence.registrationNumber && !(evidence.documentUrls?.length)) missing.push('a registration number or a document link as evidence');
      if (missing.length) throw new (await import('../lib/http.js')).AppError(422, 'not_ready', `Complete your listing first. Missing: ${missing.join('; ')}`);
      const r = await c.query(`INSERT INTO verification_requests(business_id,submitted_by,evidence) VALUES ($1,$2,$3) RETURNING id,status,created_at`,
        [b.id, req.user.id, JSON.stringify(evidence)]);
      await c.query(`UPDATE businesses SET verification_status='pending' WHERE id=$1`, [b.id]);
      await audit(req.user.id, 'verification.submit', 'business', b.id, {}, c as any);
      return r.rows[0];
    });
    return reply.status(201).send({ request: out });
  });
  app.get<{ Params: { id: string } }>('/vendor/businesses/:id/verification-requests', { preHandler: mine }, async (req) => {
    if (!UUID_RE.test(req.params.id)) throw notFound('Business not found');
    await requireBusinessRole(req, req.params.id, ['owner', 'manager']);
    return { requests: (await query(`SELECT id,status,decision_note,created_at,reviewed_at FROM verification_requests WHERE business_id=$1 ORDER BY created_at DESC`, [req.params.id])).rows };
  });
}
