import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { serverApi, serverApiOrNull } from '@/lib/server-api';
import { requireUser } from '@/lib/guards';
import type { AdminBusinessDetail } from '@/lib/types';
import { dateTime, inr } from '@/lib/format';
import { safeUrl } from '@/lib/safe';
import { STANDARD_LABELS } from '@/lib/standards';
import { Gallery } from '@/components/Gallery';
import { MapView } from '@/components/MapView';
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
  void serverApi;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3"><h2 className="text-2xl">{b.name}</h2><PublishBadge active={b.is_active} /><StatusBadge status={b.verification_status} />
        {b.is_active && <Link className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline" href={`/business/${b.slug}`}>Public page <ExternalLink className="h-3.5 w-3.5" aria-hidden /></Link>}</div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-6">
          <section className="card p-5"><h3 className="mb-2 text-base">Photos &amp; videos ({d.media.length})</h3><Gallery media={d.media} name={b.name} /></section>
          <section className="card p-5"><h3 className="mb-3 text-base">Business details</h3>
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              {[['Category', b.category_name], ['Place', [b.locality_name, b.city_name, b.district_name, b.state_name].filter(Boolean).join(', ')], ['Address', b.address_line], ['PIN code', b.pincode], ['Phone', b.phone], ['Email', b.email]].map(([k, v]) => (
                <div key={k as string}><dt className="text-ink-500">{k}</dt><dd className="break-words">{v || <span className="text-ink-300">—</span>}</dd></div>))}
              <div><dt className="text-ink-500">Website</dt><dd className="break-all">{web ? <a className="text-brand-700 hover:underline" href={web} target="_blank" rel="noopener noreferrer nofollow">{web}</a> : <span className="text-ink-300">—</span>}</dd></div>
              <div><dt className="text-ink-500">Rating</dt><dd><Stars value={b.rating_avg} count={b.rating_count} /></dd></div>
            </dl>
            <h4 className="mt-4 text-sm font-semibold">Description</h4><p className="mt-1 whitespace-pre-line text-sm text-ink-700">{b.description || '—'}</p>
          </section>
          {b.latitude != null && b.longitude != null && <section className="card p-5"><h3 className="mb-2 text-base">Map pin</h3><MapView markers={[{ lat: b.latitude, lng: b.longitude, title: b.name }]} height={260} zoom={16} />
            <p className="mt-2 text-xs text-ink-500">Check that the pin matches the street address above.</p></section>}
          {d.listings.length > 0 && <section className="card p-5"><h3 className="mb-2 text-base">Products &amp; services</h3><ul className="space-y-1 text-sm">{d.listings.map((l) => <li key={l.id}>{l.name} <span className="text-ink-500">({l.kind}{l.price_inr != null ? `, ${inr(l.price_inr)}` : ''}{l.is_available === false ? ', hidden' : ''})</span></li>)}</ul></section>}
          <section className="card p-5"><h3 className="mb-3 text-base">Reviews ({d.reviews.length})</h3>
            {d.reviews.length === 0 ? <p className="text-sm text-ink-500">No reviews.</p> : <ul className="space-y-3">{d.reviews.map((r) => (
              <li key={r.id} className={`rounded-lg border border-ink-100 p-3 text-sm ${r.status === 'hidden' ? 'bg-ink-50 opacity-70' : ''}`}>
                <div className="flex flex-wrap items-center justify-between gap-2"><span className="flex items-center gap-2"><Stars value={r.rating} /><span className="text-ink-500">by {r.author_name} · {dateTime(r.created_at)}</span>{r.status === 'hidden' && <span className="rounded bg-ink-200 px-1.5 text-xs">hidden</span>}</span><ReviewModeration reviewId={r.id} status={r.status} /></div>
                {r.title && <p className="mt-1 font-medium">{r.title}</p>}{r.body && <p className="mt-1 whitespace-pre-line text-ink-700">{r.body}</p>}</li>))}</ul>}
          </section>
        </div>

        <aside className="space-y-6">
          {pending ? (
            <section className="card border-2 border-saffron-200 p-5" aria-labelledby="dec"><h3 id="dec" className="text-base">Verification request</h3>
              <p className="mt-1 text-xs text-ink-500">From {pending.submitted_by_name} · {dateTime(pending.created_at)}</p>
              <div className="mt-3 space-y-1 rounded-lg bg-ink-50 p-3 text-sm">
                {pending.evidence.registrationNumber && <p><span className="text-ink-500">{String(pending.evidence.registrationType ?? 'Registration').toUpperCase()}:</span> {String(pending.evidence.registrationNumber)}</p>}
                {Array.isArray(pending.evidence.documentUrls) && pending.evidence.documentUrls.map((u: string) => { const s = safeUrl(u); return s ? <p key={u} className="break-all"><a className="text-brand-700 hover:underline" href={s} target="_blank" rel="noopener noreferrer nofollow">{s}</a></p> : null; })}
                {pending.evidence.notes && <p className="whitespace-pre-line text-ink-700">{String(pending.evidence.notes)}</p>}</div>
              <div className="mt-4"><DecisionPanel requestId={pending.id} standards={d.standards} /></div></section>
          ) : <section className="card p-5"><h3 className="text-base">Verification</h3><p className="mt-1 text-sm text-ink-500">No request is waiting for review.</p></section>}

          <section className="card p-5"><h3 className="mb-3 text-base">Publishing</h3><PublishControls businessId={b.id} isActive={b.is_active} verified={b.verification_status === 'verified'} /></section>

          <section className="card p-5"><h3 className="mb-2 text-base">Team</h3><ul className="space-y-1 text-sm">{d.members.map((m) => <li key={m.id}>{m.full_name} <span className="text-ink-500">({m.role}) · {m.email}</span></li>)}</ul>
            {d.subscription && <p className="mt-3 text-xs text-ink-500">Plan: <span className="capitalize">{d.subscription.plan.replace('_', ' ')}</span> · <span className="capitalize">{d.subscription.status}</span></p>}</section>

          {d.verificationRequests.filter((r) => r.status !== 'pending').length > 0 && (
            <section className="card p-5"><h3 className="mb-2 text-base">Past decisions</h3><ul className="space-y-3 text-sm">
              {d.verificationRequests.filter((r) => r.status !== 'pending').map((r) => (
                <li key={r.id}><p><span className="font-medium capitalize">{r.status}</span> <span className="text-ink-500">· {dateTime(r.reviewed_at)}</span></p>
                  {r.decision_note && <p className="text-ink-700">{r.decision_note}</p>}
                  {r.status === 'approved' && <p className="text-xs text-ink-500">Confirmed: {Object.keys(r.checklist).filter((k) => r.checklist[k]).map((k) => STANDARD_LABELS[k] ?? k).join('; ')}</p>}</li>))}</ul></section>)}
        </aside>
      </div>
    </div>
  );
}
