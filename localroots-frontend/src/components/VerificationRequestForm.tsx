'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { post } from '@/lib/client-api';
import { Alert } from './ui';

export function VerificationRequestForm({ businessId }: { businessId: string }) {
  const router = useRouter();
  const [type, setType] = useState('gstin');
  const [num, setNum] = useState('');
  const [links, setLinks] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    const documentUrls = links.split('\n').map((s) => s.trim()).filter(Boolean);
    if (!num.trim() && documentUrls.length === 0) return setErr('Please give a registration number or a link to a document.');
    setBusy(true);
    const r = await post(`/vendor/businesses/${businessId}/verification-requests`, {
      ...(num.trim() ? { registrationNumber: num.trim(), registrationType: type } : {}),
      ...(documentUrls.length ? { documentUrls } : {}), ...(notes.trim() ? { notes: notes.trim() } : {}),
    });
    setBusy(false);
    if (!r.ok) return setErr(r.error.message);
    router.refresh();
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      {err && <Alert>{err}</Alert>}
      <div className="grid gap-3 sm:grid-cols-3">
        <div><label htmlFor="v-type" className="label">Registration type</label>
          <select id="v-type" className="input" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="gstin">GSTIN</option><option value="udyam">Udyam</option><option value="shop_act">Shop &amp; Establishment licence</option><option value="fssai">FSSAI (food)</option><option value="other">Other</option></select></div>
        <div className="sm:col-span-2"><label htmlFor="v-num" className="label">Registration number</label><input id="v-num" className="input" maxLength={60} value={num} onChange={(e) => setNum(e.target.value)} /></div>
      </div>
      <div><label htmlFor="v-links" className="label">Links to documents (optional, one per line, up to 5)</label><textarea id="v-links" className="input min-h-[72px]" placeholder="https://…" value={links} onChange={(e) => setLinks(e.target.value)} /></div>
      <div><label htmlFor="v-notes" className="label">Anything else our team should know (optional)</label><textarea id="v-notes" className="input" maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
      <button className="btn-primary" disabled={busy}>{busy ? 'Submitting…' : 'Request verification'}</button>
    </form>
  );
}
