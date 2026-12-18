'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Crosshair, SlidersHorizontal } from 'lucide-react';
import type { Category } from '@/lib/types';
import { toQuery } from '@/lib/format';
import { GeoSelect, emptyGeo, type GeoValue } from './GeoSelect';

export interface FilterValues {
  q: string; category: string; pincode: string; verifiedOnly: boolean; minRating: string; sort: string;
  geo: GeoValue; lat: string; lng: string; radiusKm: string;
}

export function ExploreFilters({ categories, initial }: { categories: Category[]; initial: FilterValues }) {
  const router = useRouter();
  const [f, setF] = useState<FilterValues>(initial);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const set = <K extends keyof FilterValues>(k: K, v: FilterValues[K]) => setF((p) => ({ ...p, [k]: v }));
  const hasPoint = f.lat !== '' && f.lng !== '';

  const apply = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (f.pincode && !/^[1-9][0-9]{5}$/.test(f.pincode)) return setMsg('PIN code must be 6 digits.');
    setMsg('');
    router.push(`/explore${toQuery({
      q: f.q.trim(), category: f.category, pincode: f.pincode, verifiedOnly: f.verifiedOnly ? 'true' : '', minRating: f.minRating,
      sort: f.sort === 'relevance' ? '' : f.sort, stateId: f.geo.stateId, districtId: f.geo.districtId, cityId: f.geo.cityId, localityId: f.geo.localityId,
      lat: f.lat, lng: f.lng, radiusKm: hasPoint ? f.radiusKm : '',
    })}`);
    setOpen(false);
  };
  const nearMe = () => {
    if (!navigator.geolocation) return setMsg('Your browser does not support location.');
    navigator.geolocation.getCurrentPosition(
      (p) => setF((prev) => ({ ...prev, lat: p.coords.latitude.toFixed(5), lng: p.coords.longitude.toFixed(5), radiusKm: prev.radiusKm || '10', sort: 'distance' })),
      () => setMsg('We could not get your location.'), { timeout: 10000 });
  };

  return (
    <form onSubmit={apply} aria-label="Filters" className="card p-4">
      <button type="button" className="btn-outline w-full md:hidden" aria-expanded={open} onClick={() => setOpen(!open)}><SlidersHorizontal className="h-4 w-4" aria-hidden /> Filters</button>
      <div className={`${open ? 'mt-4 block' : 'hidden'} space-y-4 md:mt-0 md:block`}>
        <div><label htmlFor="f-q" className="label">Search</label><input id="f-q" className="input" value={f.q} maxLength={100} placeholder="Name, product, street…" onChange={(e) => set('q', e.target.value)} /></div>
        <div><label htmlFor="f-cat" className="label">Category</label>
          <select id="f-cat" className="input" value={f.category} onChange={(e) => set('category', e.target.value)}>
            <option value="">All categories</option>{categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
          </select></div>
        <fieldset><legend className="label">Place</legend>
          <div className="[&>div]:grid-cols-1"><GeoSelect idPrefix="flt" value={f.geo} onChange={(g) => set('geo', g)} /></div></fieldset>
        <div><label htmlFor="f-pin" className="label">PIN code</label><input id="f-pin" className="input" inputMode="numeric" maxLength={6} placeholder="e.g. 560038" value={f.pincode} onChange={(e) => set('pincode', e.target.value.replace(/\D/g, ''))} /></div>
        <div className="space-y-2">
          <button type="button" className="btn-outline w-full" onClick={nearMe}><Crosshair className="h-4 w-4" aria-hidden /> Near me</button>
          {hasPoint && (
            <div className="flex items-center gap-2 text-sm">
              <label htmlFor="f-rad" className="shrink-0">Within</label>
              <select id="f-rad" className="input" value={f.radiusKm} onChange={(e) => set('radiusKm', e.target.value)}>{['2', '5', '10', '25', '50'].map((r) => <option key={r} value={r}>{r} km</option>)}</select>
              <button type="button" className="text-xs font-medium text-red-700 hover:underline" onClick={() => setF((p) => ({ ...p, lat: '', lng: '', radiusKm: '', sort: p.sort === 'distance' ? 'relevance' : p.sort }))}>Clear</button>
            </div>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><label htmlFor="f-rating" className="label">Min. rating</label>
            <select id="f-rating" className="input" value={f.minRating} onChange={(e) => set('minRating', e.target.value)}><option value="">Any</option><option value="3">3+ ★</option><option value="4">4+ ★</option><option value="4.5">4.5+ ★</option></select></div>
          <div><label htmlFor="f-sort" className="label">Sort by</label>
            <select id="f-sort" className="input" value={f.sort} onChange={(e) => set('sort', e.target.value)}>
              <option value="relevance">Best match</option><option value="rating">Top rated</option><option value="newest">Newest</option>{hasPoint && <option value="distance">Nearest</option>}
            </select></div>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={f.verifiedOnly} onChange={(e) => set('verifiedOnly', e.target.checked)} /> Verified businesses only</label>
        {msg && <p className="text-sm text-red-700" role="alert">{msg}</p>}
        <div className="flex gap-2"><button className="btn-primary flex-1" type="submit">Apply filters</button>
          <button type="button" className="btn-ghost" onClick={() => { setF({ ...initial, q: '', category: '', pincode: '', verifiedOnly: false, minRating: '', sort: 'relevance', geo: emptyGeo, lat: '', lng: '', radiusKm: '' }); router.push('/explore'); }}>Reset</button></div>
      </div>
    </form>
  );
}
