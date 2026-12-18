'use client';
import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

const INDIA: [number, number] = [22.5, 79];

/** Click the map (or drag the pin) to choose a business location. */
export function MapPicker({ lat, lng, onChange, height = 320 }: { lat: number | null; lng: number | null; onChange: (lat: number, lng: number) => void; height?: number }) {
  const el = useRef<HTMLDivElement>(null);
  const cb = useRef(onChange); cb.current = onChange;
  const state = useRef<{ map?: import('leaflet').Map; marker?: import('leaflet').Marker; L?: typeof import('leaflet') }>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !el.current) return;
      const map = L.map(el.current).setView(lat != null && lng != null ? [lat, lng] : INDIA, lat != null ? 15 : 4);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map);
      const icon = L.divIcon({ className: '', html: '<div class="lr-pin"></div>', iconSize: [26, 26], iconAnchor: [13, 26] });
      const place = (a: number, b: number) => {
        if (state.current.marker) state.current.marker.setLatLng([a, b]);
        else {
          const m = L.marker([a, b], { icon, draggable: true }).addTo(map);
          m.on('dragend', () => { const p = m.getLatLng(); cb.current(+p.lat.toFixed(6), +p.lng.toFixed(6)); });
          state.current.marker = m;
        }
      };
      if (lat != null && lng != null) place(lat, lng);
      map.on('click', (e: import('leaflet').LeafletMouseEvent) => { place(e.latlng.lat, e.latlng.lng); cb.current(+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)); });
      state.current = { ...state.current, map, L };
    })();
    return () => { cancelled = true; state.current.map?.remove(); state.current = {}; };
    // the map is created once; later lat/lng edits are applied by the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const { map, marker } = state.current;
    if (map && marker && lat != null && lng != null) { marker.setLatLng([lat, lng]); map.setView([lat, lng], Math.max(map.getZoom(), 14)); }
  }, [lat, lng]);

  return <div ref={el} style={{ height }} className="z-0 w-full overflow-hidden rounded-xl ring-1 ring-ink-100" role="application" aria-label="Pick a location on the map" />;
}
