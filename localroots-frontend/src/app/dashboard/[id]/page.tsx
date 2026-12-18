import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Check, ExternalLink } from 'lucide-react';
import { loadMyBusiness, requireUser } from '@/lib/guards';
import { serverApi } from '@/lib/server-api';
import type { VerificationRequestRow } from '@/lib/types';
import { dateShort, readiness } from '@/lib/format';
import { Alert } from '@/components/ui';
import { VerificationRequestForm } from '@/components/VerificationRequestForm';

export default async function Overview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(['vendor'], `/dashboard/${id}`);
  const data = await loadMyBusiness(id);
  if (!data) notFound();
  const b = data.business;
  const owner = data.myRole === 'owner';
  const imageCount = data.media.filter((m) => m.kind === 'image').length;
  const steps = readiness(b, imageCount);
  const ready = steps.every((s) => s.done);
  const reqs =
    owner || data.myRole === 'manager'
      ? (
          await serverApi<{ requests: VerificationRequestRow[] }>(
            `/vendor/businesses/${id}/verification-requests`,
            { auth: true },
          )
        ).requests
      : [];
  const sub = data.subscription;

  // Progress stepper stages matching Screen 5 mockup
  const detailsDone = steps.slice(0, 5).every((s) => s.done);
  const photosDone = imageCount >= 1;
  const requestDone = b.verification_status === 'pending' || b.verification_status === 'verified';
  const reviewDone = b.verification_status === 'verified';
  const liveDone = b.is_active;

  const progressSteps = [
    { label: 'Details', done: detailsDone, current: !detailsDone },
    { label: 'Photos', done: photosDone, current: detailsDone && !photosDone },
    { label: 'Request', done: requestDone, current: detailsDone && photosDone && !requestDone },
    { label: 'Review', done: reviewDone, current: b.verification_status === 'pending' },
    { label: 'Live', done: liveDone, current: reviewDone && !liveDone },
  ];

  return (
    <div className="max-w-5xl space-y-8">
      {/* Horizontal 5-step progress stepper */}
      <div className="pt-1">
        <ol className="flex items-start gap-0">
          {progressSteps.map((st, idx) => (
            <li key={st.label} className="relative flex flex-1 flex-col">
              <div className="flex items-center">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
                    st.done
                      ? 'border-teal-600 bg-teal-500 text-white'
                      : st.current
                        ? 'border-turmeric-400 bg-turmeric-50 ring-2 ring-turmeric-300'
                        : 'border-cream-400 bg-white'
                  }`}
                >
                  {st.done ? (
                    <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden />
                  ) : st.current ? (
                    <span className="h-2.5 w-2.5 rounded-full bg-turmeric-400" />
                  ) : null}
                </span>
                {idx < progressSteps.length - 1 && (
                  <span
                    className={`h-[2px] flex-1 ${st.done ? 'bg-teal-500' : 'bg-cream-300'}`}
                    aria-hidden
                  />
                )}
              </div>
              <span className={`mt-2 text-xs font-bold ${st.done || st.current ? 'text-indigo-950' : 'text-ink-500'}`}>
                {st.label}
              </span>
            </li>
          ))}
        </ol>
      </div>

      {/* 4 stat blocks with distinct left vertical accent bars (matches mockup!) */}
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
        <div className="border-l-[3.5px] border-indigo-900 pl-3.5">
          <p className="font-poster text-3xl leading-none text-indigo-950">
            {imageCount}
          </p>
          <p className="mt-1 text-xs text-ink-500">photos uploaded</p>
        </div>
        <div className="border-l-[3.5px] border-rani-500 pl-3.5">
          <p className="font-poster text-3xl leading-none text-indigo-950">
            {b.rating_count}
          </p>
          <p className="mt-1 text-xs text-ink-500">reviews</p>
        </div>
        <div className="border-l-[3.5px] border-turmeric-400 pl-3.5">
          <p className="font-poster text-3xl leading-none text-indigo-950">
            {b.rating_count > 0 ? b.rating_avg.toFixed(1) : '—'}
          </p>
          <p className="mt-1 text-xs text-ink-500">average rating</p>
        </div>
        <div className="border-l-[3.5px] border-teal-500 pl-3.5">
          <p className="font-poster text-3xl leading-none text-indigo-950">
            {data.listings.length}
          </p>
          <p className="mt-1 text-xs text-ink-500">products</p>
        </div>
      </div>

      {b.is_active && (
        <div>
          <Link href={`/business/${b.slug}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-600 hover:underline">
            View public page <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </Link>
        </div>
      )}

      {/* Main 2-column content: Checklist + Writing help / Plan */}
      <div className="grid items-start gap-8 lg:grid-cols-[1.35fr_0.9fr]">
        <div className="space-y-6">
          <section aria-labelledby="ready">
            <h2 id="ready" className="font-display text-2xl font-bold text-indigo-950 sm:text-3xl">
              Before you ask for the tick
            </h2>
            <ul className="mt-4 divide-y divide-cream-300 border-t border-cream-300">
              {steps.map((s) => (
                <li key={s.label} className="flex items-center gap-3.5 py-3.5 text-sm">
                  {s.done ? (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-500 text-white">
                      <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden />
                    </span>
                  ) : (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-cream-400 bg-white" />
                  )}
                  <span className={s.done ? 'font-medium text-indigo-950' : 'font-bold text-indigo-950'}>
                    {s.label}
                  </span>
                </li>
              ))}
            </ul>

            {!ready && data.myRole !== 'staff' && (
              <div className="mt-5 flex flex-wrap gap-3">
                {imageCount === 0 ? (
                  <Link href={`/dashboard/${id}/media`} className="btn-turmeric px-5 py-2.5">
                    Add a photo
                  </Link>
                ) : (
                  <Link href={`/dashboard/${id}/edit`} className="btn-turmeric px-5 py-2.5">
                    Complete details
                  </Link>
                )}
              </div>
            )}
          </section>

          {/* Verification submission / status */}
          <section className="rounded-xl border border-cream-300 bg-white p-5 shadow-card" aria-labelledby="verify">
            <h2 id="verify" className="font-display text-xl font-bold text-indigo-950">Verification</h2>
            {b.verification_status === 'verified' && (
              <p className="mt-2 text-sm text-ink-700">
                Your business is verified{b.verified_at ? ` (since ${dateShort(b.verified_at)})` : ''}. The teal tick shows on your public page.
              </p>
            )}
            {b.verification_status === 'pending' && (
              <p className="mt-2 text-sm text-ink-700">
                Your request is being reviewed by our team. You will get an email when there is a decision.
              </p>
            )}
            {(b.verification_status === 'unverified' || b.verification_status === 'rejected') && (
              owner ? (
                <div className="mt-3">
                  {b.verification_status === 'rejected' && (
                    <div className="mb-3">
                      <Alert kind="warning">
                        Your last request was not approved{reqs[0]?.decision_note ? `: ${reqs[0].decision_note}` : '.'} Fix the points and submit again.
                      </Alert>
                    </div>
                  )}
                  {!ready ? (
                    <Alert kind="info">Complete the checklist above before requesting verification.</Alert>
                  ) : (
                    <VerificationRequestForm businessId={id} />
                  )}
                </div>
              ) : (
                <p className="mt-2 text-sm text-ink-500">Only the business owner can request verification.</p>
              )
            )}
            {reqs.length > 0 && (
              <div className="mt-4 border-t border-cream-200 pt-3">
                <h3 className="text-xs font-bold uppercase tracking-wide text-ink-500">History</h3>
                <ul className="mt-2 space-y-1 text-sm text-ink-700">
                  {reqs.map((r) => (
                    <li key={r.id}>
                      <span className="font-semibold capitalize">{r.status}</span> · requested {dateShort(r.created_at)}
                      {r.reviewed_at && ` · decided ${dateShort(r.reviewed_at)}`}
                      {r.decision_note && <span className="text-ink-500"> — {r.decision_note}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>

        {/* Right rail: Writing help + Your plan */}
        <aside className="space-y-6">
          <div className="rounded-xl border border-indigo-900/20 bg-white p-5 shadow-card">
            <h2 className="font-display text-xl font-bold text-indigo-950">Writing help</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-700">
              Tell it what you make. It writes a first description in plain words, and you edit it.
            </p>
            <button
              type="button"
              disabled
              title="Connected in the AI phase"
              className="btn-indigo mt-4 w-full opacity-95"
            >
              Write a description (AI soon)
            </button>
          </div>

          <div className="border-t border-cream-300 pt-5">
            <h2 className="font-display text-xl font-bold text-indigo-950">Your plan</h2>
            {sub ? (
              <p className="mt-2 text-sm text-ink-700">
                <span className="font-semibold capitalize">{sub.plan.replace('_', ' ')}</span>
                {sub.status === 'trialing' && sub.trial_ends_at
                  ? ` until ${dateShort(sub.trial_ends_at)}.`
                  : ` · ${sub.status}.`}
              </p>
            ) : (
              <p className="mt-2 text-sm text-ink-500">Free trial until you upgrade.</p>
            )}
            <p className="mt-1 text-xs text-ink-500">Nothing is charged until the trial ends.</p>
            {data.myRole !== 'staff' && (
              <Link href={`/dashboard/${id}/billing`} className="mt-3 inline-block text-xs font-semibold text-teal-600 hover:underline">
                Manage plan and billing →
              </Link>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
