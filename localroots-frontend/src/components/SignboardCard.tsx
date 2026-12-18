'use client';
import Link from 'next/link';
import { ShieldCheck, Star } from 'lucide-react';
import type { BusinessCard as Biz } from '@/lib/types';
import { getCategoryMeta } from '@/lib/categories';
import { km } from '@/lib/format';

export function SignboardCard({
  b,
  compact = false,
  onHover,
}: {
  b: Biz;
  compact?: boolean;
  onHover?: (id: string | null) => void;
}) {
  const cat = getCategoryMeta(b.category_slug);
  const bgStyle = b.placeholder_gradient ?? `linear-gradient(145deg, ${cat.color}cc 0%, ${cat.color} 100%)`;

  return (
    <Link
      href={`/business/${b.slug}`}
      onMouseEnter={() => onHover?.(b.slug)}
      onMouseLeave={() => onHover?.(null)}
      className="group relative flex overflow-hidden rounded-xl border border-indigo-900/12 bg-cream-50 shadow-signboard transition duration-200 hover:-translate-y-0.5 hover:shadow-lift"
      style={{ borderTopWidth: '5px', borderTopColor: cat.color }}
    >
      {/* Left shop photo square */}
      <div
        className={`relative shrink-0 overflow-hidden ${compact ? 'w-24 sm:w-28' : 'w-28 sm:w-36'}`}
        style={!b.cover_image ? { background: bgStyle } : undefined}
      >
        {b.cover_image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={b.cover_image}
            alt={b.name}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col justify-end p-3 text-white/95">
            <span className="font-poster text-3xl leading-none opacity-85">
              {b.name.charAt(0)}
            </span>
            <span className="mt-1 text-[10px] font-medium uppercase tracking-wide text-white/75">
              {cat.label}
            </span>
          </div>
        )}
      </div>

      {/* Main signboard content */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 p-3.5 sm:p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold leading-snug text-indigo-950 group-hover:text-teal-700 sm:text-lg">
              {b.name}
            </h3>
            {b.local_name && (
              <p className="font-kn text-xs text-ink-500 sm:text-[13px]">{b.local_name}</p>
            )}
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-700">
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/15"
                style={{ backgroundColor: cat.color }}
                aria-hidden
              />
              <span>
                {cat.label} in {b.locality || b.city}
              </span>
            </p>
            {(b.local_category || b.local_locality) && (
              <p className="font-kn mt-0.5 text-[11px] text-ink-500">
                {[b.local_category ?? cat.kannada, b.local_locality].filter(Boolean).join(', ')}
              </p>
            )}
          </div>

          {/* Right side: teal circular verified tick + rating + distance */}
          <div className="flex shrink-0 flex-col items-end gap-1.5">
            {b.is_verified && (
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-teal-500 text-white shadow-sm ring-2 ring-teal-100"
                title="Verified by LocalRoots"
              >
                <ShieldCheck className="h-[18px] w-[18px]" aria-hidden />
              </span>
            )}
            <div className="flex items-center gap-1 text-xs">
              <span className="hidden items-center sm:inline-flex" aria-hidden>
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star
                    key={i}
                    className={`h-3 w-3 ${
                      i <= Math.round(b.rating_avg) && b.rating_count > 0
                        ? 'fill-turmeric-400 text-turmeric-400'
                        : 'text-cream-400'
                    }`}
                  />
                ))}
              </span>
              <span className="font-semibold text-indigo-950">
                {b.rating_count > 0 ? b.rating_avg.toFixed(1) : 'New'}
              </span>
              {b.rating_count > 0 && (
                <span className="text-ink-500">({b.rating_count})</span>
              )}
            </div>
            {b.distance_km != null && (
              <span className="text-[11px] font-medium text-ink-500">
                {km(b.distance_km)}
              </span>
            )}
          </div>
        </div>

        {/* Open status */}
        <p className="text-xs font-semibold text-teal-600">
          {b.open_label ?? (b.is_verified ? 'Verified local place' : 'Local business')}
        </p>
      </div>
    </Link>
  );
}
