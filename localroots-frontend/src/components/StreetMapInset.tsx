import { getCategoryMeta } from '@/lib/categories';

/** Styled editorial street-grid inset map (matches Business page & Admin review mockups). */
export function StreetMapInset({
  categorySlug = 'food-restaurants',
  label,
  dark = false,
  heightClass = 'h-48',
}: {
  categorySlug?: string;
  label?: string;
  dark?: boolean;
  heightClass?: string;
}) {
  const cat = getCategoryMeta(categorySlug);
  const bg = dark ? '#11163b' : '#f2ede1';
  const park = dark ? '#17383e' : '#d9e8dc';
  const road = dark ? '#2a306b' : '#ffffff';
  const ring = '#e5990e';

  return (
    <div className={`relative w-full overflow-hidden rounded-xl ${heightClass} ${dark ? 'ring-1 ring-white/15' : 'ring-1 ring-cream-300'}`}>
      <svg viewBox="0 0 400 220" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-label={label ?? 'Neighborhood map'}>
        <rect width="400" height="220" fill={bg} />
        {/* Parks / water shapes */}
        <path d="M 300 0 Q 320 60 390 70 L 400 0 Z" fill={park} />
        <path d="M 0 185 Q 90 155 150 220 L 0 220 Z" fill={dark ? '#172957' : '#d5e6ee'} />
        {/* Arterial street grid */}
        <g stroke={road} strokeWidth="9" strokeLinecap="round" opacity={dark ? 0.85 : 0.95}>
          <line x1="-10" y1="68" x2="410" y2="122" />
          <line x1="-10" y1="158" x2="410" y2="92" />
          <line x1="92" y1="-10" x2="128" y2="230" />
          <line x1="258" y1="-10" x2="218" y2="230" />
          <line x1="330" y1="-10" x2="352" y2="230" />
        </g>
        <g stroke={road} strokeWidth="4" opacity={dark ? 0.45 : 0.6}>
          <line x1="-10" y1="32" x2="410" y2="54" />
          <line x1="176" y1="-10" x2="162" y2="230" />
        </g>

        {/* Dashed distance ring */}
        <circle cx="200" cy="110" r="68" fill="none" stroke={ring} strokeWidth="1.6" strokeDasharray="5 5" opacity="0.85" />
        <circle cx="200" cy="110" r="98" fill="none" stroke={ring} strokeWidth="1" strokeDasharray="3 6" opacity="0.38" />

        {/* Nearby category dots */}
        <circle cx="110" cy="86" r="5" fill="#df2f7e" stroke="#fff" strokeWidth="1.5" />
        <circle cx="144" cy="48" r="4.5" fill="#10b4ad" stroke="#fff" strokeWidth="1.5" />
        <circle cx="236" cy="54" r="5" fill="#20a058" stroke="#fff" strokeWidth="1.5" />
        <circle cx="288" cy="76" r="5" fill="#5f6df4" stroke="#fff" strokeWidth="1.5" />
        <circle cx="292" cy="148" r="4.5" fill="#f0a61a" stroke="#fff" strokeWidth="1.5" />
        <circle cx="152" cy="148" r="5" fill="#8f63e8" stroke="#fff" strokeWidth="1.5" />

        {/* Primary pulsing target pin */}
        <g transform="translate(200, 110)">
          <circle r="22" fill={dark ? '#f0ab1d' : cat.color} fillOpacity="0.22" className="lr-pulse-ring" />
          <circle r="13" fill="#ffffff" fillOpacity="0.92" />
          <circle r="8" fill={dark ? '#f0ab1d' : cat.color} />
        </g>
      </svg>
    </div>
  );
}
