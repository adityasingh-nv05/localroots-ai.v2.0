import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Clock, ExternalLink, Globe, Mail, MapPin, Phone } from 'lucide-react';
import { ApiError, getCurrentUser, serverApi, serverApiOrNull } from '@/lib/server-api';
import type { BusinessDetail, Review } from '@/lib/types';
import { dateShort, inr, placeLine, sortedHours } from '@/lib/format';
import { prettyHost, safeUrl } from '@/lib/safe';
import { Gallery } from '@/components/Gallery';
import { MapView } from '@/components/MapView';
import { Stars } from '@/components/Stars';
import { ReviewForm } from '@/components/ReviewForm';
import { VerifiedBadge } from '@/components/ui';

type P = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  const r = await serverApiOrNull<{ business: BusinessDetail }>(`/businesses/${encodeURIComponent(slug)}`);
  return r?.business ?? null;
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  try {
    const b = await load(slug);
    if (!b) return { title: 'Business not found' };
    return { title: b.name, description: b.short_description || `${b.name} in ${b.city}, ${b.state}` };
  } catch { return { title: 'Business' }; }
}

export default async function BusinessPage({ params }: P) {
  const { slug } = await params;
  let b: BusinessDetail | null;
  try { b = await load(slug); } catch (e) { if (e instanceof ApiError) throw e; throw e; }
  if (!b) notFound();
  const [user, reviews] = await Promise.all([
    getCurrentUser(),
    serverApi<{ total: number; reviews: Review[] }>(`/businesses/${b.id}/reviews?pageSize=20`).catch(() => ({ total: 0, reviews: [] as Review[] })),
  ]);
  const website = safeUrl(b.website_url);
  const socials = Object.entries(b.social_links ?? {}).map(([k, v]) => [k, safeUrl(v)] as const).filter(([, v]) => v);
  const hours = sortedHours(b.opening_hours);
  const hasPin = b.latitude != null && b.longitude != null;

  return (
    <div className="container-page py-8">
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-8">
          <Gallery media={b.media} name={b.name} />
          <header>
            <p className="text-sm font-medium uppercase tracking-wide text-brand-700">{b.category_name}</p>
            <div className="mt-1 flex flex-wrap items-center gap-3"><h1 className="text-3xl">{b.name}</h1>{b.is_verified && <VerifiedBadge />}</div>
            <div className="mt-2"><Stars value={b.rating_avg} count={b.rating_count} size="lg" /></div>
            <p className="mt-2 flex items-start gap-1 text-sm text-ink-700"><MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{[b.address_line, placeLine(b), b.pincode].filter(Boolean).join(', ')}</p>
            {b.is_verified && b.verified_at && <p className="mt-1 text-xs text-ink-500">Verified by LocalRoots on {dateShort(b.verified_at)}</p>}
          </header>

          {b.description && <section aria-labelledby="about"><h2 id="about" className="mb-2 text-lg">About</h2><p className="whitespace-pre-line text-ink-700">{b.description}</p></section>}

          {b.listings.length > 0 && (
            <section aria-labelledby="offers"><h2 id="offers" className="mb-3 text-lg">Products &amp; services</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {b.listings.map((l) => (
                  <li key={l.id} className="card flex gap-3 p-3">
                    {l.image_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={safeUrl(l.image_url) ?? ''} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-lg object-cover" />}
                    <div className="min-w-0"><p className="font-medium">{l.name} <span className="ml-1 rounded bg-ink-100 px-1.5 py-0.5 text-xs font-normal text-ink-700">{l.kind}</span></p>
                      {l.description && <p className="line-clamp-2 text-sm text-ink-500">{l.description}</p>}
                      {l.price_inr != null && <p className="mt-0.5 text-sm font-semibold text-brand-700">{inr(l.price_inr)}</p>}</div>
                  </li>))}
              </ul></section>)}

          {hasPin && (
            <section aria-labelledby="where"><h2 id="where" className="mb-2 text-lg">Location</h2>
              <MapView markers={[{ lat: b.latitude!, lng: b.longitude!, title: b.name, verified: b.is_verified }]} height={300} zoom={16} />
              <a className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline" target="_blank" rel="noopener noreferrer"
                href={`https://www.openstreetmap.org/?mlat=${b.latitude}&mlon=${b.longitude}#map=17/${b.latitude}/${b.longitude}`}>Open larger map <ExternalLink className="h-3.5 w-3.5" aria-hidden /></a></section>)}

          <section aria-labelledby="reviews">
            <h2 id="reviews" className="mb-3 text-lg">Reviews {b.rating_count > 0 && <span className="text-ink-500">({b.rating_count})</span>}</h2>
            {reviews.reviews.length === 0 ? <p className="mb-4 text-sm text-ink-500">No reviews yet. Be the first to share your experience.</p> : (
              <ul className="mb-6 space-y-3">
                {reviews.reviews.map((r) => (
                  <li key={r.id} className="card p-4"><div className="flex items-center justify-between gap-2"><Stars value={r.rating} /><span className="text-xs text-ink-500">{dateShort(r.created_at)}</span></div>
                    {r.title && <p className="mt-1 font-medium">{r.title}</p>}{r.body && <p className="mt-1 whitespace-pre-line text-sm text-ink-700">{r.body}</p>}
                    <p className="mt-2 text-xs text-ink-500">— {r.author_first_name}</p></li>))}
              </ul>)}
            <ReviewForm businessId={b.id} user={user} returnTo={`/business/${b.slug}`} />
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="card space-y-3 p-4">
            <h2 className="text-base">Contact</h2>
            {b.phone && <a className="flex items-center gap-2 text-sm hover:text-brand-700" href={`tel:${b.phone}`}><Phone className="h-4 w-4 text-brand-600" aria-hidden />{b.phone}</a>}
            {website && <a className="flex items-center gap-2 break-all text-sm hover:text-brand-700" href={website} target="_blank" rel="noopener noreferrer nofollow"><Globe className="h-4 w-4 shrink-0 text-brand-600" aria-hidden />{prettyHost(website)}</a>}
            {b.email && <a className="flex items-center gap-2 break-all text-sm hover:text-brand-700" href={`mailto:${b.email}`}><Mail className="h-4 w-4 shrink-0 text-brand-600" aria-hidden />{b.email}</a>}
            {socials.length > 0 && <ul className="flex flex-wrap gap-2 pt-1">{socials.map(([k, v]) => <li key={k}><a className="btn-outline px-3 py-1.5 capitalize" href={v!} target="_blank" rel="noopener noreferrer nofollow">{k}</a></li>)}</ul>}
            {!b.phone && !website && !b.email && <p className="text-sm text-ink-500">No contact details added yet.</p>}
          </div>
          {hours.length > 0 && (
            <div className="card p-4"><h2 className="mb-2 flex items-center gap-2 text-base"><Clock className="h-4 w-4 text-brand-600" aria-hidden /> Opening hours</h2>
              <dl className="space-y-1 text-sm">{hours.map(([d, t]) => <div key={d} className="flex justify-between gap-3"><dt className="capitalize text-ink-700">{d}</dt><dd className="text-ink-500">{t}</dd></div>)}</dl></div>)}
        </aside>
      </div>
    </div>
  );
}
