import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import { safely } from '@/lib/safe';
import type { SearchResponse } from '@/lib/types';
import { MAP_CATEGORIES } from '@/lib/categories';
import { FEATURED_STATE_CODES } from '@/lib/india-geo';
import { ARTISANS, INDIA_MAP_SEED_DOTS, SHOWCASE_BUSINESSES, STORIES } from '@/lib/showcase';
import { HomeSearch } from '@/components/HomeSearch';
import { HomeHeroShowcase } from '@/components/HomeHeroShowcase';
import { IndiaMap } from '@/components/IndiaMap';
import { StateArchCard } from '@/components/StateArchCard';
import { SignboardCard } from '@/components/SignboardCard';
import { Reveal } from '@/components/ScrollChoreography';

export default async function HomePage() {
  const topRes = await safely(
    () => serverApi<SearchResponse>('/businesses?sort=rating&pageSize=6').then((r) => r.results),
    [],
  );

  // Use live database businesses when populated, otherwise render the approved editorial showcase
  const openNearYou = topRes.data.length >= 3 ? topRes.data : SHOWCASE_BUSINESSES;
  const leadStory = STORIES[0];
  const sideStories = STORIES.slice(1);

  return (
    <div className="overflow-x-clip">
      {/* 1. HERO BAND (warm cream + 3D parallax photo collage) */}
      <section className="relative bg-cream-100">
        <div className="container-wide grid items-center gap-10 py-12 lg:grid-cols-[1.05fr_1fr] lg:py-16">
          <div>
            <h1 className="font-display text-5xl font-bold leading-[1.02] tracking-tight text-indigo-950 sm:text-6xl lg:text-[4.25rem]">
              India is made
              <br />
              in small places.
            </h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-ink-700">
              Find the weaver, the sweet maker and the tailor near you, and read the stories behind their work.
            </p>
            <HomeSearch />
          </div>
          <HomeHeroShowcase />
        </div>
      </section>

      {/* 2. DARK INDIGO INTERACTIVE INDIA MAP BAND */}
      <section className="relative bg-indigo-950 text-white">
        <div className="container-wide grid items-center gap-10 py-16 lg:grid-cols-[0.88fr_1.12fr] lg:py-20">
          <Reveal>
            <h2 className="font-display text-4xl font-bold leading-[1.08] text-white sm:text-5xl">
              Every colour is a kind of place.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-indigo-200 sm:text-base">
              Hover a state to see what it is known for. Click to zoom in. Dots bloom as you scroll, and the map stays still while the page moves around it.
            </p>

            {/* Category legend pills */}
            <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {MAP_CATEGORIES.map((c) => (
                <Link
                  key={c.slug}
                  href={`/map?category=${c.slug}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-indigo-900/70 px-2.5 py-2 text-xs font-medium text-indigo-100 transition hover:border-turmeric-400/60 hover:text-white"
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: c.color }}
                    aria-hidden
                  />
                  <span className="truncate">{c.label}</span>
                </Link>
              ))}
            </div>

            {/* Oversized Rozha One stats */}
            <div className="mt-8 flex flex-wrap gap-8 border-t border-white/10 pt-6">
              <div>
                <p className="font-poster text-4xl leading-none text-turmeric-400">649</p>
                <p className="mt-1 text-xs text-indigo-200">places</p>
              </div>
              <div>
                <p className="font-poster text-4xl leading-none text-white">36</p>
                <p className="mt-1 text-xs text-indigo-200">states and UTs</p>
              </div>
              <div>
                <p className="font-poster text-4xl leading-none text-white">8</p>
                <p className="mt-1 text-xs text-indigo-200">kinds of place</p>
              </div>
            </div>

            <div className="mt-7">
              <Link href="/map" className="btn-turmeric px-6 py-3">
                Open the full map
              </Link>
            </div>
          </Reveal>

          <Reveal delay={100} className="relative mx-auto w-full max-w-[540px]">
            <IndiaMap
              places={INDIA_MAP_SEED_DOTS}
              selectedState="KA"
              showTooltip
              compact
            />
          </Reveal>
        </div>
      </section>

      {/* 3. START WITH A STATE (arch cards) */}
      <section className="bg-cream-100 py-16 lg:py-20">
        <div className="container-wide">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-bold text-indigo-950 sm:text-4xl">
                Start with a state
              </h2>
              <p className="mt-1 text-sm text-ink-500">
                Each one has its own crafts, its own kitchens and its own people.
              </p>
            </div>
            <Link href="/states" className="text-xs font-bold text-indigo-950 hover:text-teal-700 hover:underline">
              See all 36
            </Link>
          </Reveal>

          <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
            {FEATURED_STATE_CODES.map((code, i) => (
              <Reveal key={code} delay={i * 60}>
                <StateArchCard code={code} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. OPEN NEAR YOU NOW (Kannada heading + signboard cards) */}
      <section className="bg-cream-50/70 py-16 lg:py-20">
        <div className="container-wide">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-bold text-indigo-950 sm:text-4xl">
                Open near you now
              </h2>
              <p className="font-kn mt-1 text-sm font-medium text-indigo-900">
                ಈಗ ನಿಮ್ಮ ಹತ್ತಿರ ತೆರೆದಿರುವ ಸ್ಥಳಗಳು
              </p>
              <p className="mt-0.5 text-xs text-ink-500">
                Checked places in Bengaluru, nearest first.
              </p>
            </div>
            <Link href="/explore" className="text-xs font-bold text-indigo-950 hover:text-teal-700 hover:underline">
              See all 17
            </Link>
          </Reveal>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {openNearYou.slice(0, 6).map((b, i) => (
              <Reveal key={b.id} delay={i * 45}>
                <SignboardCard b={b} compact />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. STORIES FROM THE LANES (editorial magazine layout) */}
      <section className="bg-cream-100 py-16 lg:py-20">
        <div className="container-wide">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-3xl font-bold text-indigo-950 sm:text-4xl">
              Stories from the lanes
            </h2>
            <Link href="/stories" className="text-xs font-bold text-indigo-950 hover:text-teal-700 hover:underline">
              All stories
            </Link>
          </Reveal>

          <div className="mt-7 grid gap-6 lg:grid-cols-[1.45fr_1fr]">
            {/* Lead feature card */}
            <Reveal>
              <Link
                href={`/stories#${leadStory.slug}`}
                className="group relative block aspect-[16/10] overflow-hidden rounded-xl shadow-card ring-1 ring-cream-300"
                style={{ background: leadStory.gradient }}
              >
                {leadStory.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={leadStory.image}
                    alt={leadStory.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-indigo-950/90 via-indigo-950/25 to-transparent p-6 flex flex-col justify-end text-white">
                  <p className="text-xs font-medium text-turmeric-300">
                    {leadStory.state} · {leadStory.readTime}
                  </p>
                  <h3 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                    {leadStory.title}
                  </h3>
                  <p className="mt-1 text-xs text-indigo-100/90">{leadStory.byline}</p>
                </div>
              </Link>
            </Reveal>

            {/* Right column: 2 thumbnails + italic pull-quote */}
            <div className="flex flex-col justify-between gap-5">
              {sideStories.map((st, idx) => (
                <Reveal key={st.slug} delay={(idx + 1) * 80}>
                  <Link href={`/stories#${st.slug}`} className="group flex items-center gap-4">
                    <div
                      className="h-24 w-24 shrink-0 overflow-hidden rounded-lg shadow-sm ring-1 ring-cream-300 sm:h-28 sm:w-28"
                      style={{ background: st.gradient }}
                    >
                      {st.image && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={st.image}
                          alt={st.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-ink-500">
                        {st.state} · {st.readTime}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold leading-snug text-indigo-950 group-hover:text-teal-700">
                        {st.title}
                      </h3>
                    </div>
                  </Link>
                </Reveal>
              ))}

              <Reveal delay={220}>
                <blockquote className="border-l-[3px] border-rani-500 pl-4 font-display text-lg italic leading-snug text-indigo-950 sm:text-xl">
                  “We do not sell cloth. We sell the afternoon it took.”
                </blockquote>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* 6. THE PEOPLE BEHIND THE WORK (full-bleed Rani Pink band) */}
      <section className="bg-rani-500 py-16 text-white lg:py-20">
        <div className="container-wide">
          <Reveal>
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
              The people behind the work
            </h2>
            <p className="mt-1.5 text-sm text-rani-100">
              Short films of makers at work play when they reach the middle of your screen.
            </p>
          </Reveal>

          <div className="mt-10 grid grid-cols-2 gap-6 sm:grid-cols-4">
            {ARTISANS.map((a, i) => (
              <Reveal key={a.id} delay={i * 70} className="flex flex-col items-center text-center">
                <div
                  className="relative flex h-36 w-36 items-center justify-center overflow-hidden rounded-full shadow-lift ring-4 ring-white/85 sm:h-44 sm:w-44"
                  style={{ background: a.ringGradient }}
                >
                  {a.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={a.image} alt={a.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center p-4">
                      <span className="font-poster text-4xl text-white drop-shadow-sm">{a.initials}</span>
                      <span className="mt-1 rounded-full bg-indigo-950/65 px-2.5 py-0.5 text-[10px] font-medium text-white">
                        Portrait at work
                      </span>
                    </div>
                  )}
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-white">{a.name}</h3>
                <p className="text-xs text-rani-100">{a.craft}</p>
                <Link
                  href={`/artisans#${a.id}`}
                  className="mt-3 rounded-lg bg-rani-700/80 px-3.5 py-1.5 text-xs font-semibold text-white ring-1 ring-white/25 transition hover:bg-indigo-950"
                >
                  {a.actionLabel}
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 7. HOW THE PAGE MOVES (dark indigo scroll choreography strip) */}
      <section className="bg-indigo-950 py-16 text-white">
        <div className="container-wide">
          <Reveal>
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
              How the page moves
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-indigo-200">
              Motion only happens when it explains something. Between sections, a colour curtain wipes in the next section&apos;s colour. If someone prefers reduced motion, everything appears instantly.
            </p>
          </Reveal>

          <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { pct: '0%', title: 'Arrive', desc: 'The headline rises line by line; the arch photos part like curtains.' },
              { pct: '18%', title: 'The map wakes', desc: 'States draw in across India, then the dots bloom by colour. The map stays pinned.' },
              { pct: '38%', title: 'Zoom to your place', desc: 'Still pinned, the view moves from India to your state to the 10 km around you.' },
              { pct: '60%', title: 'States and stories', desc: 'Arch cards rise one after another. Story photos reveal with a wipe and settle slower than the text.' },
              { pct: '85%', title: 'Artisans', desc: 'Each maker’s film plays only when centred, and pauses as you scroll past.' },
            ].map((step) => (
              <div key={step.pct} className="border-t border-white/20 pt-4">
                <span className="inline-flex h-2 w-2 rounded-full bg-turmeric-400" aria-hidden />
                <p className="mt-2 font-poster text-xl text-turmeric-400">{step.pct}</p>
                <h3 className="mt-1 font-display text-base font-bold text-white">{step.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-indigo-200/90">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. HOW A PLACE EARNS ITS TICK (verification standards band) */}
      <section className="bg-cream-50 py-16 lg:py-20">
        <div className="container-wide grid items-start gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal>
            <h2 className="font-display text-3xl font-bold leading-tight text-indigo-950 sm:text-4xl">
              How a place earns its tick
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-700">
              A person from our team checks five things before the teal tick appears. Owners can never tick themselves.
            </p>
            <div className="mt-5 inline-flex items-center gap-2.5 rounded-full bg-teal-50 px-3.5 py-2 text-sm font-semibold text-teal-700 ring-1 ring-teal-200">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-500 text-white">
                <ShieldCheck className="h-4 w-4" aria-hidden />
              </span>
              Verified by LocalRoots
            </div>
          </Reveal>

          <Reveal delay={90}>
            <ul className="divide-y divide-cream-300 border-t border-cream-300">
              {[
                { t: 'Registration', d: 'The licence or GST number is checked against the document.' },
                { t: 'Location', d: 'The address and the map pin match the real street.' },
                { t: 'Contact', d: 'The phone number and website belong to the business.' },
                { t: 'Photos', d: 'Pictures are of the real place, not stock or copied.' },
                { t: 'Claims', d: 'The description says nothing misleading.' },
              ].map((item) => (
                <li key={item.t} className="grid gap-1 py-4 sm:grid-cols-[12rem_1fr] sm:items-baseline">
                  <span className="flex items-center gap-2.5 font-display text-base font-bold text-indigo-950">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-500 text-white">
                      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M3 8.5l3 3 7-7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    {item.t}
                  </span>
                  <span className="text-sm text-ink-700">{item.d}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* 9. FULL-BLEED TURMERIC CTA BAND */}
      <section className="bg-turmeric-400 py-10 text-indigo-950">
        <div className="container-wide flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold text-indigo-950 sm:text-3xl">
              Run a business here?
            </h2>
            <p className="mt-1 text-sm text-indigo-950/85">
              List it free for one month. We will help you get found.
            </p>
          </div>
          <Link href="/register?vendor=1" className="btn-indigo px-6 py-3">
            List your business
          </Link>
        </div>
      </section>
    </div>
  );
}
