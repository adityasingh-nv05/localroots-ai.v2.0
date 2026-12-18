'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { post } from '@/lib/client-api';
import { Spinner } from '@/components/ui';

export function VerifyEmail() {
  const sp = useSearchParams();
  const token = sp.get('token');
  const vendor = sp.get('vendor') === '1';
  const [state, setState] = useState<'working' | 'ok' | 'fail'>(token ? 'working' : 'fail');
  const [msg, setMsg] = useState(token ? '' : 'This link is missing its code. Open the link from your email again.');
  const started = useRef(false);   // the code works only once, so make sure we send it only once

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    post('/auth/verify-email', { token }).then((r) => {
      if (r.ok) setState('ok'); else { setState('fail'); setMsg(r.error.message); }
    });
  }, [token]);

  if (state === 'working') return <div className="py-6 text-center"><Spinner label="Verifying your email" /></div>;
  if (state === 'ok') return (
    <div className="space-y-4 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-brand-600" aria-hidden /><h2 className="text-xl">Email verified</h2>
      <p className="text-sm text-ink-700">Thank you! You can now write reviews{vendor ? ' and list your business' : ''}.</p>
      <a className="btn-primary w-full" href={vendor ? '/dashboard' : '/explore'}>{vendor ? 'Go to my dashboard' : 'Explore businesses'}</a></div>);
  return (
    <div className="space-y-4 text-center"><XCircle className="mx-auto h-12 w-12 text-red-600" aria-hidden /><h2 className="text-xl">We could not verify that link</h2>
      <p className="text-sm text-ink-700">{msg || 'The link may have expired or already been used.'}</p>
      <p className="text-sm text-ink-500">If you are logged in, you can request a new link from the banner at the top of the page.</p>
      <Link className="btn-outline w-full" href="/login">Log in</Link></div>);
}
