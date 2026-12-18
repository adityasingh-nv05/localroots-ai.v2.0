'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { del, patch, post } from '@/lib/client-api';
import type { Listing } from '@/lib/types';
import { inr } from '@/lib/format';
import { Alert } from './ui';

const blank = { kind: 'product', name: '', description: '', price: '', isAvailable: true };

export function ListingsManager({ businessId, listings }: { businessId: string; listings: Listing[] }) {
  const router = useRouter();
  const [f, setF] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const startEdit = (l: Listing) => {
    setEditing(l.id); setErr('');
    setF({ kind: l.kind, name: l.name, description: l.description ?? '', price: l.price_inr == null ? '' : String(l.price_inr), isAvailable: l.is_available ?? true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    const price = f.price.trim() === '' ? null : Number(f.price);
    if (price !== null && (Number.isNaN(price) || price < 0)) return setErr('Price must be a number, 0 or more.');
    const body = { kind: f.kind, name: f.name.trim(), description: f.description.trim() || null, priceInr: price, isAvailable: f.isAvailable };
    setBusy(true);
    const r = editing ? await patch(`/vendor/businesses/${businessId}/listings/${editing}`, body) : await post(`/vendor/businesses/${businessId}/listings`, body);
    setBusy(false);
    if (!r.ok) return setErr(r.error.message);
    setF(blank); setEditing(null); router.refresh();
  };
  const remove = async (id: string) => {
    if (!confirm('Delete this item?')) return;
    setBusy(true); const r = await del(`/vendor/businesses/${businessId}/listings/${id}`); setBusy(false);
    r.ok ? router.refresh() : setErr(r.error.message);
  };
  const toggle = async (l: Listing) => { const r = await patch(`/vendor/businesses/${businessId}/listings/${l.id}`, { isAvailable: !(l.is_available ?? true) }); r.ok ? router.refresh() : setErr(r.error.message); };

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="card space-y-3 p-5">
        <h2 className="text-base">{editing ? 'Edit item' : 'Add a product or service'}</h2>
        {err && <Alert>{err}</Alert>}
        <div className="grid gap-3 sm:grid-cols-4">
          <div><label htmlFor="p-kind" className="label">Type</label><select id="p-kind" className="input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}><option value="product">Product</option><option value="service">Service</option></select></div>
          <div className="sm:col-span-2"><label htmlFor="p-name" className="label">Name</label><input id="p-name" className="input" required maxLength={160} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div><label htmlFor="p-price" className="label">Price (₹, optional)</label><input id="p-price" className="input" inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></div>
        </div>
        <div><label htmlFor="p-desc" className="label">Description (optional)</label><textarea id="p-desc" className="input" maxLength={3000} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={f.isAvailable} onChange={(e) => setF({ ...f, isAvailable: e.target.checked })} /> Available right now</label>
        <div className="flex gap-2"><button className="btn-primary" disabled={busy}>{editing ? 'Save item' : 'Add item'}</button>{editing && <button type="button" className="btn-ghost" onClick={() => { setEditing(null); setF(blank); }}>Cancel</button>}</div>
      </form>

      {listings.length === 0 ? <p className="card p-6 text-center text-sm text-ink-500">Nothing listed yet. Customers love seeing what you offer.</p> : (
        <ul className="space-y-2">
          {listings.map((l) => (
            <li key={l.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0"><p className="font-medium">{l.name} <span className="ml-1 rounded bg-ink-100 px-1.5 py-0.5 text-xs font-normal">{l.kind}</span>{l.is_available === false && <span className="ml-1 rounded bg-saffron-100 px-1.5 py-0.5 text-xs text-saffron-700">hidden</span>}</p>
                <p className="text-sm text-ink-500">{[l.price_inr != null ? inr(l.price_inr) : null, l.description].filter(Boolean).join(' · ')}</p></div>
              <div className="flex gap-1"><button className="btn-ghost px-2 py-1.5 text-xs" onClick={() => toggle(l)}>{l.is_available === false ? 'Show' : 'Hide'}</button>
                <button className="rounded p-2 text-ink-700 hover:bg-ink-100" onClick={() => startEdit(l)} aria-label={`Edit ${l.name}`}><Pencil className="h-4 w-4" /></button>
                <button className="rounded p-2 text-red-700 hover:bg-red-50" onClick={() => remove(l.id)} aria-label={`Delete ${l.name}`}><Trash2 className="h-4 w-4" /></button></div>
            </li>))}
        </ul>)}
    </div>
  );
}
