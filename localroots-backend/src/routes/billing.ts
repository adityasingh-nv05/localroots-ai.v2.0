import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { config, billingConfigured, routeLimit } from '../config.js';
import { query, withTx, audit } from '../db.js';
import { authenticate, requireRole, requireBusinessRole } from '../lib/auth.js';
import { AppError, badRequest, conflict, notFound, parse } from '../lib/http.js';
import { UUID_RE } from '../lib/util.js';
import { razorpay, verifyCheckoutSignature, verifyWebhookSignature } from '../lib/razorpay.js';
import { applyRazorpayEvent } from '../lib/billing.js';
import { sha256 } from '../lib/util.js';

const planIds = () => ({ basic: config.RAZORPAY_PLAN_BASIC, growth: config.RAZORPAY_PLAN_GROWTH });
const needBilling = () => { if (!billingConfigured()) throw new AppError(503, 'billing_not_configured', 'Payments are not set up yet.'); };
const mine = [authenticate, requireRole('vendor')];

export async function billingRoutes(app: FastifyInstance) {
  app.get('/billing/plans', async () => ({
    billingEnabled: billingConfigured(),
    plans: Object.entries(planIds()).map(([plan, id]) => ({ plan, available: Boolean(id) })),
    keyId: billingConfigured() ? config.RAZORPAY_KEY_ID : null,
  }));

  app.get<{ Params: { id: string } }>('/billing/businesses/:id', { preHandler: mine }, async (req) => {
    if (!UUID_RE.test(req.params.id)) throw notFound('Business not found');
    await requireBusinessRole(req, req.params.id, ['owner', 'manager']);
    const sub = (await query(`SELECT plan,status,trial_ends_at,current_period_end,cancel_at_period_end,pending_plan FROM subscriptions WHERE business_id=$1`, [req.params.id])).rows[0] ?? null;
    const payments = (await query(`SELECT provider_payment_id AS id,amount_paise,currency,status,created_at FROM payments WHERE business_id=$1 ORDER BY created_at DESC LIMIT 24`, [req.params.id])).rows;
    return { subscription: sub, payments };
  });

  // Step 1: create the provider subscription. During a free trial the card is authorised now and first charged when the trial ends.
  app.post<{ Params: { id: string } }>('/billing/businesses/:id/subscribe', { preHandler: mine, config: { rateLimit: { max: routeLimit(10), timeWindow: '1 minute' } } }, async (req) => {
    needBilling();
    if (!UUID_RE.test(req.params.id)) throw notFound('Business not found');
    await requireBusinessRole(req, req.params.id, ['owner']);
    const { plan } = parse(z.object({ plan: z.enum(['basic', 'growth']) }).strict(), req.body);
    const planId = planIds()[plan];
    if (!planId) throw new AppError(503, 'plan_not_configured', 'That plan is not available yet.');
    const sub = (await query('SELECT * FROM subscriptions WHERE business_id=$1', [req.params.id])).rows[0];
    if (!sub) throw notFound('No subscription record for this business');
    if (sub.status === 'active') throw conflict('This business already has an active subscription');
    const trialLeft = sub.status === 'trialing' && sub.trial_ends_at && new Date(sub.trial_ends_at).getTime() > Date.now() + 10 * 60_000;
    const created = await razorpay.createSubscription({ planId, businessId: req.params.id, startAt: trialLeft ? Math.floor(new Date(sub.trial_ends_at).getTime() / 1000) : undefined });
    await query(`UPDATE subscriptions SET provider='razorpay', provider_subscription_id=$2, pending_plan=$3 WHERE business_id=$1`, [req.params.id, created.id, plan]);
    await audit(req.user.id, 'billing.subscribe_start', 'business', req.params.id, { plan });
    return { subscriptionId: created.id, keyId: config.RAZORPAY_KEY_ID, plan, startsAfterTrial: Boolean(trialLeft) };
  });

  // Step 2: the website sends the three values Razorpay Checkout returns; we verify the signature.
  app.post<{ Params: { id: string } }>('/billing/businesses/:id/verify-payment', { preHandler: mine }, async (req) => {
    needBilling();
    if (!UUID_RE.test(req.params.id)) throw notFound('Business not found');
    await requireBusinessRole(req, req.params.id, ['owner']);
    const b = parse(z.object({ paymentId: z.string().max(100), subscriptionId: z.string().max(100), signature: z.string().max(200) }).strict(), req.body);
    const sub = (await query('SELECT provider_subscription_id FROM subscriptions WHERE business_id=$1', [req.params.id])).rows[0];
    if (!sub || sub.provider_subscription_id !== b.subscriptionId) throw badRequest('That payment does not belong to this business', 'subscription_mismatch');
    if (!verifyCheckoutSignature(b.paymentId, b.subscriptionId, b.signature)) throw badRequest('Payment signature check failed', 'bad_signature');
    // authorised: apply the chosen plan right away (idempotent); the webhook later confirms charges
    await withTx((c) => applyRazorpayEvent(c, { event: 'subscription.authenticated', payload: { subscription: { entity: { id: b.subscriptionId } } } }));
    await audit(req.user.id, 'billing.payment_verified', 'business', req.params.id);
    return { verified: true };
  });

  app.post<{ Params: { id: string } }>('/billing/businesses/:id/cancel', { preHandler: mine }, async (req) => {
    needBilling();
    if (!UUID_RE.test(req.params.id)) throw notFound('Business not found');
    await requireBusinessRole(req, req.params.id, ['owner']);
    const sub = (await query('SELECT * FROM subscriptions WHERE business_id=$1', [req.params.id])).rows[0];
    if (!sub?.provider_subscription_id) throw badRequest('There is no paid subscription to cancel');
    await razorpay.cancelSubscription(sub.provider_subscription_id, true);
    await query('UPDATE subscriptions SET cancel_at_period_end=true WHERE id=$1', [sub.id]);
    await audit(req.user.id, 'billing.cancel', 'business', req.params.id);
    return { ok: true, accessUntil: sub.current_period_end ?? sub.trial_ends_at };
  });

  // ---- Razorpay webhook (no login; authenticated by signature over the RAW body) ----
  await app.register(async (scope) => {
    scope.removeContentTypeParser('application/json');
    scope.addContentTypeParser('application/json', { parseAs: 'buffer', bodyLimit: 512 * 1024 }, (_req, body, done) => done(null, body));
    scope.post('/billing/webhook', { config: { rateLimit: { max: routeLimit(120), timeWindow: '1 minute' } } }, async (req, reply) => {
      if (!billingConfigured()) return reply.status(503).send({ error: 'billing_not_configured' });
      const raw = req.body as Buffer;
      const sig = String(req.headers['x-razorpay-signature'] ?? '');
      if (!Buffer.isBuffer(raw) || !sig || !verifyWebhookSignature(raw, sig)) return reply.status(400).send({ error: 'bad_signature' });
      let event: any;
      try { event = JSON.parse(raw.toString('utf8')); } catch { return reply.status(400).send({ error: 'bad_json' }); }
      const eventId = String(req.headers['x-razorpay-event-id'] ?? sha256(raw.toString('utf8')));
      await withTx(async (c) => {
        const ins = await c.query(`INSERT INTO billing_events(event_id,event_type,payload) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`, [eventId, String(event.event ?? 'unknown'), JSON.stringify(event)]);
        if (ins.rowCount === 0) return;                    // already processed (Razorpay retries): do nothing
        await applyRazorpayEvent(c, event);
      });
      return { ok: true };
    });
  });
}
