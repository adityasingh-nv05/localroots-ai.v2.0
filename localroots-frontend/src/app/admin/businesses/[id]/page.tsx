import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { serverApiOrNull } from '@/lib/server-api';
import { requireUser } from '@/lib/guards';
import type { AdminBusinessDetail } from '@/lib/types';
import { dateTime } from '@/lib/format';
import { safeUrl } from '@/lib/safe';
import { STANDARD_LABELS } from '@/lib/standards';
import { StreetMapInset } from '@/components/StreetMapInset';
import { Stars } from '@/components/Stars';
import { PublishBadge, StatusBadge } from '@/components/ui';
import { DecisionPanel, PublishControls, ReviewModeration } from '@/components/AdminActions';

export const metadata: Metadata = { title: 'Review business · Admin' };

export default async function AdminBusinessPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(['admin'], `/admin/businesses/${id}`);
  const d = await serverApiOrNull<AdminBusinessDetail>(`/admin/businesses/${id}`, { auth: true });
  if (!d) notFound();
  const b = d.business;
  const pending = d.verificationRequests.find((r) => r.status === 'pending');
  const web = safeUrl(b.website_url);
  const imgs = d.media.filter((m) => m.kind === 'image');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-4xl font-bold text-indigo-950">{b.name}</h1>
        <StatusBadge status={b.verification_status} />
        <PublishBadge active={b.is_active} />
        {b.is_active && (
          <Link
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:underline"
            href={`/business/${b.slug}`}
          >
            Public page <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </Link>
        )}
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[1.25fr_0.9fr]">
        {/* LEFT: Photo grid + Key/Value metadata rows + Map pin */}
        <div className="min-w-0 space-y-6">
          {/* Editorial photo grid matching mockup */}
          <div className="grid gap-3 sm:grid-cols-[1.6fr_1fr]">
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl bg-gradient-to-br from-madder-400 to-madder-700 shadow-sm ring-1 ring-cream-300">
              {imgs[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imgs[0].url} alt={imgs[0].caption || b.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center font-poster text-5xl text-white/30">{b.name.charAt(0)}</div>
              )}
              <span className="absolute bottom-2.5 left-2.5 rounded bg-indigo-950/85 px-2.5 py-1 text-[11px] font-medium text-white">
                {imgs[0]?.caption || 'Owner photo: primary'}
              </span>
            </div>
            <div className="grid gap-3">
              {[imgs[1], imgs[2]].map((m, idx) => (
                <div
                  key={idx}
                  className={`relative aspect-[16/9] overflow-hidden rounded-xl shadow-sm ring-1 ring-cream-300 ${
                    idx === 0 ? 'bg-gradient-to-br from-turmeric-300 to-turmeric-600' : 'bg-gradient-to-br from-indigo-300 to-indigo-600'
                  }`}
                >
                  {m && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.url} alt={m.caption || b.name} className="h-full w-full object-cover" />
                  )}
                  <span className="absolute bottom-2 left-2 rounded bg-indigo-950/85 px-2 py-0.5 text-[10px] font-medium text-white">
                    {m?.caption || `Owner photo ${idx + 2}`}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Crisp key-value metadata table */}
          <dl className="divide-y divide-cream-300 border-t border-cream-300 text-sm">
            {[
              ['Registration', pending?.evidence.registrationNumber ? `${String(pending.evidence.registrationType ?? 'Reg').toUpperCase()} ${String(pending.evidence.registrationNumber)}` : '—'],
              ['Address', [b.address_line, b.locality_name, b.city_name, b.pincode].filter(Boolean).join(', ') || '—'],
              ['Phone', b.phone || '—'],
              ['Website', web ? web : '—'],
              ['Submitted by', pending ? `${pending.submitted_by_name}, ${dateTime(pending.created_at)}` : '—'],
              ['Description', b.description || '—'],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-baseline sm:gap-6">
                <dt className="shrink-0 text-ink-500">{k}</dt>
                <dd className="break-words text-left font-semibold text-indigo-950 sm:text-right">{v}</dd>
              </div>
            ))}
          </dl>

          {/* Location map inset */}
          <div>
            <StreetMapInset categorySlug="food-restaurants" label={b.name} heightClass="h-44" />
            <p className="mt-2 text-xs text-ink-500">Check that the pin sits on the address above.</p>
          </div>

          {/* Reviews moderation */}
          <section className="rounded-xl border border-cream-300 bg-white p-5 shadow-card">
            <h2 className="font-display text-lg font-bold text-indigo-950">Reviews ({d.reviews.length})</h2>
            {d.reviews.length === 0 ? (
              <p className="mt-2 text-sm text-ink-500">No reviews.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {d.reviews.map((r) => (
                  <li key={r.id} className={`rounded-lg border border-cream-200 p-3 text-sm ${r.status === 'hidden' ? 'bg-cream-100 opacity-70' : ''}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-2">
                        <Stars value={r.rating} />
                        <span className="text-ink-500">by {r.author_name} · {dateTime(r.created_at)}</span>
                        {r.status === 'hidden' && <span className="rounded bg-cream-200 px-1.5 text-xs">hidden</span>}
                      </span>
                      <ReviewModeration reviewId={r.id} status={r.status} />
                    </div>
                    {r.title && <p className="mt-1 font-medium text-indigo-950">{r.title}</p>}
                    {r.body && <p className="mt-1 whitespace-pre-line text-ink-700">{r.body}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* RIGHT STICKY: "Five checks" card with turmeric top bar */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          <section
            className="rounded-2xl border border-cream-300 bg-white p-6 shadow-lift"
            style={{ borderTopWidth: '4px', borderTopColor: '#f0ab1d' }}
            aria-labelledby="five-checks"
          >
            <h2 id="five-checks" className="font-display text-3xl font-bold text-indigo-950">
              Five checks
            </h2>
            {pending ? (
              <div className="mt-2">
                <DecisionPanel requestId={pending.id} standards={d.standards} />
              </div>
            ) : (
              <p className="mt-2 text-sm text-ink-500">
                No pending verification request is waiting for review right now.
              </p>
            )}
          </section>

          <section className="rounded-xl border border-cream-300 bg-white p-5 shadow-card">
            <h3 className="mb-3 font-display text-lg font-bold text-indigo-950">Publishing</h3>
            <PublishControls
              businessId={b.id}
              isActive={b.is_active}
              verified={b.verification_status === 'verified'}
            />
          </section>

          {d.verificationRequests.filter((r) => r.status !== 'pending').length > 0 && (
            <section className="rounded-xl border border-cream-300 bg-white p-5 shadow-card">
              <h3 className="mb-2 font-display text-lg font-bold text-indigo-950">Past decisions</h3>
              <ul className="space-y-3 text-sm">
                {d.verificationRequests
                  .filter((r) => r.status !== 'pending')
                  .map((r) => (
                    <li key={r.id}>
                      <p>
                        <span className="font-semibold capitalize text-indigo-950">{r.status}</span>{' '}
                        <span className="text-ink-500">· {dateTime(r.reviewed_at)}</span>
                      </p>
                      {r.decision_note && <p className="text-ink-700">{r.decision_note}</p>}
                      {r.status === 'approved' && (
                        <p className="text-xs text-ink-500">
                          Confirmed: {Object.keys(r.checklist).filter((k) => r.checklist[k]).map((k) => STANDARD_LABELS[k] ?? k).join('; ')}
                        </p>
                      )}
                    </li>
                  ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
