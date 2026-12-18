'use client';
import { useState } from 'react';
import { post } from '@/lib/client-api';

export function VerifyBanner() {
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'fail'>('idle');
  const [dev, setDev] = useState<string | null>(null);
  const send = async () => {
    setState('busy');
    const r = await post<{ devVerifyToken?: string }>('/auth/resend-verification');
    if (r.ok) { setState('sent'); setDev(r.data.devVerifyToken ?? null); } else setState('fail');
  };
  return (
    <div className="bg-saffron-50 text-sm text-saffron-700" role="status">
      <div className="container-page flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
        <span>Please verify your email address to review businesses{' '}or list your own.</span>
        {state === 'sent'
          ? <span className="font-semibold">Link sent — check your inbox.{dev && <> Dev: <a className="underline" href={`/verify-email?token=${encodeURIComponent(dev)}`}>verify now</a></>}</span>
          : <button onClick={send} disabled={state === 'busy'} className="font-semibold underline">{state === 'busy' ? 'Sending…' : state === 'fail' ? 'Try again' : 'Resend email'}</button>}
      </div>
    </div>
  );
}
