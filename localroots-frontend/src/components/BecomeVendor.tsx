'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { post } from '@/lib/client-api';
import { Alert } from './ui';

export function BecomeVendor({ emailVerified }: { emailVerified: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <div className="card max-w-2xl space-y-3 p-6">
      <h2 className="text-xl">Start listing your business</h2>
      <p className="text-sm text-ink-700">Switch your account to a business account to add your shop, photos and products. You get a free one-month trial, and a LocalRoots team member checks every listing before the Verified badge appears.</p>
      {!emailVerified && <Alert kind="warning">Verify your email address first (use the banner at the top of the page), then come back here.</Alert>}
      {err && <Alert>{err}</Alert>}
      <button className="btn-primary" disabled={busy || !emailVerified} onClick={async () => { setBusy(true); const r = await post('/auth/become-vendor'); setBusy(false); r.ok ? router.refresh() : setErr(r.error.message); }}>
        {busy ? 'Switching…' : 'Switch to a business account'}
      </button>
    </div>
  );
}
