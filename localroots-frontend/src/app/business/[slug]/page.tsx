import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Bookmark, ExternalLink, Phone, ShieldCheck, Star } from 'lucide-react';
import { getCurrentUser, serverApi, serverApiOrNull } from '@/lib/server-api';
import type { BusinessDetail, Review } from '@/lib/types';
import { getCategoryMeta } from '@/lib/categories';
import { dateShort, inr, sortedHours } from '@/lib/format';
import { getOpenStatus } from '@/lib/hours';
import { prettyHost, safeUrl } from '@/lib/safe';
import { SHOWCASE_BUSINESSES, type ShowcaseBusiness } from '@/lib/showcase';
import { StreetMapInset } from '@/components/StreetMapInset';
import { ReviewForm } from '@/components/ReviewForm';
import { Gallery } from '@/components/Gallery';

type P = { params: Promise<{ slug: string }> };

function findShowcase(slug: string): ShowcaseBusiness | undefined {
  return SHOWCASE_BUSINESSES.find((s) => s.slug === slug);
}

async function load(slug: string): Promise<{ biz: BusinessDetail; showcase?: ShowcaseBusiness } | null> {
  const live = await serverApiOrNull<{ business: BusinessDetail }>(`/businesses/${encodeURIComponent(slug)}`).catch(() => null);
  if (live?.business) return { biz: live.business };
  const sc = findShowcase(slug);
  if (sc) return { biz: sc, showcase: sc };
  return null;
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const loaded = await load(slug);
  if (!loaded) return { title: 'Business not found' };
  return {
    title: loaded.biz.name,
    description: loaded.biz.short_description || `${loaded.biz.name} in ${loaded.biz.city}, ${loaded.biz.state}`,
  };
}

const DAY_LABELS: Record<string, [string, string]> = {
  mon: ['Monday', 'ಸೋಮವಾರ'],
  tue: ['Tuesday', 'ಮಂಗಳವಾರ'],
  wed: ['Wednesday', 'ಬುಧವಾರ'],
  thu: ['Thursday', 'ಗುರುವಾರ'],
  fri: ['Friday', 'ಶುಕ್ರವಾರ'],
  sat: ['Saturday', 'ಶನಿವಾರ'],
  sun: ['Sunday', 'ಭಾನುವಾರ'],
};

export default async function BusinessPage({ params }: P) {
  const { slug } = await params;
  const loaded = await load(slug);
  if (!loaded) notFound();
  const { biz: b, showcase } = loaded;

  const isShowcase = Boolean(showcase);
  const [user, reviewsData] = await Promise.all([
    getCurrentUser(),
    isShowcase
      ? Promise.resolve({ total: showcase!.sample_reviews.length, reviews: showcase!.sample_reviews })
      : serverApi<{ total: number; reviews: Review[] }>(`/businesses/${b.id}/reviews?pageSize=20`).catch(() => ({
          total: 0,
          reviews: [] as Review[],
        })),
  ]);

  const cat = getCategoryMeta(b.category_slug);
  const heroImage = b.media.find((m) => m.kind === 'image')?.url ?? b.cover_image;
  const secondaryImage = b.media.filter((m) => m.kind === 'image')[1]?.url ?? showcase?.secondary_photo;
  const website = safeUrl(b.website_url);
  const hours = sortedHours(b.opening_hours);
  const openStatus = getOpenStatus(b.opening_hours, showcase ? {
    isOpen: showcase.is_open_now,
    label: showcase.open_label,
    labelKn: showcase.open_label_kn,
  } : undefined);
  const hasPin = b.latitude != null && b.longitude != null;

  return (
    <div className="bg-cream-100 pb-16">
      <div className="container-wide pt-7">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs text-ink-500">
          <Link href="/" className="hover:text-indigo-950">India</Link>
          <span className="mx-1.5">/</span>
          <Link href={`/explore?stateCode=${showcase?.state_code ?? 'KA'}`} className="hover:text-indigo-950">
            {b.state}
          </Link>
          <span className="mx-1.5">/</span>
          <span>{b.city}</span>
          {b.locality && (
            <>
              <span className="mx-1.5">/</span>
              <span className="font-medium text-indigo-950">{b.locality}</span>
            </>
          )}
          {showcase && (
            <span className="font-kn ml-3 text-ink-500">
              ಭಾರತ / ಕರ್ನಾಟಕ / ಬೆಂಗಳೂರು / {showcase.local_locality}
            </span>
          )}
        </nav>

        {/* HERO SPLIT (matches Business page mockup) */}
        <div className="mt-6 grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            {/* Category pill */}
            <span
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold"
              style={{ backgroundColor: cat.softBg, color: cat.text }}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} aria-hidden />
              <span>{cat.fullLabel}</span>
              <span className="font-kn font-normal opacity-80">{cat.kannada}</span>
            </span>

            {/* Oversized Eczar Business Name */}
            <h1 className="mt-4 font-display text-5xl font-bold leading-[1.02] text-indigo-950 sm:text-6xl">
              {b.name}
            </h1>
            {showcase?.local_name && (
              <p className="font-kn-serif mt-2 text-2xl font-medium text-indigo-900 sm:text-3xl">
                {showcase.local_name}
              </p>
            )}

            {/* Verified Badge + Rating */}
            <div className="mt-5 flex flex-wrap items-center gap-5">
              {b.is_verified && (
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-teal-500 text-white shadow-sm ring-2 ring-teal-100">
                    <ShieldCheck className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="text-xs leading-tight">
                    <p className="font-bold text-indigo-950">
                      Verified{b.verified_at ? ` on ${dateShort(b.verified_at)}` : ''}
                    </p>
                    {showcase && (
                      <p className="font-kn text-[11px] text-ink-500">
                        ಪರಿಶೀಲಿಸಿದ ದಿನಾಂಕ {dateShort(b.verified_at)}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-1.5 text-sm">
                <span className="inline-flex" aria-hidden>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i <= Math.round(b.rating_avg) && b.rating_count > 0
                          ? 'fill-turmeric-400 text-turmeric-400'
                          : 'text-cream-400'
                      }`}
                    />
                  ))}
                </span>
                <span className="font-bold text-indigo-950">
                  {b.rating_count > 0 ? b.rating_avg.toFixed(1) : 'New'}
                </span>
                <span className="text-xs text-ink-500">({b.rating_count} reviews)</span>
              </div>
            </div>

            {/* Open now teal line */}
            {openStatus && (
              <p className={`mt-4 text-sm font-semibold ${openStatus.isOpen ? 'text-teal-600' : 'text-madder-600'}`}>
                {openStatus.label}
                <span className="font-kn ml-2 text-xs font-medium opacity-90">
                  {openStatus.labelKn}
                </span>
              </p>
            )}

            {/* Intro copy */}
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink-700 sm:text-base">
              {b.short_description || b.description}
            </p>

            {/* Action buttons: Get directions (turmeric) / Call / Save */}
            <div className="mt-6 flex flex-wrap gap-3">
              {hasPin ? (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${b.latitude}&mlon=${b.longitude}#map=17/${b.latitude}/${b.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-turmeric flex-col gap-0.5 px-5 py-2.5 leading-tight"
                >
                  <span>Get directions</span>
                  <span className="font-kn text-[10px] font-semibold">ದಾರಿ ತೋರಿಸಿ</span>
                </a>
              ) : (
                <a href="#where" className="btn-turmeric flex-col gap-0.5 px-5 py-2.5 leading-tight">
                  <span>Get directions</span>
                  <span className="font-kn text-[10px] font-semibold">ದಾರಿ ತೋರಿಸಿ</span>
                </a>
              )}

              {b.phone && (
                <a href={`tel:${b.phone}`} className="btn-outline flex-col gap-0.5 px-5 py-2.5 leading-tight">
                  <span>Call</span>
                  <span className="font-kn text-[10px] font-normal text-ink-500">ಕರೆ ಮಾಡಿ</span>
                </a>
              )}

              <button type="button" className="btn-outline flex-col gap-0.5 px-5 py-2.5 leading-tight">
                <span className="inline-flex items-center gap-1">
                  <Bookmark className="h-3.5 w-3.5" aria-hidden /> Save
                </span>
                <span className="font-kn text-[10px] font-normal text-ink-500">ಉಳಿಸಿ</span>
              </button>
            </div>
          </div>

          {/* RIGHT ARCH HERO PHOTO + OVERLAPPING CIRCLE INSET */}
          <div className="relative mx-auto w-full max-w-[440px] pb-6 pl-4">
            <div
              className="lr-arch relative aspect-[3/3.65] overflow-hidden shadow-lift ring-1 ring-cream-300"
              style={{ background: showcase?.placeholder_gradient ?? `linear-gradient(155deg, ${cat.color}cc, ${cat.color})` }}
            >
              {heroImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={heroImage} alt={b.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <span className="font-poster text-7xl text-white/30">{b.name.charAt(0)}</span>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-indigo-950/80 via-indigo-950/20 to-transparent py-4 pl-6 pr-5 text-right text-white">
                <p className="text-[11px] font-medium">
                  {showcase?.photo_brief ?? `${b.name}, ${b.locality || b.city}`}
                </p>
              </div>
            </div>

            {secondaryImage && (
              <div className="absolute bottom-0 left-0 h-32 w-32 overflow-hidden rounded-full bg-turmeric-300 shadow-lift ring-4 ring-cream-100 sm:h-36 sm:w-36">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={secondaryImage} alt="Craft detail" className="h-full w-full object-cover" />
              </div>
            )}
          </div>
        </div>

        {/* SIGNATURE DASHED INDIGO DIVIDER */}
        <div className="lr-stitch-divider my-10" aria-hidden />

        {/* BODY 2-COLUMN LAYOUT */}
        <div className="grid items-start gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="min-w-0 space-y-10">
            {/* Owner pull-quote */}
            {(showcase?.owner_quote || b.description) && (
              <blockquote className="border-l-[3.5px] border-madder-500 pl-5">
                <p className="font-display text-2xl font-semibold italic leading-snug text-indigo-950 sm:text-[1.75rem]">
                  “{showcase?.owner_quote ?? b.description}”
                </p>
                {showcase?.owner_name && (
                  <footer className="mt-2 text-xs text-ink-500">{showcase.owner_name}</footer>
                )}
              </blockquote>
            )}

            {/* Additional media gallery (if vendor uploaded multiple photos/videos) */}
            {b.media.length > 1 && (
              <section aria-labelledby="gallery">
                <h2 id="gallery" className="mb-3 font-display text-2xl font-bold text-indigo-950">
                  Photos &amp; videos
                </h2>
                <Gallery media={b.media} name={b.name} />
              </section>
            )}

            {/* On the menu / Offerings with dotted leaders */}
            {b.listings.length > 0 && (
              <section aria-labelledby="menu">
                <h2 id="menu" className="font-display text-3xl font-bold text-indigo-950">
                  On the menu <span className="font-kn-serif ml-2 text-xl font-medium text-indigo-900">ಮೆನು</span>
                </h2>
                <ul className="mt-5 space-y-3.5">
                  {b.listings.map((item) => {
                    const kn = showcase?.menu_kn?.[item.name];
                    return (
                      <li key={item.id} className="flex items-baseline gap-2">
                        <span className="shrink-0 text-sm font-semibold text-indigo-950">
                          {item.name}
                        </span>
                        {kn && (
                          <span className="font-kn shrink-0 text-xs text-ink-500">{kn}</span>
                        )}
                        <span className="lr-menu-leader h-3 flex-1" aria-hidden />
                        <span className="shrink-0 text-sm font-bold text-indigo-950">
                          {item.price_inr != null ? inr(item.price_inr).replace('.00', '') : '—'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {/* Reviews: What people say */}
            <section aria-labelledby="reviews">
              <h2 id="reviews" className="font-display text-3xl font-bold text-indigo-950">
                What people say{' '}
                <span className="font-kn-serif ml-2 text-xl font-medium text-indigo-900">ಜನರ ಅಭಿಪ್ರಾಯ</span>
              </h2>
              {reviewsData.reviews.length === 0 ? (
                <p className="mt-3 text-sm text-ink-500">
                  No reviews yet. Be the first to share your experience.
                </p>
              ) : (
                <ul className="mt-5 space-y-5">
                  {reviewsData.reviews.map((r) => (
                    <li key={r.id} className="border-l-[3px] border-rani-500/80 pl-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex" aria-hidden>
                          {[1, 2, 3, 4, 5].map((i) => (
                            <Star
                              key={i}
                              className={`h-3.5 w-3.5 ${
                                i <= r.rating
                                  ? 'fill-turmeric-400 text-turmeric-400'
                                  : 'text-cream-400'
                              }`}
                            />
                          ))}
                        </span>
                        <span className="text-sm font-bold text-indigo-950">
                          {r.rating.toFixed(1)} {r.title}
                        </span>
                      </div>
                      {r.body && (
                        <p className="mt-1.5 text-sm leading-relaxed text-ink-700">{r.body}</p>
                      )}
                      <p className="mt-1 text-xs text-ink-500">
                        {r.author_first_name}, {dateShort(r.created_at)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              {!isShowcase && (
                <div className="mt-8">
                  <ReviewForm businessId={b.id} user={user} returnTo={`/business/${b.slug}`} />
                </div>
              )}
            </section>
          </div>

          {/* RIGHT SIDEBAR: Map pin card + Opening hours + Phone */}
          <aside id="where" className="space-y-6 lg:sticky lg:top-24">
            <div className="overflow-hidden rounded-2xl border border-indigo-900/15 bg-white shadow-card">
              <div className="p-2">
                <StreetMapInset categorySlug={b.category_slug} label={b.name} heightClass="h-52" />
              </div>
              <div className="px-4 pb-4 pt-2">
                <p className="text-sm font-bold text-indigo-950">
                  {[b.address_line, b.locality].filter(Boolean).join(', ') || b.city}
                </p>
                <p className="mt-0.5 text-xs text-ink-500">
                  {[b.pincode, b.city].filter(Boolean).join(', ')}
                </p>
                <p className="mt-2.5 flex items-center gap-2 text-xs text-ink-700">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: cat.color }}
                    aria-hidden
                  />
                  Pin colour is the kind of place
                </p>
                {hasPin && (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${b.latitude}&mlon=${b.longitude}#map=17/${b.latitude}/${b.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-600 hover:underline"
                  >
                    Open full map <ExternalLink className="h-3 w-3" aria-hidden />
                  </a>
                )}
              </div>
            </div>

            {hours.length > 0 && (
              <div>
                <h2 className="font-display text-2xl font-bold text-indigo-950">
                  Opening hours{' '}
                  <span className="font-kn-serif ml-1.5 text-lg font-medium text-indigo-900">ತೆರೆಯುವ ಸಮಯ</span>
                </h2>
                <dl className="mt-3 divide-y divide-cream-300 border-t border-cream-300 text-sm">
                  {hours.map(([day, time]) => {
                    const pair = DAY_LABELS[day.slice(0, 3).toLowerCase()];
                    return (
                      <div key={day} className="flex items-baseline justify-between gap-4 py-2.5">
                        <dt className="font-medium text-indigo-950">
                          {pair ? pair[0] : day}{' '}
                          {pair && <span className="font-kn ml-1 text-xs font-normal text-ink-500">{pair[1]}</span>}
                        </dt>
                        <dd className="shrink-0 font-semibold text-indigo-950">{time}</dd>
                      </div>
                    );
                  })}
                </dl>
              </div>
            )}

            <div className="space-y-2 border-t border-cream-300 pt-4 text-sm">
              {b.phone && (
                <a href={`tel:${b.phone}`} className="flex items-center gap-2 font-bold text-indigo-950 hover:text-teal-700">
                  <Phone className="h-4 w-4 text-teal-600" aria-hidden />
                  {b.phone}
                </a>
              )}
              {website && (
                <a href={website} target="_blank" rel="noopener noreferrer nofollow" className="block text-xs font-medium text-teal-600 hover:underline">
                  {prettyHost(website)}
                </a>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
