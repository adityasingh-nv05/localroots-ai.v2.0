'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { MAP_CATEGORIES, getCategoryMeta } from '@/lib/categories';
import { getStateMeta } from '@/lib/india-geo';
import type { MapDotPlace } from '@/lib/showcase';
import { IndiaMap } from './IndiaMap';
import { StreetMapInset } from './StreetMapInset';

export function IndiaMapExplorer({
  initialPlaces,
  initialCategory,
}: {
  initialPlaces: MapDotPlace[];
  initialCategory?: string;
}) {
  const [selectedState, setSelectedState] = useState('KA');
  const [activeCats, setActiveCats] = useState<string[]>(() =>
    initialCategory ? [initialCategory] : MAP_CATEGORIES.map((c) => c.slug),
  );
  const [distanceKm, setDistanceKm] = useState(10);
  const [verifiedOnly, setVerifiedOnly] = useState(false);

  const toggleCat = (slug: string) => {
    setActiveCats((prev) =>
      prev.includes(slug) ? (prev.length > 1 ? prev.filter((s) => s !== slug) : prev) : [...prev, slug],
    );
  };

  const stateMeta = getStateMeta(selectedState);

  const closestPlaces = useMemo(() => {
    const allowed = new Set(activeCats);
    const matching = initialPlaces.filter(
      (p) => allowed.has(p.categorySlug) && (!verifiedOnly || p.verified),
    );
    const inState = matching.filter((p) => p.stateCode === selectedState);
    return (inState.length >= 3 ? inState : matching).slice(0, 3);
  }, [initialPlaces, activeCats, verifiedOnly, selectedState]);

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-indigo-950 text-white">
      <div className="container-wide py-8 lg:py-10">
        {/* Main 3-column layout: Left filters | Center India map | Right State panel */}
        <div className="grid items-start gap-7 lg:grid-cols-[17.5rem_1fr_21rem]">
          {/* LEFT CONTROLS */}
          <aside className="space-y-6">
            <div>
              <h1 className="font-display text-4xl font-bold leading-none text-white sm:text-[2.75rem]">
                Around you
              </h1>
              <p className="font-kn-serif mt-2 text-2xl font-medium text-indigo-100">
                ನಿಮ್ಮ ಸುತ್ತಮುತ್ತ
              </p>
              <p className="mt-3 text-sm leading-relaxed text-indigo-200">
                Every dot is a place. Its colour tells you what kind.
              </p>
              <p className="font-kn mt-1 text-xs leading-relaxed text-indigo-300">
                ಪ್ರತಿ ಚುಕ್ಕೆ ಒಂದು ಸ್ಥಳ. ಬಣ್ಣವು ಅದರ ಪ್ರಕಾರವನ್ನು ತಿಳಿಸುತ್ತದೆ.
              </p>
            </div>

            {/* Your location pill */}
            <div className="rounded-xl border border-white/15 bg-indigo-900/70 p-3.5">
              <p className="text-[11px] font-medium text-indigo-300">Your location</p>
              <p className="mt-0.5 text-sm font-semibold text-white">
                Bengaluru, within {distanceKm} km
              </p>
              <p className="font-kn mt-0.5 text-xs text-indigo-300">
                ಬೆಂಗಳೂರು, {distanceKm} ಕಿ.ಮೀ ಒಳಗೆ
              </p>
            </div>

            {/* Category toggle list */}
            <div>
              <h2 className="font-display text-base font-bold text-white">Kinds of place</h2>
              <p className="font-kn text-xs text-indigo-300">ಸ್ಥಳಗಳ ಪ್ರಕಾರಗಳು</p>
              <ul className="mt-3 space-y-2.5">
                {MAP_CATEGORIES.map((c) => {
                  const on = activeCats.includes(c.slug);
                  return (
                    <li key={c.slug} className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleCat(c.slug)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <span
                          className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white/20"
                          style={{ backgroundColor: c.color, opacity: on ? 1 : 0.35 }}
                          aria-hidden
                        />
                        <span className="min-w-0 flex-1">
                          <span className={`block text-sm font-medium leading-tight ${on ? 'text-white' : 'text-indigo-300/70'}`}>
                            {c.label}
                          </span>
                          <span className="font-kn block text-[11px] text-indigo-300/80">
                            {c.kannada}
                          </span>
                        </span>
                        <span className="text-xs font-medium text-indigo-300">{c.defaultCount}</span>
                      </button>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={on}
                        aria-label={`Toggle ${c.label}`}
                        onClick={() => toggleCat(c.slug)}
                        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                          on ? 'bg-teal-500' : 'bg-indigo-800 ring-1 ring-white/20'
                        }`}
                      >
                        <span
                          className={`block h-[18px] w-[18px] rounded-full bg-white shadow transition-transform ${
                            on ? 'translate-x-[23px]' : 'translate-x-[3px]'
                          }`}
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Distance slider */}
            <div className="border-t border-white/10 pt-5">
              <div className="flex items-baseline justify-between">
                <label htmlFor="map-dist" className="font-display text-sm font-bold text-white">
                  Distance <span className="font-kn ml-1 text-xs font-normal text-indigo-300">ದೂರ</span>
                </label>
                <span className="text-xs font-semibold text-turmeric-400">{distanceKm} km</span>
              </div>
              <input
                id="map-dist"
                type="range"
                min={1}
                max={50}
                value={distanceKm}
                onChange={(e) => setDistanceKm(Number(e.target.value))}
                className="mt-2.5 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-indigo-800 accent-turmeric-400"
              />
              <div className="mt-1 flex justify-between text-[11px] text-indigo-300">
                <span>1 km</span>
                <span>25 km</span>
                <span>50 km</span>
              </div>
            </div>

            {/* Verified only toggle */}
            <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-4">
              <div>
                <p className="text-xs font-semibold text-white">Verified places only</p>
                <p className="font-kn text-[11px] text-indigo-300">ಪರಿಶೀಲಿತ ಸ್ಥಳಗಳು ಮಾತ್ರ</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={verifiedOnly}
                aria-label="Verified places only"
                onClick={() => setVerifiedOnly((v) => !v)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                  verifiedOnly ? 'bg-teal-500' : 'bg-indigo-800 ring-1 ring-white/25'
                }`}
              >
                <span
                  className={`block h-[18px] w-[18px] rounded-full bg-white shadow transition-transform ${
                    verifiedOnly ? 'translate-x-[23px]' : 'translate-x-[3px]'
                  }`}
                />
              </button>
            </div>
          </aside>

          {/* CENTER INDIA MAP */}
          <div className="relative mx-auto w-full max-w-[600px] lg:pt-4">
            <IndiaMap
              places={initialPlaces}
              activeCategories={activeCats}
              verifiedOnly={verifiedOnly}
              selectedState={selectedState}
              onSelectState={(code) => setSelectedState(code)}
              onSelectPlace={(p) => {
                if (p.slug) window.location.href = `/business/${p.slug}`;
                else setSelectedState(p.stateCode);
              }}
            />
          </div>

          {/* RIGHT STATE CARD (cream editorial panel) */}
          <aside className="rounded-2xl bg-cream-50 p-5 text-indigo-950 shadow-map ring-1 ring-cream-300">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-3xl font-bold leading-none text-indigo-950">
                {stateMeta.name}
              </h2>
              <span className="font-kn-serif text-lg font-semibold text-indigo-900">
                {stateMeta.localName}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 border-b border-cream-300 pb-4">
              <div>
                <p className="font-poster text-2xl leading-none text-indigo-950">
                  {stateMeta.placesCount.toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-[11px] text-ink-500">places</p>
                <p className="font-kn text-[10px] text-ink-500">ಸ್ಥಳಗಳು</p>
              </div>
              <div>
                <p className="font-poster text-2xl leading-none text-indigo-950">
                  {stateMeta.artisansCount}
                </p>
                <p className="mt-1 text-[11px] text-ink-500">artisans</p>
                <p className="font-kn text-[10px] text-ink-500">ಕುಶಲಕರ್ಮಿಗಳು</p>
              </div>
              <div>
                <p className="font-poster text-2xl leading-none text-indigo-950">
                  {stateMeta.storiesCount}
                </p>
                <p className="mt-1 text-[11px] text-ink-500">stories</p>
                <p className="font-kn text-[10px] text-ink-500">ಕಥೆಗಳು</p>
              </div>
            </div>

            {/* State photo slot */}
            <div
              className="relative mt-4 aspect-[16/9] overflow-hidden rounded-xl shadow-sm ring-1 ring-cream-300"
              style={{ background: stateMeta.gradient }}
            >
              {stateMeta.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={stateMeta.image}
                  alt={`${stateMeta.name} landscape`}
                  className="h-full w-full object-cover"
                />
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-indigo-950/85 via-indigo-950/30 to-transparent p-3 text-white">
                <p className="text-[11px] font-medium leading-tight">{stateMeta.photoBrief}</p>
              </div>
            </div>

            {/* Category distribution strip */}
            <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-cream-200">
              {MAP_CATEGORIES.map((c, idx) => (
                <span
                  key={c.slug}
                  style={{
                    backgroundColor: c.color,
                    width: `${[21, 15, 13, 12, 19, 8, 7, 5][idx]}%`,
                  }}
                />
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-ink-500">{stateMeta.topCategoriesLabel}</p>

            {/* Closest to you list */}
            <div className="mt-5">
              <h3 className="font-display text-base font-bold text-indigo-950">Closest to you</h3>
              <p className="font-kn text-xs text-ink-500">ನಿಮಗೆ ಹತ್ತಿರದ</p>
              <ul className="mt-3 space-y-2.5">
                {closestPlaces.map((p) => {
                  const cat = getCategoryMeta(p.categorySlug);
                  const href = p.slug ? `/business/${p.slug}` : `/explore?stateCode=${p.stateCode}`;
                  return (
                    <li key={p.id}>
                      <Link
                        href={href}
                        className="flex items-center justify-between gap-3 rounded-lg border-l-[3.5px] bg-white px-3 py-2 shadow-sm ring-1 ring-cream-200 transition hover:bg-cream-100"
                        style={{ borderLeftColor: cat.color }}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-indigo-950">{p.name}</p>
                          <p className="text-[11px] text-ink-500">
                            {cat.label}, {p.distanceKm != null ? `${p.distanceKm} km` : p.city}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-indigo-950">
                          {p.rating.toFixed(1)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            <Link
              href={`/states/${stateMeta.code.toLowerCase()}`}
              className="btn-turmeric mt-5 w-full py-3"
            >
              <span>Open {stateMeta.name}</span>
              <span className="font-kn text-xs font-bold">{stateMeta.localName} ತೆರೆಯಿರಿ</span>
            </Link>
          </aside>
        </div>

        {/* BOTTOM 3-STEP SCROLL ZOOM STORYBOARD (matches mockup!) */}
        <div className="mt-12 grid gap-5 border-t border-white/10 pt-8 md:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-indigo-900/45 p-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-white">All of India</h3>
              <span className="text-xs font-bold text-turmeric-400">Scroll 0%</span>
            </div>
            <div className="mt-3 h-44 overflow-hidden rounded-lg bg-indigo-950 p-2">
              <IndiaMap
                places={initialPlaces}
                activeCategories={activeCats}
                selectedState={selectedState}
                showTooltip={false}
                showAttribution={false}
                compact
              />
            </div>
            <p className="mt-2.5 text-xs text-indigo-200">
              States draw in one by one, then the dots bloom by colour.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-indigo-900/45 p-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-white">Into {stateMeta.name}</h3>
              <span className="text-xs font-bold text-turmeric-400">Scroll 45%</span>
            </div>
            <div className="mt-3 h-44 overflow-hidden rounded-lg bg-indigo-950 p-2">
              <IndiaMap
                places={initialPlaces}
                activeCategories={activeCats}
                focusState={selectedState}
                showTooltip={false}
                showAttribution={false}
                compact
              />
            </div>
            <p className="mt-2.5 text-xs text-indigo-200">
              The map stays pinned and moves in. Other states fade back.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-indigo-900/45 p-4">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-lg font-bold leading-snug text-white">The {distanceKm} km around you</h3>
              <span className="shrink-0 whitespace-nowrap text-xs font-bold text-turmeric-400">Scroll 80%</span>
            </div>
            <div className="mt-3">
              <StreetMapInset dark heightClass="h-44" label={`Street level within ${distanceKm} km`} />
            </div>
            <p className="mt-2.5 text-xs text-indigo-200">
              Street level. Dots become places you can tap.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
