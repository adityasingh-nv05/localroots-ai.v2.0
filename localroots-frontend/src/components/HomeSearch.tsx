'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import { toQuery } from '@/lib/format';

export function HomeSearch() {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [locMsg, setLocMsg] = useState('');

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/explore${toQuery({ q: q.trim() })}`);
  };

  const detect = () => {
    if (!navigator.geolocation) {
      setLocMsg('Location unavailable in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        router.push(
          `/explore${toQuery({
            q: q.trim(),
            lat: p.coords.latitude.toFixed(5),
            lng: p.coords.longitude.toFixed(5),
            radiusKm: 10,
            sort: 'distance',
          })}`,
        );
      },
      () => setLocMsg('Using Bengaluru as your starting point.'),
      { timeout: 8000 },
    );
  };

  return (
    <div className="mt-7 max-w-xl">
      <form
        onSubmit={go}
        role="search"
        className="flex flex-col gap-2 rounded-xl border border-indigo-900/20 bg-white p-1.5 shadow-card sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" aria-hidden />
          <label htmlFor="home-q" className="sr-only">Search local places</label>
          <input
            id="home-q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            maxLength={100}
            placeholder="Filter coffee, tailor, handloom…"
            className="w-full rounded-lg bg-transparent py-2.5 pl-9 pr-3 text-sm text-indigo-950 placeholder:text-ink-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2 border-t border-cream-200 pt-2 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0">
          <button
            type="button"
            onClick={detect}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium text-indigo-900 hover:bg-cream-100"
            title="Use your location"
          >
            <MapPin className="h-3.5 w-3.5 text-teal-600" aria-hidden />
            <span className="font-semibold">Bengaluru</span>
            <span className="font-kn text-ink-500">ಬೆಂಗಳೂರು</span>
          </button>
          <button type="submit" className="btn-turmeric shrink-0 px-5 py-2.5">
            Search
          </button>
        </div>
      </form>
      <p className="mt-3 text-xs text-ink-500">
        or{' '}
        <Link href="/map" className="font-semibold text-indigo-900 underline decoration-turmeric-400 decoration-2 underline-offset-4 hover:text-teal-700">
          open the map
        </Link>{' '}
        and see what is around you
        {locMsg && <span className="ml-2 text-madder-600">· {locMsg}</span>}
      </p>
    </div>
  );
}
