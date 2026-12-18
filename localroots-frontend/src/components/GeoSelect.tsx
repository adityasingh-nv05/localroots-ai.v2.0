'use client';
import { useEffect, useState } from 'react';
import { get } from '@/lib/client-api';
import type { GeoItem, State } from '@/lib/types';

export interface GeoValue { stateId: string; districtId: string; cityId: string; localityId: string }
export const emptyGeo: GeoValue = { stateId: '', districtId: '', cityId: '', localityId: '' };

/** State/UT -> District -> City -> Locality, each list loads only after its parent is chosen. */
export function GeoSelect({ value, onChange, showLocality = true, required = false, idPrefix = 'geo' }: {
  value: GeoValue; onChange: (v: GeoValue) => void; showLocality?: boolean; required?: boolean; idPrefix?: string;
}) {
  const [states, setStates] = useState<State[]>([]);
  const [districts, setDistricts] = useState<GeoItem[]>([]);
  const [cities, setCities] = useState<GeoItem[]>([]);
  const [localities, setLocalities] = useState<GeoItem[]>([]);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => { get<{ states: State[] }>('/geography/states').then((r) => (r.ok ? setStates(r.data.states) : setLoadError(true))); }, []);
  useEffect(() => {
    setDistricts([]);
    if (value.stateId) get<{ districts: GeoItem[] }>(`/geography/states/${value.stateId}/districts`).then((r) => r.ok && setDistricts(r.data.districts));
  }, [value.stateId]);
  useEffect(() => {
    setCities([]);
    if (value.districtId) get<{ cities: GeoItem[] }>(`/geography/districts/${value.districtId}/cities`).then((r) => r.ok && setCities(r.data.cities));
  }, [value.districtId]);
  useEffect(() => {
    setLocalities([]);
    if (value.cityId && showLocality) get<{ localities: GeoItem[] }>(`/geography/cities/${value.cityId}/localities`).then((r) => r.ok && setLocalities(r.data.localities));
  }, [value.cityId, showLocality]);

  const sel = (id: string, label: string, val: string, items: GeoItem[], disabled: boolean, set: (v: string) => void, req: boolean, empty: string) => (
    <div>
      <label htmlFor={`${idPrefix}-${id}`} className="label">{label}{req && <span className="text-red-600"> *</span>}</label>
      <select id={`${idPrefix}-${id}`} className="input" value={val} disabled={disabled} required={req} onChange={(e) => set(e.target.value)}>
        <option value="">{disabled ? empty : `Select ${label.toLowerCase()}`}</option>
        {items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
      </select>
    </div>
  );

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {loadError && <p className="col-span-full text-sm text-red-700">Could not load locations. Please refresh the page.</p>}
      {sel('state', 'State / UT', value.stateId, states, false, (v) => onChange({ stateId: v, districtId: '', cityId: '', localityId: '' }), required, '')}
      {sel('district', 'District', value.districtId, districts, !value.stateId, (v) => onChange({ ...value, districtId: v, cityId: '', localityId: '' }), required, 'Choose a state first')}
      {sel('city', 'City / Town', value.cityId, cities, !value.districtId, (v) => onChange({ ...value, cityId: v, localityId: '' }), required, 'Choose a district first')}
      {showLocality && sel('locality', 'Locality (optional)', value.localityId, localities, !value.cityId, (v) => onChange({ ...value, localityId: v }), false, 'Choose a city first')}
      {value.districtId && cities.length === 0 && <p className="col-span-full text-xs text-ink-500">No cities are listed for this district yet.</p>}
    </div>
  );
}
