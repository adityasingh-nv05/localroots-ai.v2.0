'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import type { BusinessCard as Biz } from '@/lib/types';
import { MAP_CATEGORIES } from '@/lib/categories';
import { ALL_INDIA_STATES, getStateMeta } from '@/lib/india-geo';
import { toQuery } from '@/lib/format';
import type { MapDotPlace } from '@/lib/showcase';
import { SignboardCard } from './SignboardCard';
import { IndiaMap } from './IndiaMap';

export function ExploreWorkbench({
  initialResults,
  mapPlaces,
  initialQuery,
  initialCategories,
  initialStateCode,
  initialRadius,
  initialSort,
  initialVerifiedOnly,
  isLiveData,
}: {
  initialResults: Biz[];
  mapPlaces: MapDotPlace[];
  initialQuery: string;
  initialCategories: string[];
  initialStateCode: string;
  initialRadius: string;
  initialSort: string;
  initialVerifiedOnly: boolean;
  isLiveData: boolean;
}) {
  const router = useRouter();
  const [selectedCats, setSelectedCats] = useState<string[]>(initialCategories);
  const [stateCode, setStateCode] = useState(initialStateCode || 'KA');
  const [radiusKm, setRadiusKm] = useState(initialRadius || '10');
  const [sort, setSort] = useState(initialSort || 'relevance');
  const [verifiedOnly, setVerifiedOnly] = useState(initialVerifiedOnly);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [showAllIndia, setShowAllIndia] = useState(false);

  const stateMeta = getStateMeta(stateCode);

  const pushFilters = (next: {
    cats?: string[];
    st?: string;
    rad?: string;
    srt?: string;
    ver?: boolean;
  }) => {
    const cats = next.cats ?? selectedCats;
    const st = next.st ?? stateCode;
    const rad = next.rad ?? radiusKm;
    const srt = next.srt ?? sort;
    const ver = next.ver ?? verifiedOnly;
    if (isLiveData) {
      router.push(
        `/explore${toQuery({
          q: initialQuery || undefined,
          categories: cats.length ? cats.join(',') : undefined,
          stateCode: st !== 'ALL' ? st : undefined,
          radiusKm: rad || undefined,
          sort: srt !== 'relevance' ? srt : undefined,
          verifiedOnly: ver ? 'true' : undefined,
        })}`,
      );
    }
  };

  const toggleCategory = (slug: string) => {
    const next = selectedCats.includes(slug)
      ? selectedCats.filter((c) => c !== slug)
      : [...selectedCats, slug];
    setSelectedCats(next);
    pushFilters({ cats: next });
  };

  const visibleResults = useMemo(() => {
    let list = [...initialResults];
    if (selectedCats.length > 0 && !isLiveData) {
      const set = new Set(selectedCats);
      list = list.filter((b) => set.has(b.category_slug));
    }
    if (verifiedOnly && !isLiveData) {
      list = list.filter((b) => b.is_verified);
    }
    if (sort === 'rating') list.sort((a, b) => b.rating_avg - a.rating_avg);
    if (sort === 'distance') list.sort((a, b) => (a.distance_km ?? 999) - (b.distance_km ?? 999));
    return list;
  }, [initialResults, selectedCats, verifiedOnly, sort, isLiveData]);

  return (
    <div className="container-wide py-8 lg:py-10">
      {/* Breadcrumb with Kannada */}
      <nav aria-label="Breadcrumb" className="text-xs text-ink-500">
        <Link href="/" className="hover:text-indigo-950">India</Link>
        <span className="mx-1.5">/</span>
        <Link href={`/states/${stateMeta.code.toLowerCase()}`} className="hover:text-indigo-950">
          {stateMeta.name}
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-indigo-950 font-medium">Bengaluru</span>
        <span className="font-kn ml-3 text-ink-500">ಭಾರತ / {stateMeta.localName} / ಬೆಂಗಳೂರು</span>
      </nav>

      {/* Title block */}
      <div className="mt-3">
        <h1 className="font-display text-4xl font-bold leading-tight text-indigo-950 sm:text-5xl">
          Places near {stateCode === 'KA' ? 'Bengaluru' : stateMeta.name}
        </h1>
        {stateCode === 'KA' && (
          <p className="font-kn-serif mt-1 text-2xl font-medium text-indigo-900">
            ಬೆಂಗಳೂರಿನ ಹತ್ತಿರದ ಸ್ಥಳಗಳು
          </p>
        )}
        <p className="mt-2 text-sm text-ink-700">
          {visibleResults.length} {visibleResults.length === 1 ? 'place' : 'places'} within {radiusKm} km, nearest first.{' '}
          <Link href="/map" className="font-bold text-indigo-950 underline decoration-turmeric-400 decoration-2 underline-offset-4 hover:text-teal-700">
            Change location
          </Link>
          {stateCode === 'KA' && (
            <span className="font-kn ml-2 text-xs text-ink-500">
              {radiusKm} ಕಿ.ಮೀ ಒಳಗೆ {visibleResults.length} ಸ್ಥಳಗಳು, ಹತ್ತಿರದವು ಮೊದಲು
            </span>
          )}
        </p>
      </div>

      {/* Horizontal multi-category filter chips */}
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        {MAP_CATEGORIES.map((c) => {
          const active = selectedCats.includes(c.slug);
          return (
            <button
              key={c.slug}
              type="button"
              aria-pressed={active}
              onClick={() => toggleCategory(c.slug)}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? 'border-indigo-950 bg-indigo-950 text-white shadow-sm'
                  : 'border-cream-400 bg-white text-indigo-950 hover:border-indigo-900/40 hover:bg-cream-50'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full ring-1 ring-black/15"
                style={{ backgroundColor: c.color }}
                aria-hidden
              />
              <span>{c.label}</span>
              <span className={`font-kn text-[11px] font-normal ${active ? 'text-indigo-200' : 'text-ink-500'}`}>
                {c.kannada}
              </span>
            </button>
          );
        })}
      </div>

      {/* Dropdown bar + Verified toggle */}
      <div className="mt-4 flex flex-wrap items-center gap-3 pb-2">
        <select
          aria-label="State"
          value={stateCode}
          onChange={(e) => {
            setStateCode(e.target.value);
            pushFilters({ st: e.target.value });
          }}
          className="rounded-lg border border-cream-400 bg-white px-3 py-2 text-xs font-semibold text-indigo-950 focus:border-indigo-700"
        >
          {ALL_INDIA_STATES.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name} {s.code === 'KA' ? 'ಕರ್ನಾಟಕ' : ''}
            </option>
          ))}
        </select>

        <select
          aria-label="Distance"
          value={radiusKm}
          onChange={(e) => {
            setRadiusKm(e.target.value);
            pushFilters({ rad: e.target.value });
          }}
          className="rounded-lg border border-cream-400 bg-white px-3 py-2 text-xs font-semibold text-indigo-950 focus:border-indigo-700"
        >
          {['5', '10', '25', '50'].map((r) => (
            <option key={r} value={r}>
              Within {r} km ({r} ಕಿ.ಮೀ ಒಳಗೆ)
            </option>
          ))}
        </select>

        <select
          aria-label="Sort by"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            pushFilters({ srt: e.target.value });
          }}
          className="rounded-lg border border-cream-400 bg-white px-3 py-2 text-xs font-semibold text-indigo-950 focus:border-indigo-700"
        >
          <option value="relevance">Best match</option>
          <option value="distance">Nearest first</option>
          <option value="rating">Top rated</option>
        </select>

        <label className="ml-1 inline-flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-indigo-950">
          <button
            type="button"
            role="switch"
            aria-checked={verifiedOnly}
            onClick={() => {
              const v = !verifiedOnly;
              setVerifiedOnly(v);
              pushFilters({ ver: v });
            }}
            className={`relative h-6 w-11 rounded-full transition ${
              verifiedOnly ? 'bg-teal-500' : 'bg-cream-400'
            }`}
          >
            <span
              className={`block h-[18px] w-[18px] rounded-full bg-white shadow transition-transform ${
                verifiedOnly ? 'translate-x-[23px]' : 'translate-x-[3px]'
              }`}
            />
          </button>
          <span>Verified only</span>
          <span className="font-kn font-normal text-ink-500">ಪರಿಶೀಲಿತ ಮಾತ್ರ</span>
        </label>

        {selectedCats.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setSelectedCats([]);
              setVerifiedOnly(false);
              pushFilters({ cats: [], ver: false });
            }}
            className="text-xs font-semibold text-madder-600 hover:underline"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Main 2-column layout: Signboard list + sticky Karnataka map */}
      <div className="mt-6 grid items-start gap-7 lg:grid-cols-[1.25fr_0.9fr]">
        <div className="space-y-4">
          {visibleResults.length === 0 ? (
            <div className="rounded-xl border border-cream-300 bg-white p-10 text-center">
              <h2 className="font-display text-2xl font-bold text-indigo-950">No places match these filters yet</h2>
              <p className="mt-1 text-sm text-ink-500">Try clearing a category or widening your distance.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCats([]);
                  setVerifiedOnly(false);
                }}
                className="btn-turmeric mt-4"
              >
                Show all places
              </button>
            </div>
          ) : (
            visibleResults.map((b) => (
              <SignboardCard key={b.id} b={b} onHover={setHoveredSlug} />
            ))
          )}

          {/* Pagination footer matching mockup */}
          <div className="flex items-center justify-between pt-4">
            <span className="btn-outline cursor-default opacity-60">Previous</span>
            <span className="text-xs text-ink-500">
              Page 1 of {Math.max(1, Math.ceil(visibleResults.length / 6))}
            </span>
            <Link href="/map" className="btn-indigo px-5 py-2">
              Open full map
            </Link>
          </div>
        </div>

        {/* Sticky indigo Karnataka map panel */}
        <aside className="rounded-2xl bg-indigo-950 p-5 text-white shadow-map lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-white">
              {showAllIndia ? 'All of India' : stateMeta.name}
              {!showAllIndia && stateMeta.localName && (
                <span className="font-kn-serif ml-2 text-lg font-medium text-indigo-200">
                  {stateMeta.localName}
                </span>
              )}
            </h2>
            <button
              type="button"
              onClick={() => setShowAllIndia((v) => !v)}
              className="text-xs font-semibold text-turmeric-400 hover:underline"
            >
              {showAllIndia ? `Zoom to ${stateMeta.name}` : 'Show all India'}
            </button>
          </div>

          <div className="mt-4 h-[380px] overflow-hidden rounded-xl bg-indigo-900/40 p-2">
            <IndiaMap
              places={mapPlaces}
              activeCategories={selectedCats.length ? selectedCats : undefined}
              verifiedOnly={verifiedOnly}
              focusState={showAllIndia ? null : stateCode}
              selectedState={stateCode}
              hoveredPlaceId={hoveredSlug}
              showTooltip={false}
              showAttribution={false}
              compact
              onSelectState={(code) => {
                setStateCode(code);
                setShowAllIndia(false);
              }}
              onSelectPlace={(p) => {
                if (p.slug) router.push(`/business/${p.slug}`);
              }}
            />
          </div>

          <p className="mt-3 text-xs leading-relaxed text-indigo-200">
            Hover a place on the list and its dot lights up here. Click any dot to open its page.
          </p>
        </aside>
      </div>
    </div>
  );
}
