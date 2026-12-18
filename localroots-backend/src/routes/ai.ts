import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { query } from '../db.js';
import { authenticate, businessAccess } from '../lib/auth.js';
import { AppError, forbidden, notFound, parse } from '../lib/http.js';
import { UUID_RE } from '../lib/util.js';
import { hasAccess } from '../lib/billing.js';
import { routeLimit } from '../config.js';

const VENDOR_TYPES = ['listing_description', 'category_suggestion', 'image_tagging', 'review_summary', 'trend_suggestion', 'vendor_assistant'] as const;
const createSchema = z.object({
  type: z.enum([...VENDOR_TYPES, 'search_rerank']),
  businessId: z.string().regex(UUID_RE).optional(),
  input: z.record(z.string(), z.unknown()).default({}).refine((o) => JSON.stringify(o).length <= 20000, 'input too large'),
}).strict();

export async function aiRoutes(app: FastifyInstance) {
  // Enqueue an AI task. Workers (built in the AI phase) process the queue.
  app.post('/ai/tasks', { preHandler: authenticate, config: { rateLimit: { max: routeLimit(30), timeWindow: '1 minute' } } }, async (req, reply) => {
    const b = parse(createSchema, req.body);
    if (b.type === 'search_rerank' && req.user.role !== 'admin') throw forbidden();
    if (b.type !== 'search_rerank') {
      if (!b.businessId) throw new AppError(400, 'bad_request', 'businessId is required for this task type');
      const access = await businessAccess(req.user.id, req.user.role, b.businessId);
      if (!access) throw notFound('Business not found');
      if (access === 'staff') throw forbidden('Staff cannot request AI tasks');
      // AI features belong to active trial / paid plans
      const sub = (await query('SELECT status,trial_ends_at,current_period_end FROM subscriptions WHERE business_id=$1', [b.businessId])).rows[0];
      if (!hasAccess(sub) && access !== 'admin') throw new AppError(402, 'subscription_required', 'Your plan has ended. Choose a plan to keep using AI features.');
    }
    const open = (await query(`SELECT count(*)::int AS n FROM ai_tasks WHERE requested_by=$1 AND status IN ('queued','running')`, [req.user.id])).rows[0].n;
    if (open >= 10) throw new AppError(429, 'too_many_tasks', 'You have too many AI tasks in progress. Wait for some to finish.');
    const r = await query(`INSERT INTO ai_tasks(business_id,requested_by,type,input) VALUES ($1,$2,$3,$4) RETURNING id,type,status,created_at`,
      [b.businessId ?? null, req.user.id, b.type, JSON.stringify(b.input)]);
    return reply.status(202).send({ task: r.rows[0] });
  });

  app.get<{ Params: { id: string } }>('/ai/tasks/:id', { preHandler: authenticate }, async (req) => {
    if (!UUID_RE.test(req.params.id)) throw notFound();
    const t = (await query('SELECT id,business_id,requested_by,type,status,output,error,created_at,started_at,finished_at FROM ai_tasks WHERE id=$1', [req.params.id])).rows[0];
    if (!t || (t.requested_by !== req.user.id && req.user.role !== 'admin')) throw notFound('Task not found');
    return { task: t };
  });

  app.get('/ai/tasks', { preHandler: authenticate }, async (req) => {
    const q = parse(z.object({ businessId: z.string().regex(UUID_RE).optional() }), req.query);
    const vals: any[] = [req.user.id]; let extra = '';
    if (q.businessId) { vals.push(q.businessId); extra = 'AND business_id=$2'; }
    return { tasks: (await query(`SELECT id,business_id,type,status,created_at,finished_at FROM ai_tasks WHERE requested_by=$1 ${extra} ORDER BY created_at DESC LIMIT 50`, vals)).rows };
  });
}
