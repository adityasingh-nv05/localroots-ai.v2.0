'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { post } from '@/lib/client-api';
import type { Subscription } from '@/lib/types';
import { dateShort, inr } from '@/lib/format';
import { Alert } from './ui';

declare global { interface Window { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: any) => void) => void } } }

interface Payment { id: string; amount_paise: number; currency: string; status: string; created_at: string }

function loadCheckout(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.async = true;
    s.onload = () => resolve(true); s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export function BillingPanel({ businessId, subscription, payments, billingEnabled, plans, isOwner, userName, userEmail }: {
  businessId: string; subscription: Subscription | null; payments: Payment[]; billingEnabled: boolean;
  plans: { plan: string; available: boolean }[]; isOwner: boolean; userName: string; userEmail: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  const choose = async (plan: string) => {
    setErr(''); setOk(''); setBusy(true);
    const r = await post<{ subscriptionId: string; keyId: string; startsAfterTrial: boolean }>(`/billing/businesses/${businessId}/subscribe`, { plan });
    if (!r.ok) { setBusy(false); return setErr(r.error.message); }
    if (!(await loadCheckout()) || !window.Razorpay) { setBusy(false); return setErr('Could not load the payment window. Check your internet connection and try again.'); }
    const rz = new window.Razorpay({
      key: r.data.keyId, subscription_id: r.data.subscriptionId, name: 'LocalRoots AI',
      description: r.data.startsAfterTrial ? 'Your first charge happens when your free trial ends' : 'Monthly plan',
      prefill: { name: userName, email: userEmail }, theme: { color: '#2a6e3d' },
      modal: { ondismiss: () => setBusy(false) },
      handler: async (resp: { razorpay_payment_id: string; razorpay_subscription_id: string; razorpay_signature: string }) => {
        const v = await post(`/billing/businesses/${businessId}/verify-payment`, { paymentId: resp.razorpay_payment_id, subscriptionId: resp.razorpay_subscription_id, signature: resp.razorpay_signature });
        setBusy(false);
        if (!v.ok) return setErr(v.error.message);
        setOk('Payment method confirmed. Thank you!'); router.refresh();
      },
    });
    rz.on('payment.failed', () => { setBusy(false); setErr('The payment did not go through. You have not been charged. Please try again.'); });
    rz.open();
  };
  const cancel = async () => {
    if (!confirm('Cancel your plan? You keep access until the end of the period you have paid for.')) return;
    setBusy(true); const r = await post(`/billing/businesses/${businessId}/cancel`); setBusy(false);
    r.ok ? (setOk('Your plan will end at the end of the current period.'), router.refresh()) : setErr(r.error.message);
  };

  const s = subscription;
  const hasPaid = s && (s.status === 'active' || s.status === 'past_due' || s.status === 'cancelled' || (s.pending_plan && s.status === 'trialing'));
  return (
    <div className="space-y-6">
      {err && <Alert>{err}</Alert>}{ok && <Alert kind="success">{ok}</Alert>}
      <section className="card p-5" aria-labelledby="cur"><h2 id="cur" className="text-base">Current plan</h2>
        {s ? (<div className="mt-2 space-y-1 text-sm text-ink-700">
          <p><span className="font-semibold capitalize">{s.plan.replace('_', ' ')}</span> · <span className="capitalize">{s.status.replace('_', ' ')}</span>{s.cancel_at_period_end && ' · ending at period end'}</p>
          {s.status === 'trialing' && s.trial_ends_at && <p>Free trial ends on {dateShort(s.trial_ends_at)}.{s.pending_plan && ` Your ${s.pending_plan} plan starts then.`}</p>}
          {s.current_period_end && <p>Paid until {dateShort(s.current_period_end)}.</p>}
          {s.status === 'past_due' && <Alert kind="warning">Your last payment failed. Update your payment method to keep paid features.</Alert>}
          {s.status === 'expired' && <Alert kind="warning">Your plan has ended. Choose a plan to switch paid features back on.</Alert>}
        </div>) : <p className="mt-2 text-sm text-ink-500">No plan found.</p>}
      </section>

      {!isOwner ? <Alert kind="info">Only the business owner can change the plan.</Alert>
        : !billingEnabled ? <Alert kind="info">Online payments are not switched on yet. Your free trial keeps working in the meantime.</Alert>
        : (<section className="card p-5" aria-labelledby="choose"><h2 id="choose" className="text-base">{hasPaid ? 'Change plan' : 'Choose a plan'}</h2>
            <p className="mt-1 text-xs text-ink-500">The price is shown in the secure Razorpay window before you pay. During your free trial nothing is charged until the trial ends.</p>
            <div className="mt-3 flex flex-wrap gap-3">{plans.map((p) => <button key={p.plan} disabled={busy || !p.available || s?.status === 'active'} onClick={() => choose(p.plan)} className="btn-primary capitalize">{p.available ? `Choose ${p.plan}` : `${p.plan} (not available)`}</button>)}</div>
            {s?.status === 'active' && !s.cancel_at_period_end && <button onClick={cancel} disabled={busy} className="btn-outline mt-4">Cancel plan</button>}
          </section>)}

      {payments.length > 0 && (
        <section className="card p-5" aria-labelledby="pay"><h2 id="pay" className="mb-2 text-base">Payments</h2>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-ink-500"><th className="py-1 pr-4 font-medium">Date</th><th className="py-1 pr-4 font-medium">Amount</th><th className="py-1 font-medium">Status</th></tr></thead>
            <tbody>{payments.map((p) => <tr key={p.id} className="border-t border-ink-100"><td className="py-2 pr-4">{dateShort(p.created_at)}</td><td className="py-2 pr-4">{inr(p.amount_paise / 100)}</td><td className="py-2 capitalize">{p.status}</td></tr>)}</tbody></table></div></section>)}
    </div>
  );
}
