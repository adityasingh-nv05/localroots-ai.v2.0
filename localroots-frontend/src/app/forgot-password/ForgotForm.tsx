'use client';
import Link from 'next/link';
import { useState } from 'react';
import { post } from '@/lib/client-api';
import { Alert } from '@/components/ui';

export function ForgotForm() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true);
    const r = await post<{ devResetToken?: string }>('/auth/forgot-password', { email: email.trim() });
    setBusy(false);
    if (!r.ok) return setErr(r.error.message);
    setSent(true); setDevToken(r.data.devResetToken ?? null);
  };
  if (sent) return (
    <div className="space-y-4">
      <Alert kind="success">If an account exists for <strong>{email}</strong>, we have emailed a link to reset the password. It works for 30 minutes.</Alert>
      {devToken && <Alert kind="info"><strong>Development mode:</strong> <Link className="font-semibold underline" href={`/reset-password?token=${encodeURIComponent(devToken)}`}>Open the reset page</Link></Alert>}
      <Link href="/login" className="btn-outline w-full">Back to log in</Link>
    </div>);
  return (
    <form onSubmit={submit} className="space-y-4">
      {err && <Alert>{err}</Alert>}
      <div><label htmlFor="email" className="label">Email</label><input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
      <p className="text-center text-sm"><Link className="text-brand-700 hover:underline" href="/login">Back to log in</Link></p>
    </form>);
}
