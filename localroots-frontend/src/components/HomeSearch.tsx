'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Crosshair, Search } from 'lucide-react';
import type { Category } from '@/lib/types';
import { toQuery } from '@/lib/format';

export function HomeSearch({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [msg, setMsg] = useState('');

  const go = (e: React.FormEvent) => { e.preventDefault(); router.push(`/explore${toQuery({ q: q.trim(), category })}`); };
  const nearMe = () => {
    setMsg('');
    if (!navigator.geolocation) return setMsg('Your browser does not support location.');
    navigator.geolocation.getCurrentPosition(
      (p) => router.push(`/explore${toQuery({ q: q.trim(), category, lat: p.coords.latitude.toFixed(5), lng: p.coords.longitude.toFixed(5), radiusKm: 10, sort: 'distance' })}`),
      () => setMsg('We could not get your location. You can still search by place below.'),
      { timeout: 10000 },
    );
  };

  return (
    <form onSubmit={go} className="mx-auto mt-8 w-full max-w-3xl rounded-2xl bg-white p-3 shadow-card ring-1 ring-ink-100" role="search">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-ink-500" aria-hidden />
          <label htmlFor="home-q" className="sr-only">What are you looking for?</label>
          <input id="home-q" className="input pl-10" placeholder="Try “filter coffee”, “tailor”, “handloom”…" value={q} onChange={(e) => setQ(e.target.value)} maxLength={100} />
        </div>
        <label htmlFor="home-cat" className="sr-only">Category</label>
        <select id="home-cat" className="input sm:w-52" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <button className="btn-primary sm:px-6" type="submit">Search</button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 px-1">
        <button type="button" onClick={nearMe} className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline"><Crosshair className="h-4 w-4" aria-hidden /> Use my location</button>
        <span className="text-ink-300" aria-hidden>·</span>
        <button type="button" onClick={() => router.push('/explore')} className="text-sm font-medium text-brand-700 hover:underline">Browse everything</button>
        {msg && <span className="text-sm text-red-700" role="alert">{msg}</span>}
      </div>
    </form>
  );
}
