import Link from 'next/link';
import { MapPin, Store } from 'lucide-react';
import type { BusinessCard as Biz } from '@/lib/types';
import { km, placeLine } from '@/lib/format';
import { Stars } from './Stars';
import { VerifiedBadge } from './ui';

export function BusinessCard({ b }: { b: Biz }) {
  return (
    <Link href={`/business/${b.slug}`} className="card group flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[16/10] bg-brand-50">
        {b.cover_image
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={b.cover_image} alt={`${b.name} photo`} loading="lazy" className="h-full w-full object-cover" />
          : <div className="flex h-full items-center justify-center text-brand-300"><Store className="h-10 w-10" aria-hidden /></div>}
        {b.is_verified && <div className="absolute left-2 top-2"><VerifiedBadge small /></div>}
      </div>
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-brand-700">{b.category_name}</p>
        <h3 className="text-base group-hover:text-brand-700">{b.name}</h3>
        <Stars value={b.rating_avg} count={b.rating_count} />
        {b.short_description && <p className="line-clamp-2 text-sm text-ink-500">{b.short_description}</p>}
        <p className="mt-auto flex items-start gap-1 pt-2 text-xs text-ink-500">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>{placeLine(b)}{b.distance_km != null && <span className="font-medium text-ink-700"> · {km(b.distance_km)} away</span>}</span>
        </p>
      </div>
    </Link>
  );
}
