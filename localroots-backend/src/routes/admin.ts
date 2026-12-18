import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { query, withTx, audit } from '../db.js';
import { authenticate, requireRole } from '../lib/auth.js';
import { AppError, badRequest, conflict, forbidden, notFound, parse } from '../lib/http.js';
import { UUID_RE } from '../lib/util.js';
import { mails, sendMail } from '../lib/mailer.js';

const admin = [authenticate, requireRole('admin')];

// Standards a business must meet before it can be marked "verified". ALL must be true.
export const VERIFICATION_STANDARDS = [
  'identityDocumentChecked',   // registration / licence number checked against the document
  'locationConfirmed',         // address and map pin match reality
  'contactConfirmed',          // phone/website actually belongs to the business
  'photosAuthentic',           // photos are the business's own, not stock/copied
  'noMisleadingClaims',        // description makes no false claims
] as const;

async function notifyDecision(r: { businessId: string; submittedBy: string }, approved: boolean, note = '') {
  const row = (await query(`SELECT u.email,u.full_name,b.name FROM users u, businesses b WHERE u.id=$1 AND b.id=$2`, [r.submittedBy, r.businessId])).rows[0];
  if (!row) return;
  await sendMail(approved ? mails.verificationApproved(row.email, row.full_name, row.name) : mails.verificationRejected(row.email, row.full_name, row.name, note));
}

export async function adminRoutes(app: FastifyInstance) {
  // ---- verification queue ----
  app.get('/admin/verification-requests', { preHandler: admin }, async (req) => {
    const { status } = parse(z.object({ status: z.enum(['pending', 'approved', 'rejected']).default('pending') }), req.query);
    return { requests: (await query(
      `SELECT v.id,v.status,v.evidence,v.created_at,v.decision_note,b.id AS business_id,b.name AS business_name,b.slug,
              u.full_name AS submitted_by_name
         FROM verification_requests v JOIN businesses b ON b.id=v.business_id JOIN users u ON u.id=v.submitted_by
        WHERE v.status=$1 ORDER BY v.created_at`, [status])).rows,
      standards: VERIFICATION_STANDARDS };
  });

  app.post<{ Params: { id: string } }>('/admin/verification-requests/:id/approve', { preHandler: admin }, async (req) => {
    if (!UUID_RE.test(req.params.id)) throw notFound();
    const b = parse(z.object({
      checklist: z.record(z.string(), z.boolean()), note: z.string().trim().max(1000).optional(),
    }).strict(), req.body);
    const failing = VERIFICATION_STANDARDS.filter((s) => b.checklist[s] !== true);
    if (failing.length) throw new AppError(422, 'standards_not_met', `Cannot verify: these standards are not confirmed: ${failing.join(', ')}`);
    await withTx(async (c) => {
      const v = (await c.query('SELECT * FROM verification_requests WHERE id=$1 FOR UPDATE', [req.params.id])).rows[0];
      if (!v) throw notFound();
      if (v.status !== 'pending') throw conflict('This request has already been decided');
      // conflict of interest: admins cannot approve a business they belong to / submitted
      const coi = await c.query(`SELECT 1 FROM business_members WHERE business_id=$1 AND user_id=$2`, [v.business_id, req.user.id]);
      if (coi.rowCount || v.submitted_by === req.user.id) throw forbidden('You cannot review a business you are part of');
      await c.query(`UPDATE verification_requests SET status='approved',checklist=$2,decision_note=$3,reviewed_by=$4,reviewed_at=now() WHERE id=$1`,
        [v.id, JSON.stringify(b.checklist), b.note ?? null, req.user.id]);
      await c.query(`UPDATE businesses SET verification_status='verified', verified_at=now(), is_active=true WHERE id=$1`, [v.business_id]);
      await audit(req.user.id, 'verification.approve', 'business', v.business_id, { requestId: v.id }, c as any);
      return { businessId: v.business_id as string, submittedBy: v.submitted_by as string };
    }).then((r) => notifyDecision(r, true));
    return { ok: true };
  });

  app.post<{ Params: { id: string } }>('/admin/verification-requests/:id/reject', { preHandler: admin }, async (req) => {
    if (!UUID_RE.test(req.params.id)) throw notFound();
    const b = parse(z.object({ note: z.string().trim().min(5).max(1000) }).strict(), req.body);
    await withTx(async (c) => {
      const v = (await c.query('SELECT * FROM verification_requests WHERE id=$1 FOR UPDATE', [req.params.id])).rows[0];
      if (!v) throw notFound();
      if (v.status !== 'pending') throw conflict('This request has already been decided');
      await c.query(`UPDATE verification_requests SET status='rejected',decision_note=$2,reviewed_by=$3,reviewed_at=now() WHERE id=$1`, [v.id, b.note, req.user.id]);
      await c.query(`UPDATE businesses SET verification_status='rejected' WHERE id=$1`, [v.business_id]);
      await audit(req.user.id, 'verification.reject', 'business', v.business_id, { requestId: v.id }, c as any);
      return { businessId: v.business_id as string, submittedBy: v.submitted_by as string };
    }).then((r) => notifyDecision(r, false, b.note));
    return { ok: true };
  });

  // ---- publish / unpublish / revoke ----
  app.post<{ Params: { id: string } }>('/admin/businesses/:id/publish', { preHandler: admin }, async (req) => {
    if (!UUID_RE.test(req.params.id)) throw notFound();
    const r = await query('UPDATE businesses SET is_active=true WHERE id=$1 RETURNING id', [req.params.id]);
    if (!r.rowCount) throw notFound('Business not found');
    await audit(req.user.id, 'business.publish', 'business', req.params.id);
    return { ok: true };
  });
  app.post<{ Params: { id: string } }>('/admin/businesses/:id/unpublish', { preHandler: admin }, async (req) => {
    if (!UUID_RE.test(req.params.id)) throw notFound();
    const b = parse(z.object({ note: z.string().trim().min(5).max(1000) }).strict(), req.body);
    // an unpublished business cannot stay "verified" (DB check), so verification is revoked too
    const r = await query(`UPDATE businesses SET is_active=false,
        verification_status = CASE WHEN verification_status='verified' THEN 'unverified' ELSE verification_status END,
        verified_at = CASE WHEN verification_status='verified' THEN NULL ELSE verified_at END
      WHERE id=$1 RETURNING id`, [req.params.id]);
    if (!r.rowCount) throw notFound('Business not found');
    await audit(req.user.id, 'business.unpublish', 'business', req.params.id, { note: b.note });
    return { ok: true };
  });
  app.post<{ Params: { id: string } }>('/admin/businesses/:id/revoke-verification', { preHandler: admin }, async (req) => {
    if (!UUID_RE.test(req.params.id)) throw notFound();
    const b = parse(z.object({ note: z.string().trim().min(5).max(1000) }).strict(), req.body);
    const r = await query(`UPDATE businesses SET verification_status='unverified', verified_at=NULL WHERE id=$1 AND verification_status='verified' RETURNING id`, [req.params.id]);
    if (!r.rowCount) throw notFound('Business not found or not verified');
    await audit(req.user.id, 'verification.revoke', 'business', req.params.id, { note: b.note });
    return { ok: true };
  });
  app.get('/admin/businesses', { preHandler: admin }, async (req) => {
    const q = parse(z.object({ status: z.enum(['all', 'unpublished', 'published']).default('all'), page: z.coerce.number().int().min(1).default(1) }), req.query);
    const where = q.status === 'published' ? 'WHERE is_active' : q.status === 'unpublished' ? 'WHERE NOT is_active' : '';
    return { businesses: (await query(`SELECT id,name,slug,is_active,verification_status,created_at FROM businesses ${where} ORDER BY created_at DESC LIMIT 50 OFFSET $1`, [(q.page - 1) * 50])).rows };
  });

  // ---- review moderation ----
  for (const [path, status] of [['hide', 'hidden'], ['unhide', 'published']] as const) {
    app.post<{ Params: { id: string } }>(`/admin/reviews/:id/${path}`, { preHandler: admin }, async (req) => {
      if (!UUID_RE.test(req.params.id)) throw notFound();
      const r = await query('UPDATE reviews SET status=$2 WHERE id=$1 RETURNING id', [req.params.id, status]);
      if (!r.rowCount) throw notFound('Review not found');
      await audit(req.user.id, `review.${path}`, 'review', req.params.id);
      return { ok: true };
    });
  }

  // ---- users ----
  app.get('/admin/users', { preHandler: admin }, async (req) => {
    const q = parse(z.object({ page: z.coerce.number().int().min(1).default(1), role: z.enum(['customer', 'vendor', 'admin']).optional() }), req.query);
    const vals: any[] = [(q.page - 1) * 50]; let where = '';
    if (q.role) { vals.push(q.role); where = 'WHERE role = $2'; }
    return { users: (await query(`SELECT id,email,full_name,role,email_verified,is_disabled,created_at FROM users ${where} ORDER BY created_at DESC LIMIT 50 OFFSET $1`, vals)).rows };
  });
  app.post<{ Params: { id: string } }>('/admin/users/:id/disable', { preHandler: admin }, async (req) => setDisabled(req, true));
  app.post<{ Params: { id: string } }>('/admin/users/:id/enable', { preHandler: admin }, async (req) => setDisabled(req, false));
  async function setDisabled(req: any, disabled: boolean) {
    if (!UUID_RE.test(req.params.id)) throw notFound();
    if (req.params.id === req.user.id) throw badRequest('You cannot disable your own account');
    const r = await query('UPDATE users SET is_disabled=$2 WHERE id=$1 RETURNING id', [req.params.id, disabled]);
    if (!r.rowCount) throw notFound('User not found');
    await audit(req.user.id, disabled ? 'user.disable' : 'user.enable', 'user', req.params.id);
    return { ok: true };
  }
  app.post<{ Params: { id: string } }>('/admin/users/:id/grant-admin', { preHandler: admin }, async (req) => {
    if (!UUID_RE.test(req.params.id)) throw notFound();
    const r = await query(`UPDATE users SET role='admin' WHERE id=$1 AND email_verified AND NOT is_disabled RETURNING id`, [req.params.id]);
    if (!r.rowCount) throw badRequest('User not found, disabled, or email not verified');
    await audit(req.user.id, 'user.grant_admin', 'user', req.params.id);
    return { ok: true };
  });
  app.post<{ Params: { id: string } }>('/admin/users/:id/revoke-admin', { preHandler: admin }, async (req) => {
    if (!UUID_RE.test(req.params.id)) throw notFound();
    if (req.params.id === req.user.id) throw badRequest('You cannot revoke your own admin access');
    const r = await query(`UPDATE users SET role='customer' WHERE id=$1 AND role='admin' RETURNING id`, [req.params.id]);
    if (!r.rowCount) throw notFound('That user is not an admin');
    await audit(req.user.id, 'user.revoke_admin', 'user', req.params.id);
    return { ok: true };
  });

  // ---- geography management (until the bulk LGD import pipeline is plugged in) ----
  const name = z.string().trim().min(1).max(120);
  app.post('/admin/geography/districts', { preHandler: admin }, async (req, reply) => {
    const b = parse(z.object({ stateId: z.string().regex(UUID_RE), name }).strict(), req.body);
    const r = await query(`INSERT INTO districts(state_id,name,source) VALUES ($1,$2,'admin') RETURNING id,name`, [b.stateId, b.name]);
    await audit(req.user.id, 'geo.district_create', 'district', r.rows[0].id);
    return reply.status(201).send({ district: r.rows[0] });
  });
  app.post('/admin/geography/cities', { preHandler: admin }, async (req, reply) => {
    const b = parse(z.object({ districtId: z.string().regex(UUID_RE), name, type: z.enum(['metro', 'city', 'town', 'village']).default('city'),
      latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional() }).strict(), req.body);
    const r = await query(`INSERT INTO cities(district_id,name,type,latitude,longitude,source) VALUES ($1,$2,$3,$4,$5,'admin') RETURNING id,name`,
      [b.districtId, b.name, b.type, b.latitude ?? null, b.longitude ?? null]);
    await audit(req.user.id, 'geo.city_create', 'city', r.rows[0].id);
    return reply.status(201).send({ city: r.rows[0] });
  });
  app.post('/admin/geography/localities', { preHandler: admin }, async (req, reply) => {
    const b = parse(z.object({ cityId: z.string().regex(UUID_RE), name }).strict(), req.body);
    const r = await query(`INSERT INTO localities(city_id,name,source) VALUES ($1,$2,'admin') RETURNING id,name`, [b.cityId, b.name]);
    await audit(req.user.id, 'geo.locality_create', 'locality', r.rows[0].id);
    return reply.status(201).send({ locality: r.rows[0] });
  });

  app.get('/admin/audit-log', { preHandler: admin }, async (req) => {
    const q = parse(z.object({ page: z.coerce.number().int().min(1).default(1) }), req.query);
    return { entries: (await query('SELECT id,actor_id,action,target_type,target_id,details,created_at FROM audit_log ORDER BY id DESC LIMIT 100 OFFSET $1', [(q.page - 1) * 100])).rows };
  });
}
