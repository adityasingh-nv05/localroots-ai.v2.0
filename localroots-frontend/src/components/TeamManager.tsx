'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { del, post } from '@/lib/client-api';
import type { Member } from '@/lib/types';
import { Alert } from './ui';

export function TeamManager({ businessId, members, isOwner }: { businessId: string; members: Member[]; isOwner: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'manager' | 'staff'>('staff');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const add = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    const r = await post(`/vendor/businesses/${businessId}/members`, { email: email.trim(), role }); setBusy(false);
    if (!r.ok) return setErr(r.error.message);
    setEmail(''); router.refresh();
  };
  const remove = async (m: Member) => {
    if (!confirm(`Remove ${m.full_name} from this business?`)) return;
    const r = await del(`/vendor/businesses/${businessId}/members/${m.id}`); r.ok ? router.refresh() : setErr(r.error.message);
  };
  return (
    <div className="space-y-6">
      {err && <Alert>{err}</Alert>}
      {isOwner && (
        <form onSubmit={add} className="card space-y-3 p-5"><h2 className="text-base">Add a team member</h2>
          <p className="text-xs text-ink-500">They must already have a LocalRoots account that has been switched to a business account. <strong>Managers</strong> can edit details and photos; <strong>staff</strong> can only manage products and services.</p>
          <div className="grid gap-3 sm:grid-cols-[1fr_10rem_auto]">
            <div><label htmlFor="t-email" className="label">Their email</label><input id="t-email" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div><label htmlFor="t-role" className="label">Role</label><select id="t-role" className="input" value={role} onChange={(e) => setRole(e.target.value as 'manager' | 'staff')}><option value="staff">Staff</option><option value="manager">Manager</option></select></div>
            <div className="flex items-end"><button className="btn-primary w-full" disabled={busy}>Add</button></div>
          </div></form>)}
      <ul className="space-y-2">
        {members.map((m) => (
          <li key={m.id} className="card flex items-center justify-between gap-3 p-4">
            <div className="min-w-0"><p className="font-medium">{m.full_name}</p><p className="truncate text-sm text-ink-500">{m.email}</p></div>
            <div className="flex items-center gap-2"><span className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold capitalize">{m.role}</span>
              {isOwner && m.role !== 'owner' && <button onClick={() => remove(m)} className="rounded p-2 text-red-700 hover:bg-red-50" aria-label={`Remove ${m.full_name}`}><Trash2 className="h-4 w-4" /></button>}</div>
          </li>))}
      </ul>
    </div>
  );
}
