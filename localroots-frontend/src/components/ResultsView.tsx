'use client';
import { useMemo, useState } from 'react';
import { List, Map as MapIcon } from 'lucide-react';
import type { BusinessCard as Biz } from '@/lib/types';
import { BusinessCard } from './BusinessCard';
import { MapView, type MapMarker } from './MapView';

export function ResultsView({ results }: { results: Biz[] }) {
  const [view, setView] = useState<'list' | 'map'>('list');
  const markers: MapMarker[] = useMemo(
    () => results.filter((r) => r.latitude != null && r.longitude != null).map((r) => ({ lat: r.latitude!, lng: r.longitude!, title: r.name, href: `/business/${r.slug}`, verified: r.is_verified })),
    [results]);
  return (
    <div>
      <div className="mb-3 inline-flex rounded-lg bg-white p-1 ring-1 ring-ink-100" role="tablist" aria-label="Results view">
        {([['list', 'List', List], ['map', 'Map', MapIcon]] as const).map(([k, label, Icon]) => (
          <button key={k} role="tab" aria-selected={view === k} onClick={() => setView(k)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium ${view === k ? 'bg-brand-600 text-white' : 'text-ink-700 hover:bg-ink-50'}`}>
            <Icon className="h-4 w-4" aria-hidden /> {label}
          </button>))}
      </div>
      {view === 'list'
        ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{results.map((b) => <BusinessCard key={b.id} b={b} />)}</div>
        : markers.length
          ? <><MapView markers={markers} height={520} /><p className="mt-2 text-xs text-ink-500">Showing {markers.length} of {results.length} results that have a map location. Orange pins are Verified businesses.</p></>
          : <p className="card p-6 text-sm text-ink-500">None of these results have a map location yet.</p>}
    </div>
  );
}
