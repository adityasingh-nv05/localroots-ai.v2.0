import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, Circle, ExternalLink, Sparkles } from 'lucide-react';
import { loadMyBusiness, requireUser } from '@/lib/guards';
import { serverApi } from '@/lib/server-api';
import type { VerificationRequestRow } from '@/lib/types';
import { dateShort, readiness } from '@/lib/format';
import { Alert } from '@/components/ui';
import { Stars } from '@/components/Stars';
import { VerificationRequestForm } from '@/components/VerificationRequestForm';

export default async function Overview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(['vendor'], `/dashboard/${id}`);
  const data = await loadMyBusiness(id);
  if (!data) notFound();
  const b = data.business, owner = data.myRole === 'owner';
  const imageCount = data.media.filter((m) => m.kind === 'image').length;
  const steps = readiness(b, imageCount);
  const ready = steps.every((s) => s.done);
  const reqs = owner || data.myRole === 'manager'
    ? (await serverApi<{ requests: VerificationRequestRow[] }>(`/vendor/businesses/${id}/verification-requests`, { auth: true })).requests : [];
  const sub = data.subscription;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        {!b.is_active && <Alert kind="info">Your listing is a <strong>private draft</strong>. It becomes public when our team verifies and publishes it.</Alert>}
        {b.is_active && b.verification_status !== 'verified' && <Alert kind="info">Your listing is live but not verified yet. Request verification to earn the Verified badge.</Alert>}
        {b.is_active && <Link href={`/business/${b.slug}`} className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">View public page <ExternalLink className="h-3.5 w-3.5" aria-hidden /></Link>}

        <section className="card p-5" aria-labelledby="ready">
          <h2 id="ready" className="text-lg">Get ready for verification</h2>
          <ul className="mt-3 space-y-2">
            {steps.map((s) => <li key={s.label} className="flex items-center gap-2 text-sm">{s.done ? <CheckCircle2 className="h-5 w-5 text-brand-600" aria-label="Done" /> : <Circle className="h-5 w-5 text-ink-300" aria-label="To do" />}<span className={s.done ? 'text-ink-500' : ''}>{s.label}</span></li>)}
          </ul>
          {!ready && data.myRole !== 'staff' && <p className="mt-3 text-sm text-ink-500">Complete these in <Link className="font-medium text-brand-700 hover:underline" href={`/dashboard/${id}/edit`}>Details</Link> and <Link className="font-medium text-brand-700 hover:underline" href={`/dashboard/${id}/media`}>Photos &amp; videos</Link>.</p>}
        </section>

        <section className="card p-5" aria-labelledby="verify">
          <h2 id="verify" className="text-lg">Verification</h2>
          {b.verification_status === 'verified' && <p className="mt-2 text-sm text-ink-700">Your business is verified{b.verified_at ? ` (since ${dateShort(b.verified_at)})` : ''}. The Verified badge shows on your public page.</p>}
          {b.verification_status === 'pending' && <p className="mt-2 text-sm text-ink-700">Your request is being reviewed by our team. You will get an email when there is a decision.</p>}
          {(b.verification_status === 'unverified' || b.verification_status === 'rejected') && (owner
            ? <div className="mt-3">
                {b.verification_status === 'rejected' && <div className="mb-3"><Alert kind="warning">Your last request was not approved{reqs[0]?.decision_note ? `: ${reqs[0].decision_note}` : '.'} Fix the points and submit again.</Alert></div>}
                {!ready ? <Alert kind="warning">Complete the checklist above before requesting verification.</Alert> : <VerificationRequestForm businessId={id} />}
              </div>
            : <p className="mt-2 text-sm text-ink-500">Only the business owner can request verification.</p>)}
          {reqs.length > 0 && (
            <div className="mt-4 border-t border-ink-100 pt-3"><h3 className="text-sm font-semibold">History</h3>
              <ul className="mt-2 space-y-1 text-sm text-ink-700">{reqs.map((r) => <li key={r.id}><span className="capitalize font-medium">{r.status}</span> · requested {dateShort(r.created_at)}{r.reviewed_at && ` · decided ${dateShort(r.reviewed_at)}`}{r.decision_note && <span className="text-ink-500"> — {r.decision_note}</span>}</li>)}</ul></div>)}
        </section>
      </div>

      <aside className="space-y-4">
        <div className="card p-5"><h2 className="text-base">At a glance</h2>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between"><dt className="text-ink-500">Photos</dt><dd>{imageCount}</dd></div>
            <div className="flex justify-between"><dt className="text-ink-500">Products &amp; services</dt><dd>{data.listings.length}</dd></div>
            <div className="flex items-center justify-between"><dt className="text-ink-500">Rating</dt><dd><Stars value={b.rating_avg} count={b.rating_count} /></dd></div>
          </dl></div>
        <div className="card p-5"><h2 className="text-base">Your plan</h2>
          {sub ? <p className="mt-2 text-sm text-ink-700"><span className="capitalize font-medium">{sub.plan.replace('_', ' ')}</span> · <span className="capitalize">{sub.status}</span>{sub.status === 'trialing' && sub.trial_ends_at && <> until {dateShort(sub.trial_ends_at)}</>}</p> : <p className="mt-2 text-sm text-ink-500">No plan found.</p>}
          {data.myRole !== 'staff' && <Link className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline" href={`/dashboard/${id}/billing`}>Plan &amp; billing →</Link>}</div>
        <div className="card p-5"><h2 className="flex items-center gap-2 text-base"><Sparkles className="h-4 w-4 text-saffron-500" aria-hidden /> AI assistant</h2>
          <p className="mt-2 text-sm text-ink-500">Coming soon: write your description, summarise your reviews and get trend ideas for your shop.</p></div>
      </aside>
    </div>
  );
}
