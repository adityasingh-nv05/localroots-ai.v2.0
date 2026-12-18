'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { post } from '@/lib/client-api';
import { safeNext } from '@/lib/nav';
import { Alert } from '@/components/ui';
import { PasswordInput } from '@/components/PasswordInput';

export function LoginForm() {
  const next = safeNext(useSearchParams().get('next'), '/');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    const r = await post('/auth/login', { email: email.trim(), password });
    if (r.ok) { window.location.href = next; return; }       // full reload so the server sees the new login
    setBusy(false); setErr(r.error.message);
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      {err && <Alert>{err}</Alert>}
      <div><label htmlFor="email" className="label">Email</label><input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      <PasswordInput id="password" value={password} onChange={setPassword} autoComplete="current-password" />
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
      <div className="flex justify-between text-sm"><Link className="text-brand-700 hover:underline" href="/forgot-password">Forgot password?</Link><Link className="text-brand-700 hover:underline" href="/register">Create account</Link></div>
    </form>
  );
}
