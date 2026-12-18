'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { post } from '@/lib/client-api';
import { Alert } from '@/components/ui';
import { PasswordInput } from '@/components/PasswordInput';

export function ResetForm() {
  const token = useSearchParams().get('token');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(false);

  if (!token) return <Alert>This link is missing its code. Open the link from your email again, or <Link className="underline" href="/forgot-password">request a new one</Link>.</Alert>;
  if (ok) return <div className="space-y-4"><Alert kind="success">Your password was changed. You can log in with the new password now.</Alert><Link href="/login" className="btn-primary w-full">Log in</Link></div>;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (pw.length < 8 || !/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) return setErr('Password must be at least 8 characters and include a letter and a number.');
    setBusy(true); const r = await post('/auth/reset-password', { token, password: pw }); setBusy(false);
    r.ok ? setOk(true) : setErr(r.error.message);
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      {err && <Alert>{err}</Alert>}
      <PasswordInput id="new-password" label="New password" value={pw} onChange={setPw} autoComplete="new-password" hint="At least 8 characters, with a letter and a number." />
      <button className="btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
    </form>);
}
