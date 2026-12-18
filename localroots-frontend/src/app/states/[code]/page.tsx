import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ALL_INDIA_STATES, getStateMeta } from '@/lib/india-geo';
import { INDIA_MAP_SEED_DOTS, SHOWCASE_BUSINESSES, STORIES } from '@/lib/showcase';
import { IndiaMap } from '@/components/IndiaMap';
import { SignboardCard } from '@/components/SignboardCard';

type P = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { code } = await params;
  const entry = ALL_INDIA_STATES.find((s) => s.code.toLowerCase() === code.toLowerCase());
  if (!entry) return { title: 'State not found' };
  return { title: `${entry.name} · LocalRoots AI` };
}

export default async function StateDetailPage({ params }: P) {
  const { code } = await params;
  const entry = ALL_INDIA_STATES.find((s) => s.code.toLowerCase() === code.toLowerCase());
  if (!entry) notFound();

  const meta = getStateMeta(entry.code, entry.name);
  const places = meta.code === 'KA' ? SHOWCASE_BUSINESSES : SHOWCASE_BUSINESSES.slice(0, 2);
  const stateStories = STORIES.filter((s) => s.stateCode === meta.code);

  return (
    <div className="bg-cream-100 pb-16">
      <section className="bg-indigo-950 py-14 text-white">
        <div className="container-wide grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <Link href="/states" className="text-xs font-semibold text-turmeric-400 hover:underline">
              ← All 36 states and UTs
            </Link>
            <h1 className="mt-3 font-display text-5xl font-bold leading-none text-white sm:text-6xl">
              {meta.name}
            </h1>
            {meta.localName && (
              <p className="font-kn-serif mt-2 text-3xl text-indigo-200">{meta.localName}</p>
            )}
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-indigo-200 sm:text-base">
              {meta.summary}
            </p>
            <div className="mt-7 flex flex-wrap gap-8 border-t border-white/10 pt-5">
              <div>
                <p className="font-poster text-3xl text-turmeric-400">
                  {meta.placesCount.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-indigo-200">places</p>
              </div>
              <div>
                <p className="font-poster text-3xl text-white">{meta.artisansCount}</p>
                <p className="text-xs text-indigo-200">artisans</p>
              </div>
              <div>
                <p className="font-poster text-3xl text-white">{meta.storiesCount}</p>
                <p className="text-xs text-indigo-200">stories</p>
              </div>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href={`/explore?stateCode=${meta.code}`} className="btn-turmeric px-6 py-3">
                Explore {meta.name}
              </Link>
              <Link href="/map" className="btn-outline-dark px-5 py-3">
                Back to India map
              </Link>
            </div>
          </div>

          <div className="mx-auto h-[360px] w-full max-w-[380px] rounded-2xl bg-indigo-900/50 p-4 ring-1 ring-white/10">
            <IndiaMap
              places={INDIA_MAP_SEED_DOTS}
              focusState={meta.code}
              selectedState={meta.code}
              showTooltip={false}
              showAttribution={false}
              compact
            />
          </div>
        </div>
      </section>

      <div className="container-wide mt-12 space-y-12">
        <section>
          <h2 className="font-display text-3xl font-bold text-indigo-950">
            Featured places in {meta.name}
          </h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {places.map((b) => (
              <SignboardCard key={b.id} b={b} compact />
            ))}
          </div>
        </section>

        {stateStories.length > 0 && (
          <section>
            <h2 className="font-display text-3xl font-bold text-indigo-950">Stories from {meta.name}</h2>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {stateStories.map((st) => (
                <Link
                  key={st.slug}
                  href={`/stories#${st.slug}`}
                  className="flex items-center gap-4 rounded-xl border border-cream-300 bg-white p-4 shadow-card transition hover:-translate-y-0.5"
                >
                  <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg" style={{ background: st.gradient }}>
                    {st.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={st.image} alt={st.title} className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs text-ink-500">{st.readTime}</p>
                    <h3 className="mt-1 font-display text-xl font-bold text-indigo-950">{st.title}</h3>
                    <p className="mt-1 text-xs text-ink-700">{st.excerpt}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
