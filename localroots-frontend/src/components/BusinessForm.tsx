'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { patch, post } from '@/lib/client-api';
import type { BusinessRow, Category } from '@/lib/types';
import { Alert } from './ui';
import { GeoSelect, emptyGeo, type GeoValue } from './GeoSelect';
import { MapPicker } from './MapPicker';
import { AiButton } from './AiButton';

const DAYS = [['mon', 'Monday'], ['tue', 'Tuesday'], ['wed', 'Wednesday'], ['thu', 'Thursday'], ['fri', 'Friday'], ['sat', 'Saturday'], ['sun', 'Sunday']] as const;
const SOCIAL = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['youtube', 'YouTube'], ['whatsapp', 'WhatsApp link']] as const;

export function BusinessForm({ categories, business }: { categories: Category[]; business?: BusinessRow }) {
  const router = useRouter();
  const editing = Boolean(business);
  const [f, setF] = useState({
    name: business?.name ?? '', categoryId: business?.category_id ?? '', description: business?.description ?? '',
    phone: business?.phone ?? '', email: business?.email ?? '', websiteUrl: business?.website_url ?? '',
    addressLine: business?.address_line ?? '', pincode: business?.pincode ?? '',
  });
  const [geo, setGeo] = useState<GeoValue>(business ? { stateId: business.state_id, districtId: business.district_id, cityId: business.city_id, localityId: business.locality_id ?? '' } : emptyGeo);
  const [lat, setLat] = useState(business?.latitude != null ? String(business.latitude) : '');
  const [lng, setLng] = useState(business?.longitude != null ? String(business.longitude) : '');
  const [social, setSocial] = useState<Record<string, string>>(business?.social_links ?? {});
  const [hours, setHours] = useState<Record<string, string>>(business?.opening_hours ?? {});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [saved, setSaved] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  const latN = lat.trim() === '' ? null : Number(lat), lngN = lng.trim() === '' ? null : Number(lng);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setSaved(false);
    if (!geo.stateId || !geo.districtId || !geo.cityId) return setErr('Please choose the state, district and city of your business.');
    if ((latN === null) !== (lngN === null) || Number.isNaN(latN) || Number.isNaN(lngN)) return setErr('Latitude and longitude must both be numbers (or both left empty). Easiest: click your shop on the map.');
    const clean = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
    const nul = (s: string) => (s.trim() === '' ? null : s.trim());
    const payload: Record<string, unknown> = {
      name: f.name.trim(), categoryId: f.categoryId, stateId: geo.stateId, districtId: geo.districtId, cityId: geo.cityId, localityId: geo.localityId || null,
      description: nul(f.description), phone: nul(f.phone.replace(/[\s-]/g, '')), email: nul(f.email), websiteUrl: nul(f.websiteUrl),
      addressLine: nul(f.addressLine), pincode: nul(f.pincode), latitude: latN, longitude: lngN, socialLinks: clean(social), openingHours: clean(hours),
    };
    setBusy(true);
    if (editing) {
      const r = await patch(`/vendor/businesses/${business!.id}`, payload);
      setBusy(false);
      if (!r.ok) return setErr(r.error.message);
      setSaved(true); router.refresh();
    } else {
      // on create, leave out empty optional fields
      const body = Object.fromEntries(Object.entries(payload).filter(([, v]) => v !== null && !(typeof v === 'object' && Object.keys(v as object).length === 0)));
      const r = await post<{ business: { id: string } }>('/vendor/businesses', body);
      setBusy(false);
      if (!r.ok) return setErr(r.error.message);
      router.push(`/dashboard/${r.data.business.id}`); router.refresh();
    }
  };

  return (
    <form onSubmit={submit} className="space-y-8">
      {err && <Alert>{err}</Alert>}
      {saved && <Alert kind="success">Saved.</Alert>}

      <fieldset className="card space-y-4 p-5"><legend className="px-1 text-base font-semibold">Basics</legend>
        <div><label htmlFor="b-name" className="label">Business name <span className="text-red-600">*</span></label><input id="b-name" className="input" required minLength={2} maxLength={160} value={f.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div><label htmlFor="b-cat" className="label">Category <span className="text-red-600">*</span></label>
          <select id="b-cat" className="input" required value={f.categoryId} onChange={(e) => set('categoryId', e.target.value)}><option value="">Select a category</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><label htmlFor="b-desc" className="label">Description</label>
          <textarea id="b-desc" className="input min-h-[120px]" maxLength={5000} value={f.description} onChange={(e) => set('description', e.target.value)} aria-describedby="b-desc-hint" />
          <p id="b-desc-hint" className="mt-1 text-xs text-ink-500">Tell customers what makes you special. At least 30 characters are needed for verification. {f.description.length}/5000</p>
          <AiButton label="Write a description with AI" /></div>
      </fieldset>

      <fieldset className="card space-y-4 p-5"><legend className="px-1 text-base font-semibold">Contact</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label htmlFor="b-phone" className="label">Phone</label><input id="b-phone" className="input" type="tel" inputMode="tel" placeholder="+919876543210" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></div>
          <div><label htmlFor="b-email" className="label">Business email</label><input id="b-email" className="input" type="email" value={f.email} onChange={(e) => set('email', e.target.value)} /></div>
          <div className="sm:col-span-2"><label htmlFor="b-web" className="label">Website</label><input id="b-web" className="input" type="url" placeholder="https://" value={f.websiteUrl} onChange={(e) => set('websiteUrl', e.target.value)} /></div>
          {SOCIAL.map(([k, label]) => <div key={k}><label htmlFor={`b-soc-${k}`} className="label">{label}</label><input id={`b-soc-${k}`} className="input" type="url" placeholder="https://" value={social[k] ?? ''} onChange={(e) => setSocial((p) => ({ ...p, [k]: e.target.value }))} /></div>)}
        </div>
      </fieldset>

      <fieldset className="card space-y-4 p-5"><legend className="px-1 text-base font-semibold">Location</legend>
        <GeoSelect idPrefix="biz" value={geo} onChange={setGeo} required />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2"><label htmlFor="b-addr" className="label">Street address</label><input id="b-addr" className="input" maxLength={300} value={f.addressLine} onChange={(e) => set('addressLine', e.target.value)} /></div>
          <div><label htmlFor="b-pin" className="label">PIN code</label><input id="b-pin" className="input" inputMode="numeric" maxLength={6} pattern="[1-9][0-9]{5}" value={f.pincode} onChange={(e) => set('pincode', e.target.value.replace(/\D/g, ''))} /></div>
        </div>
        <div><p className="label">Pin your business on the map</p>
          <p className="mb-2 text-xs text-ink-500">Click the map where your business is. You can drag the pin to fine-tune it. Zoom in for accuracy.</p>
          <MapPicker lat={latN !== null && !Number.isNaN(latN) ? latN : null} lng={lngN !== null && !Number.isNaN(lngN) ? lngN : null} onChange={(a, b) => { setLat(String(a)); setLng(String(b)); }} />
          <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
            <div><label htmlFor="b-lat" className="label">Latitude</label><input id="b-lat" className="input" inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} /></div>
            <div><label htmlFor="b-lng" className="label">Longitude</label><input id="b-lng" className="input" inputMode="decimal" value={lng} onChange={(e) => setLng(e.target.value)} /></div>
          </div>
          {lat && <button type="button" className="mt-2 text-xs font-medium text-red-700 hover:underline" onClick={() => { setLat(''); setLng(''); }}>Remove map pin</button>}
        </div>
      </fieldset>

      <fieldset className="card space-y-3 p-5"><legend className="px-1 text-base font-semibold">Opening hours</legend>
        <p className="text-xs text-ink-500">Example: “9:00 AM – 9:00 PM” or “Closed”. Leave a day empty to hide it.</p>
        <div className="grid gap-3 sm:grid-cols-2">{DAYS.map(([k, label]) => (
          <div key={k} className="flex items-center gap-2"><label htmlFor={`h-${k}`} className="w-24 shrink-0 text-sm text-ink-700">{label}</label><input id={`h-${k}`} className="input" maxLength={60} value={hours[k] ?? ''} onChange={(e) => setHours((p) => ({ ...p, [k]: e.target.value }))} /></div>))}
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-3"><button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create business'}</button>
        <button type="button" className="btn-ghost" onClick={() => router.back()}>Cancel</button></div>
      {!editing && <p className="text-xs text-ink-500">Your business starts as a private draft. It becomes public after you request verification and our team approves it.</p>}
    </form>
  );
}
