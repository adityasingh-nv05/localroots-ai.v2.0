import type { PoolClient } from 'pg';
import { pool } from '../db.js';

export interface SubRow { status: string; trial_ends_at: Date | null; current_period_end: Date | null }

/** Single source of truth for "may this business use paid features (AI, etc.)?" */
export function hasAccess(s: SubRow | undefined | null, now = new Date()): boolean {
  if (!s) return false;
  if (s.status === 'active') return true;
  if (s.status === 'trialing') return !!s.trial_ends_at && new Date(s.trial_ends_at) > now;
  if (s.status === 'cancelled') return !!s.current_period_end && new Date(s.current_period_end) > now;   // paid period still running
  return false;
}

/** Apply a Razorpay webhook event to our tables. Runs inside the caller's transaction. */
export async function applyRazorpayEvent(c: PoolClient, event: any) {
  const type: string = event.event;
  const sub = event.payload?.subscription?.entity;
  const pay = event.payload?.payment?.entity;
  const subId: string | undefined = sub?.id ?? pay?.subscription_id;
  if (!subId) return;
  const row = (await c.query('SELECT * FROM subscriptions WHERE provider_subscription_id=$1 FOR UPDATE', [subId])).rows[0];
  if (!row) return;                                         // unknown subscription: acknowledged but ignored
  const periodEnd = sub?.current_end ? new Date(sub.current_end * 1000) : null;

  switch (type) {
    case 'subscription.authenticated':
      await c.query(`UPDATE subscriptions SET plan=COALESCE(pending_plan, plan) WHERE id=$1 AND status IN ('trialing')`, [row.id]);
      break;
    case 'subscription.activated':
    case 'subscription.charged':
      await c.query(`UPDATE subscriptions SET status='active', plan=COALESCE(pending_plan, plan),
                       current_period_end=COALESCE($2, current_period_end), cancel_at_period_end=false WHERE id=$1`, [row.id, periodEnd]);
      if (pay?.id) {
        await c.query(`INSERT INTO payments(business_id,provider_payment_id,amount_paise,currency,status) VALUES ($1,$2,$3,$4,$5)
                       ON CONFLICT (provider_payment_id) DO UPDATE SET status=EXCLUDED.status`,
          [row.business_id, pay.id, pay.amount ?? 0, pay.currency ?? 'INR', pay.status ?? 'captured']);
      }
      break;
    case 'subscription.pending':
    case 'subscription.halted':
      await c.query(`UPDATE subscriptions SET status='past_due' WHERE id=$1`, [row.id]);
      break;
    case 'subscription.cancelled':
      await c.query(`UPDATE subscriptions SET status='cancelled', cancel_at_period_end=true,
                       current_period_end=COALESCE($2, current_period_end) WHERE id=$1`, [row.id, periodEnd]);
      break;
    case 'subscription.completed':
      await c.query(`UPDATE subscriptions SET status='expired' WHERE id=$1`, [row.id]);
      break;
    default: break;                                          // other events are stored but need no action
  }
}

/** Moves lapsed subscriptions to 'expired'. Safe to run repeatedly (cron / hourly timer). */
export async function expireSubscriptions(): Promise<number> {
  const r = await pool.query(`
    UPDATE subscriptions SET status='expired'
     WHERE (status='trialing' AND trial_ends_at < now() - (CASE WHEN provider_subscription_id IS NOT NULL THEN interval '2 days' ELSE interval '0' END))
        OR (status='cancelled' AND (current_period_end IS NULL OR current_period_end < now()))
        OR (status='active' AND cancel_at_period_end AND current_period_end < now())
    RETURNING id`);
  return r.rowCount ?? 0;
}
