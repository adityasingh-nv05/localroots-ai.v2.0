'use client';
import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

export interface MapMarker { lat: number; lng: number; title: string; href?: string; verified?: boolean }

// India's centre, used when there is nothing to show yet
const INDIA: [number, number] = [22.5, 79];

function pinIcon(L: typeof import('leaflet'), verified?: boolean) {
  return L.divIcon({ className: '', html: `<div class="lr-pin ${verified ? 'verified' : ''}"></div>`, iconSize: [26, 26], iconAnchor: [13, 26], popupAnchor: [0, -24] });
}

/** Map with pins. Uses free OpenStreetMap tiles (please keep the attribution). */
export function MapView({ markers, height = 420, zoom }: { markers: MapMarker[]; height?: number; zoom?: number }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: import('leaflet').Map | undefined;
    let cancelled = false;
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !el.current) return;
      map = L.map(el.current, { scrollWheelZoom: false }).setView(markers[0] ? [markers[0].lat, markers[0].lng] : INDIA, zoom ?? (markers.length ? 13 : 4));
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
      const pts: [number, number][] = [];
      for (const m of markers) {
        const mk = L.marker([m.lat, m.lng], { icon: pinIcon(L, m.verified), title: m.title }).addTo(map);
        const box = document.createElement('div');
        const strong = document.createElement('strong'); strong.textContent = m.title; box.appendChild(strong);   // textContent: never injects HTML
        if (m.href) { box.appendChild(document.createElement('br')); const a = document.createElement('a'); a.href = m.href; a.textContent = 'View details'; box.appendChild(a); }
        mk.bindPopup(box);
        pts.push([m.lat, m.lng]);
      }
      if (pts.length > 1) map.fitBounds(pts, { padding: [30, 30], maxZoom: 15 });
    })();
    return () => { cancelled = true; map?.remove(); };
  }, [markers, zoom]);
  return <div ref={el} style={{ height }} className="z-0 w-full overflow-hidden rounded-xl ring-1 ring-ink-100" role="region" aria-label="Map" />;
}
