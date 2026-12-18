'use client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';
import { del, post, put } from '@/lib/client-api';
import type { User } from '@/lib/types';
import { StarInput } from './Stars';
import { Alert } from './ui';

export function ReviewForm({ businessId, user, returnTo }: { businessId: string; user: User | null; returnTo: string }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState('');
  const [already, setAlready] = useState(false);

  if (!user) return <Alert kind="info"><Link className="font-semibold underline" href={`/login?next=${encodeURIComponent(returnTo)}`}>Log in</Link> or <Link className="font-semibold underline" href="/register">sign up</Link> to write a review.</Alert>;
  if (!user.emailVerified) return <Alert kind="warning">Please verify your email address to write a review. This keeps reviews genuine.</Alert>;

  const payload = () => ({ rating, ...(title.trim() ? { title: title.trim() } : {}), ...(body.trim() ? { body: body.trim() } : {}) });
  const finish = (msg: string) => { setDone(msg); setRating(0); setTitle(''); setBody(''); setAlready(false); router.refresh(); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setDone('');
    if (!rating) return setErr('Please choose a star rating.');
    setBusy(true);
    const r = await post(`/businesses/${businessId}/reviews`, payload());
    setBusy(false);
    if (r.ok) return finish('Thank you! Your review is live.');
    if (r.error.status === 409) return setAlready(true);
    setErr(r.error.message);
  };
  const replace = async () => {
    setBusy(true); const r = await put(`/businesses/${businessId}/reviews/mine`, payload()); setBusy(false);
    r.ok ? finish('Your review was updated.') : setErr(r.error.message);
  };
  const remove = async () => {
    if (!confirm('Delete your review?')) return;
    setBusy(true); const r = await del(`/businesses/${businessId}/reviews/mine`); setBusy(false);
    r.ok ? finish('Your review was deleted.') : setErr(r.error.message);
  };

  return (
    <form onSubmit={submit} className="card space-y-3 p-4" aria-label="Write a review">
      <h3 className="text-base">Write a review</h3>
      <StarInput value={rating} onChange={setRating} />
      <div><label htmlFor="rv-title" className="label">Headline (optional)</label><input id="rv-title" className="input" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
      <div><label htmlFor="rv-body" className="label">Your experience (optional)</label><textarea id="rv-body" className="input min-h-[96px]" maxLength={3000} value={body} onChange={(e) => setBody(e.target.value)} /></div>
      {err && <Alert>{err}</Alert>}{done && <Alert kind="success">{done}</Alert>}
      {already && (
        <Alert kind="info">You have already reviewed this business. You can replace your earlier review with this one, or delete it.
          <div className="mt-2 flex gap-2"><button type="button" className="btn-primary" disabled={busy || !rating} onClick={replace}>Replace my review</button><button type="button" className="btn-outline" disabled={busy} onClick={remove}>Delete my review</button></div>
        </Alert>)}
      <button className="btn-primary" disabled={busy}>{busy ? 'Posting…' : 'Post review'}</button>
    </form>
  );
}
