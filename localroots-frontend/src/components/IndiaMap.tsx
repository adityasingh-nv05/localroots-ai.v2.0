'use client';
import { useMemo, useState } from 'react';
import indiaData from '@svg-maps/india';
import { getCategoryMeta, MAP_CATEGORIES } from '@/lib/categories';
import { getStateMeta, projectToIndiaSvg, SVG_TO_ISO } from '@/lib/india-geo';
import type { MapDotPlace } from '@/lib/showcase';

interface IndiaMapProps {
  places: MapDotPlace[];
  activeCategories?: string[]; // slugs; if omitted all visible
  verifiedOnly?: boolean;
  selectedState?: string; // ISO uppercase e.g. 'KA'
  hoveredPlaceId?: string | null;
  focusState?: string | null; // zooms tightly to one state (e.g. Explore right panel)
  userLocation?: { lat: number; lng: number } | null;
  showTooltip?: boolean;
  showAttribution?: boolean;
  compact?: boolean;
  onSelectState?: (code: string) => void;
  onSelectPlace?: (place: MapDotPlace) => void;
  className?: string;
}

const DEFAULT_VB = { x: -12, y: -12, w: 636, h: 720 };

export function IndiaMap({
  places,
  activeCategories,
  verifiedOnly = false,
  selectedState = 'KA',
  hoveredPlaceId = null,
  focusState = null,
  userLocation = { lat: 12.9716, lng: 77.5946 },
  showTooltip = true,
  showAttribution = true,
  compact = false,
  onSelectState,
  onSelectPlace,
  className = '',
}: IndiaMapProps) {
  const [hoveredState, setHoveredState] = useState<string | null>(null);
  const [zoomScale, setZoomScale] = useState(1);

  const visiblePlaces = useMemo(() => {
    const allowed = activeCategories ? new Set(activeCategories) : null;
    return places.filter((p) => {
      if (allowed && !allowed.has(p.categorySlug)) return false;
      if (verifiedOnly && !p.verified) return false;
      if (focusState && p.stateCode !== focusState.toUpperCase()) return false;
      return true;
    });
  }, [places, activeCategories, verifiedOnly, focusState]);

  const countsByState = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of places) {
      map.set(p.stateCode, (map.get(p.stateCode) ?? 0) + 1);
    }
    return map;
  }, [places]);

  const viewBox = useMemo(() => {
    if (focusState) {
      const m = getStateMeta(focusState);
      const b = m.bboxSvg;
      const cx = b.x + b.w / 2;
      const cy = b.y + b.h / 2;
      const w = b.w / zoomScale;
      const h = b.h / zoomScale;
      return `${(cx - w / 2).toFixed(1)} ${(cy - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
    }
    const cx = DEFAULT_VB.x + DEFAULT_VB.w / 2;
    const cy = DEFAULT_VB.y + DEFAULT_VB.h / 2;
    const w = DEFAULT_VB.w / zoomScale;
    const h = DEFAULT_VB.h / zoomScale;
    return `${(cx - w / 2).toFixed(1)} ${(cy - h / 2).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
  }, [focusState, zoomScale]);

  const stateFill = (iso: string) => {
    const isFocus = focusState && iso === focusState.toUpperCase();
    const isHover = hoveredState === iso;
    const isSel = selectedState && iso === selectedState.toUpperCase();
    if (isHover) return '#676fd6';
    if (isFocus || isSel) return '#4b53b5';
    const live = countsByState.get(iso) ?? 0;
    const meta = getStateMeta(iso);
    const weight = Math.max(live * 30, meta.placesCount);
    if (weight >= 500) return '#3c439e';
    if (weight >= 350) return '#323889';
    if (weight >= 200) return '#282d73';
    return '#1f235c';
  };

  const tooltipIso = hoveredState ?? (showTooltip && !compact && !focusState ? 'RJ' : null);
  const tooltipMeta = tooltipIso ? getStateMeta(tooltipIso) : null;
  const userSvg = userLocation ? projectToIndiaSvg(userLocation.lat, userLocation.lng) : null;

  // Compute deterministic halo positions for subtle dense glow across India (like the mockup)
  const dotRadius = focusState ? 3.8 : 4.2;

  return (
    <div className={`relative select-none ${className}`}>
      <svg
        viewBox={viewBox}
        className="h-full w-full overflow-visible drop-shadow-[0_24px_45px_rgba(3,5,20,0.58)]"
        role="img"
        aria-label={focusState ? `Map of ${getStateMeta(focusState).name} with local places` : 'Interactive map of India showing local businesses coloured by category'}
      >
        <defs>
          <filter id="lr-map-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="lr-base-shadow" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="0" dy="10" stdDeviation="6" floodColor="#07091f" floodOpacity="0.85" />
          </filter>
        </defs>

        {/* Subtle raised 3D base offset */}
        <g transform="translate(0, 7)" opacity={focusState ? 0.55 : 0.72} pointerEvents="none">
          {indiaData.locations.map((loc) => {
            const iso = SVG_TO_ISO[loc.id] ?? loc.id.toUpperCase();
            if (focusState && iso !== focusState.toUpperCase()) return null;
            return <path key={`base-${loc.id}`} d={loc.path} fill="#0a0c2a" stroke="#0a0c2a" strokeWidth={1} />;
          })}
        </g>

        {/* All 36 state and UT boundaries */}
        <g>
          {indiaData.locations.map((loc) => {
            const iso = SVG_TO_ISO[loc.id] ?? loc.id.toUpperCase();
            const isDim = Boolean(focusState && iso !== focusState.toUpperCase());
            const isActive = hoveredState === iso || (!focusState && selectedState?.toUpperCase() === iso);
            return (
              <path
                key={loc.id}
                d={loc.path}
                fill={isDim ? '#141740' : stateFill(iso)}
                fillOpacity={isDim ? 0.25 : 1}
                stroke={isActive ? '#f0ab1d' : '#0f1238'}
                strokeWidth={isActive ? 1.8 : 0.9}
                strokeLinejoin="round"
                className="lr-state-path"
                onMouseEnter={() => !isDim && setHoveredState(iso)}
                onMouseLeave={() => setHoveredState(null)}
                onClick={() => !isDim && onSelectState?.(iso)}
                aria-label={loc.name}
              />
            );
          })}
        </g>

        {/* Subtle state labels on full India map */}
        {!focusState && !compact && (
          <g
            pointerEvents="none"
            fill="#e6e8f8"
            fillOpacity={0.72}
            stroke="#0b0e2e"
            strokeWidth="2.8"
            strokeLinejoin="round"
            style={{ paintOrder: 'stroke' }}
            fontSize="8.5"
            fontWeight="600"
            textAnchor="middle"
          >
            <text x="122" y="255">Rajasthan</text>
            <text x="242" y="246">Uttar Pradesh</text>
            <text x="210" y="340">Madhya Pradesh</text>
            <text x="72" y="352">Gujarat</text>
            <text x="180" y="438">Maharashtra</text>
            <text x="255" y="498">Andhra Pradesh</text>
            <text x="166" y="518">Karnataka</text>
            <text x="214" y="610">Tamil Nadu</text>
            <text x="305" y="342">Chhattisgarh</text>
            <text x="345" y="395">Odisha</text>
          </g>
        )}

        {/* Pulsing user location pin */}
        {userSvg && (!focusState || focusState.toUpperCase() === 'KA') && (
          <g transform={`translate(${userSvg[0]}, ${userSvg[1]})`} pointerEvents="none">
            <circle r={focusState ? 15 : 18} fill="#f0ab1d" fillOpacity={0.2} className="lr-pulse-ring" />
            <circle r={focusState ? 9 : 11} fill="#f0ab1d" fillOpacity={0.35} />
            <circle r={focusState ? 5.2 : 6} fill="#f0ab1d" stroke="#ffffff" strokeWidth={1.8} />
            <circle r={2} fill="#11143d" />
          </g>
        )}

        {/* Category-coloured glowing place dots */}
        <g>
          {visiblePlaces.map((p) => {
            const [x, y] = projectToIndiaSvg(p.lat, p.lng);
            const meta = getCategoryMeta(p.categorySlug);
            const isHovered = hoveredPlaceId === p.id || hoveredPlaceId === p.slug;
            return (
              <g
                key={p.id}
                transform={`translate(${x}, ${y})`}
                className="cursor-pointer transition-transform duration-150"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPlace?.(p);
                }}
              >
                <title>{`${p.name} · ${meta.label} · ${p.city}`}</title>
                <circle
                  r={isHovered ? dotRadius * 2.4 : dotRadius * 1.65}
                  fill={meta.color}
                  fillOpacity={isHovered ? 0.45 : 0.22}
                />
                <circle
                  r={isHovered ? dotRadius * 1.45 : dotRadius}
                  fill={meta.color}
                  stroke="#ffffff"
                  strokeWidth={isHovered ? 2.2 : 1.1}
                  filter={isHovered ? 'url(#lr-map-glow)' : undefined}
                />
              </g>
            );
          })}
        </g>
      </svg>

      {/* Floating editorial state tooltip (matches mockup) */}
      {showTooltip && tooltipMeta && !focusState && (
        <div
          className="pointer-events-auto absolute right-[6%] top-[4%] z-10 hidden w-64 rounded-xl bg-cream-50 p-4 text-indigo-950 shadow-lift ring-1 ring-cream-300 sm:block"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="font-display text-2xl font-bold leading-none text-indigo-950">
              {tooltipMeta.name}
            </h4>
            <span className="font-sans text-sm font-medium text-ink-500">
              {tooltipMeta.localName}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-ink-500">
            {tooltipMeta.placesCount.toLocaleString('en-IN')} places, {tooltipMeta.artisansCount} artisans, {tooltipMeta.storiesCount} stories
          </p>
          {/* Category distribution bar */}
          <div className="mt-2.5 flex h-2 w-full overflow-hidden rounded-full bg-cream-200">
            {MAP_CATEGORIES.map((c, idx) => (
              <span
                key={c.slug}
                style={{
                  backgroundColor: c.color,
                  width: `${[22, 14, 15, 18, 11, 8, 7, 5][idx]}%`,
                }}
              />
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-700">
            {tooltipMeta.leadCategory} leads with {tooltipMeta.leadShare}%
          </p>
          <button
            type="button"
            onClick={() => onSelectState?.(tooltipMeta.code)}
            className="mt-2 text-xs font-semibold text-teal-600 hover:underline"
          >
            Click to open the state
          </button>
        </div>
      )}

      {/* Subtle zoom & recenter controls (full map page) */}
      {!compact && !focusState && (
        <div className="absolute bottom-8 left-2 flex flex-col gap-1.5">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoomScale((z) => Math.min(2.6, +(z + 0.35).toFixed(2)))}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 bg-indigo-900/90 text-base font-bold text-white hover:bg-indigo-800"
          >
            +
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoomScale((z) => Math.max(1, +(z - 0.35).toFixed(2)))}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 bg-indigo-900/90 text-base font-bold text-white hover:bg-indigo-800"
          >
            −
          </button>
          <button
            type="button"
            aria-label="Center on Bengaluru"
            onClick={() => {
              setZoomScale(1);
              onSelectState?.('KA');
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-turmeric-400 text-indigo-950 shadow-sm hover:bg-turmeric-300"
          >
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="12" cy="12" r="7" />
              <circle cx="12" cy="12" r="2.2" fill="currentColor" />
            </svg>
          </button>
        </div>
      )}

      {showAttribution && (
        <p className="mt-2 text-[11px] leading-snug text-indigo-300/75">
          Boundaries are from an open dataset used for this preview. The live site will use the Survey of India outline.
        </p>
      )}
    </div>
  );
}
