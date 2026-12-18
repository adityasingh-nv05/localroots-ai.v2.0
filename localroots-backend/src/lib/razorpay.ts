import crypto from 'node:crypto';
import { config } from '../config.js';
import { AppError } from './http.js';

type FetchFn = typeof fetch;
let doFetch: FetchFn = (...a) => fetch(...a);
/** Test hook so no real network calls are made. */
export const setRazorpayFetch = (f: FetchFn) => { doFetch = f; };

async function rzp(method: 'GET' | 'POST', path: string, body?: object): Promise<any> {
  const auth = Buffer.from(`${config.RAZORPAY_KEY_ID}:${config.RAZORPAY_KEY_SECRET}`).toString('base64');
  let res: Response;
  try {
    res = await doFetch(`https://api.razorpay.com/v1${path}`, {
      method, headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000),
    });
  } catch { throw new AppError(502, 'payment_provider_unreachable', 'Could not reach the payment provider. Please try again.'); }
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('[razorpay] error', res.status, JSON.stringify(json?.error ?? json));
    throw new AppError(502, 'payment_provider_error', 'The payment provider rejected the request.');
  }
  return json;
}

export const razorpay = {
  createSubscription: (p: { planId: string; startAt?: number; businessId: string }) =>
    rzp('POST', '/subscriptions', {
      plan_id: p.planId, total_count: 120, quantity: 1, customer_notify: 1,
      ...(p.startAt ? { start_at: p.startAt } : {}), notes: { business_id: p.businessId },
    }),
  cancelSubscription: (id: string, atCycleEnd: boolean) => rzp('POST', `/subscriptions/${id}/cancel`, { cancel_at_cycle_end: atCycleEnd ? 1 : 0 }),
};

const safeEq = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
/** Checkout success signature: HMAC_SHA256(payment_id|subscription_id, key_secret) */
export function verifyCheckoutSignature(paymentId: string, subscriptionId: string, signature: string) {
  const expected = crypto.createHmac('sha256', config.RAZORPAY_KEY_SECRET!).update(`${paymentId}|${subscriptionId}`).digest('hex');
  return safeEq(expected, signature);
}
/** Webhook signature: HMAC_SHA256(raw request body, webhook secret) */
export function verifyWebhookSignature(rawBody: Buffer, signature: string) {
  const expected = crypto.createHmac('sha256', config.RAZORPAY_WEBHOOK_SECRET!).update(rawBody).digest('hex');
  return safeEq(expected, signature);
}
