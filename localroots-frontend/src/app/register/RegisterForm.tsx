'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { MailCheck } from 'lucide-react';
import { post } from '@/lib/client-api';
import { Alert } from '@/components/ui';
import { PasswordInput } from '@/components/PasswordInput';

export function RegisterForm() {
  const wantsVendor = useSearchParams().get('vendor') === '1';
  const [f, setF] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [devToken, setDevToken] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/[0-9]/.test(f.password)) return setErr('Password must be at least 8 characters and include a letter and a number.');
    setBusy(true);
    const r = await post<{ devVerifyToken?: string }>('/auth/register', { fullName: f.fullName.trim(), email: f.email.trim(), password: f.password, ...(f.phone.trim() ? { phone: f.phone.trim().replace(/[\s-]/g, '') } : {}) });
    setBusy(false);
    if (!r.ok) return setErr(r.error.message);
    setDevToken(r.data.devVerifyToken ?? null); setDone(true);
  };

  if (done) return (
    <div className="space-y-4 text-center">
      <MailCheck className="mx-auto h-12 w-12 text-brand-600" aria-hidden />
      <h2 className="text-xl">Check your email</h2>
      <p className="text-sm text-ink-700">We sent a link to <strong>{f.email}</strong>. Click it to confirm your address. You are already logged in and can look around.</p>
      {devToken && <Alert kind="info"><strong>Development mode:</strong> real emails are not set up yet, so use this link instead: <Link className="font-semibold underline" href={`/verify-email?token=${encodeURIComponent(devToken)}${wantsVendor ? '&vendor=1' : ''}`}>Verify my email now</Link></Alert>}
      <Link href={wantsVendor ? '/dashboard' : '/'} className="btn-primary w-full">{wantsVendor ? 'Continue to my dashboard' : 'Start exploring'}</Link>
    </div>);

  return (
    <form onSubmit={submit} className="space-y-4">
      {wantsVendor && <Alert kind="info">After signing up and verifying your email you can add your business from the dashboard.</Alert>}
      {err && <Alert>{err}</Alert>}
      <div><label htmlFor="name" className="label">Full name</label><input id="name" className="input" autoComplete="name" required maxLength={120} value={f.fullName} onChange={(e) => set('fullName', e.target.value)} /></div>
      <div><label htmlFor="email" className="label">Email</label><input id="email" className="input" type="email" autoComplete="email" required value={f.email} onChange={(e) => set('email', e.target.value)} /></div>
      <div><label htmlFor="phone" className="label">Mobile number (optional)</label><input id="phone" className="input" type="tel" inputMode="tel" autoComplete="tel" placeholder="+919876543210" value={f.phone} onChange={(e) => set('phone', e.target.value)} /></div>
      <PasswordInput id="password" value={f.password} onChange={(v) => set('password', v)} autoComplete="new-password" hint="At least 8 characters, with a letter and a number." />
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      <p className="text-center text-sm text-ink-500">Already have an account? <Link className="font-medium text-brand-700 hover:underline" href="/login">Log in</Link></p>
    </form>
  );
}
