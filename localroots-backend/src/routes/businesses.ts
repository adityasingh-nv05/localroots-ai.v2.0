import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { query } from '../db.js';
import { authenticate, requireVerifiedEmail } from '../lib/auth.js';
import { badRequest, notFound, parse } from '../lib/http.js';
import { UUID_RE, escapeLike } from '../lib/util.js';

const uuid = z.string().regex(UUID_RE, 'must be a UUID');
const searchSchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().regex(/^[a-z0-9-]+$/).optional(),     // category slug
  categories: z.string().regex(/^[a-z0-9-]+(,[a-z0-9-]+)*$/).optional(), // comma-separated category slugs
  stateCode: z.string().regex(/^[A-Za-z]{2}$/).optional(),
  stateId: uuid.optional(), districtId: uuid.optional(), cityId: uuid.optional(), localityId: uuid.optional(),
  pincode: z.string().regex(/^[1-9][0-9]{5}$/).optional(),
  verifiedOnly: z.enum(['true', 'false']).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().min(0.1).max(500).optional(),
  sort: z.enum(['relevance', 'rating', 'distance', 'newest']).default('relevance'),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
}).strict();

const reviewBody = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  body: z.string().trim().max(3000).optional(),
}).strict();

const CARD_COLS = `b.id,b.slug,b.name,left(coalesce(b.description,''),200) AS short_description,
  c.slug AS category_slug, c.name AS category_name, b.address_line, b.pincode,
  s.name AS state, d.name AS district, ci.name AS city, l.name AS locality,
  b.latitude, b.longitude, b.verification_status, (b.verification_status='verified') AS is_verified,
  b.rating_avg, b.rating_count,
  (SELECT url FROM business_media m WHERE m.business_id=b.id AND m.kind='image' ORDER BY sort_order, created_at LIMIT 1) AS cover_image`;
const JOINS = `FROM businesses b
  JOIN categories c ON c.id=b.category_id JOIN states s ON s.id=b.state_id
  JOIN districts d ON d.id=b.district_id JOIN cities ci ON ci.id=b.city_id
  LEFT JOIN localities l ON l.id=b.locality_id`;

export async function businessRoutes(app: FastifyInstance) {
  // ---- discovery / search (public) ----
  app.get('/businesses', async (req) => {
    const f = parse(searchSchema, req.query);
    const where: string[] = ['b.is_active'];
    const p: any[] = [];
    const add = (v: any) => { p.push(v); return `$${p.length}`; };

    if (f.category) where.push(`c.slug = ${add(f.category)}`);
    if (f.categories) {
      const slugs = f.categories.split(',').filter(Boolean);
      if (slugs.length > 0) where.push(`c.slug = ANY(${add(slugs)}::text[])`);
    }
    if (f.stateCode) where.push(`upper(s.code) = ${add(f.stateCode.toUpperCase())}`);
    if (f.stateId) where.push(`b.state_id = ${add(f.stateId)}`);
    if (f.districtId) where.push(`b.district_id = ${add(f.districtId)}`);
    if (f.cityId) where.push(`b.city_id = ${add(f.cityId)}`);
    if (f.localityId) where.push(`b.locality_id = ${add(f.localityId)}`);
    if (f.pincode) where.push(`b.pincode = ${add(f.pincode)}`);
    if (f.verifiedOnly === 'true') where.push(`b.verification_status = 'verified'`);
    if (f.minRating !== undefined) where.push(`b.rating_avg >= ${add(f.minRating)} AND b.rating_count > 0`);

    let rank = '0';
    if (f.q) {
      const tsq = add(f.q), like = add(`%${escapeLike(f.q)}%`);
      where.push(`(b.search_vector @@ plainto_tsquery('simple', ${tsq}) OR b.name ILIKE ${like} OR b.address_line ILIKE ${like})`);
      rank = `(ts_rank(b.search_vector, plainto_tsquery('simple', ${tsq})) + CASE WHEN b.name ILIKE ${like} THEN 0.5 ELSE 0 END)`;
    }

    let distance = 'NULL::float';
    const hasPoint = f.lat !== undefined && f.lng !== undefined;
    if ((f.lat === undefined) !== (f.lng === undefined)) throw badRequest('lat and lng must be provided together');
    if (f.radiusKm !== undefined && !hasPoint) throw badRequest('radiusKm needs lat and lng');
    if (hasPoint) {
      const la = add(f.lat), ln = add(f.lng);
      distance = `(6371 * acos(least(1, greatest(-1,
        cos(radians(${la})) * cos(radians(b.latitude)) * cos(radians(b.longitude) - radians(${ln}))
        + sin(radians(${la})) * sin(radians(b.latitude))))))`;
      where.push('b.latitude IS NOT NULL');
      if (f.radiusKm !== undefined) {
        const r = add(f.radiusKm);
        // cheap bounding box first (uses coords index), then exact distance
        where.push(`b.latitude BETWEEN ${la} - (${r} / 111.0) AND ${la} + (${r} / 111.0)`);
        where.push(`${distance} <= ${r}`);
      }
    }
    if (f.sort === 'distance' && !hasPoint) throw badRequest('sort=distance needs lat and lng');

    const order = {
      relevance: `${rank} DESC, (b.verification_status='verified') DESC, b.rating_avg DESC, b.created_at DESC`,
      rating: `b.rating_avg DESC, b.rating_count DESC, b.created_at DESC`,
      distance: `distance_km ASC`,
      newest: `b.created_at DESC`,
    }[f.sort];

    const limit = add(f.pageSize), offset = add((f.page - 1) * f.pageSize);
    const sql = `SELECT ${CARD_COLS}, ${distance} AS distance_km, count(*) OVER() AS total
      ${JOINS} WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ${limit} OFFSET ${offset}`;
    const rows = (await query(sql, p)).rows;
    const total = rows[0]?.total ?? 0;
    return {
      page: f.page, pageSize: f.pageSize, total, totalPages: Math.ceil(total / f.pageSize),
      results: rows.map(({ total: _t, ...r }) => r),
    };
  });

  // ---- detail (public, only published) ----
  app.get<{ Params: { idOrSlug: string } }>('/businesses/:idOrSlug', async (req) => {
    const k = req.params.idOrSlug;
    const col = UUID_RE.test(k) ? 'b.id' : 'b.slug';
    const r = (await query(`SELECT ${CARD_COLS}, b.description, b.phone, b.email, b.website_url, b.social_links, b.opening_hours,
        b.verified_at, b.created_at ${JOINS} WHERE ${col} = $1 AND b.is_active`, [k])).rows[0];
    if (!r) throw notFound('Business not found');
    const [media, products] = await Promise.all([
      query('SELECT id,kind,url,caption FROM business_media WHERE business_id=$1 ORDER BY sort_order,created_at', [r.id]),
      query('SELECT id,kind,name,description,price_inr,image_url FROM products WHERE business_id=$1 AND is_available ORDER BY created_at', [r.id]),
    ]);
    return { business: { ...r, media: media.rows, listings: products.rows } };
  });

  // ---- reviews ----
  app.get<{ Params: { id: string } }>('/businesses/:id/reviews', async (req) => {
    const { id } = req.params;
    if (!UUID_RE.test(id)) throw notFound();
    const q = parse(z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(50).default(20) }), req.query);
    const biz = await query('SELECT 1 FROM businesses WHERE id=$1 AND is_active', [id]);
    if (!biz.rowCount) throw notFound('Business not found');
    const rows = (await query(
      `SELECT r.id, r.rating, r.title, r.body, r.created_at,
              split_part(u.full_name, ' ', 1) AS author_first_name, count(*) OVER() AS total
         FROM reviews r JOIN users u ON u.id = r.user_id
        WHERE r.business_id=$1 AND r.status='published'
        ORDER BY r.created_at DESC LIMIT $2 OFFSET $3`, [id, q.pageSize, (q.page - 1) * q.pageSize])).rows;
    return { page: q.page, total: rows[0]?.total ?? 0, reviews: rows.map(({ total: _t, ...r }) => r) };
  });

  app.post<{ Params: { id: string } }>('/businesses/:id/reviews', { preHandler: authenticate }, async (req, reply) => {
    requireVerifiedEmail(req);
    if (!UUID_RE.test(req.params.id)) throw notFound();
    const b = parse(reviewBody, req.body);
    const biz = await query('SELECT 1 FROM businesses WHERE id=$1 AND is_active', [req.params.id]);
    if (!biz.rowCount) throw notFound('Business not found');
    const r = await query(
      `INSERT INTO reviews(business_id,user_id,rating,title,body) VALUES ($1,$2,$3,$4,$5)
       RETURNING id,rating,title,body,created_at`, [req.params.id, req.user.id, b.rating, b.title ?? null, b.body ?? null]);
    return reply.status(201).send({ review: r.rows[0] });   // duplicate -> 409, own business -> 400 (DB rules)
  });

  app.put<{ Params: { id: string } }>('/businesses/:id/reviews/mine', { preHandler: authenticate }, async (req) => {
    if (!UUID_RE.test(req.params.id)) throw notFound();
    const b = parse(reviewBody, req.body);
    const r = await query(
      `UPDATE reviews SET rating=$3,title=$4,body=$5
        WHERE business_id=$1 AND user_id=$2 AND status='published' RETURNING id,rating,title,body,updated_at`,
      [req.params.id, req.user.id, b.rating, b.title ?? null, b.body ?? null]);
    if (!r.rows[0]) throw notFound('You have no review on this business');
    return { review: r.rows[0] };
  });

  app.delete<{ Params: { id: string } }>('/businesses/:id/reviews/mine', { preHandler: authenticate }, async (req, reply) => {
    if (!UUID_RE.test(req.params.id)) throw notFound();
    const r = await query('DELETE FROM reviews WHERE business_id=$1 AND user_id=$2', [req.params.id, req.user.id]);
    if (!r.rowCount) throw notFound('You have no review on this business');
    return reply.status(204).send();
  });
}
