'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { api, del, post } from '@/lib/client-api';
import type { Media } from '@/lib/types';
import { Alert } from './ui';

const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4'];

export function MediaManager({ businessId, media }: { businessId: string; media: Media[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState('');
  const [link, setLink] = useState({ kind: 'image', url: '', caption: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  const upload = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setOk('');
    const file = fileRef.current?.files?.[0];
    if (!file) return setErr('Choose a photo or video first.');
    if (!OK_TYPES.includes(file.type)) return setErr('Only JPEG, PNG or WebP photos and MP4 videos are allowed.');
    if (file.size > (file.type.startsWith('video') ? 30 : 8) * 1024 * 1024) return setErr(file.type.startsWith('video') ? 'Videos must be under 30 MB.' : 'Photos must be under 8 MB.');
    const fd = new FormData();
    if (caption.trim()) fd.append('caption', caption.trim());   // caption first, then the file
    fd.append('file', file);
    setBusy(true);
    const r = await api('POST', `/vendor/businesses/${businessId}/media/upload`, fd);
    setBusy(false);
    if (!r.ok) return setErr(r.error.message);
    setOk('Uploaded.'); setCaption(''); if (fileRef.current) fileRef.current.value = ''; router.refresh();
  };
  const addLink = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setOk(''); setBusy(true);
    const r = await post(`/vendor/businesses/${businessId}/media`, { kind: link.kind, url: link.url.trim(), ...(link.caption.trim() ? { caption: link.caption.trim() } : {}) });
    setBusy(false);
    if (!r.ok) return setErr(r.error.message);
    setOk('Added.'); setLink({ kind: 'image', url: '', caption: '' }); router.refresh();
  };
  const remove = async (id: string) => {
    if (!confirm('Delete this file?')) return;
    setBusy(true); const r = await del(`/vendor/businesses/${businessId}/media/${id}`); setBusy(false);
    r.ok ? router.refresh() : setErr(r.error.message);
  };

  return (
    <div className="space-y-6">
      {err && <Alert>{err}</Alert>}{ok && <Alert kind="success">{ok}</Alert>}
      <form onSubmit={upload} className="card space-y-3 p-5">
        <h2 className="text-base">Upload a photo or video</h2>
        <p className="text-xs text-ink-500">Photos are resized automatically and location data inside them is removed. Use real photos of your own business: copied or stock photos fail verification.</p>
        <div><label htmlFor="m-file" className="label">File</label><input id="m-file" ref={fileRef} type="file" accept={OK_TYPES.join(',')} className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:font-semibold file:text-brand-700" /></div>
        <div><label htmlFor="m-cap" className="label">Caption (optional)</label><input id="m-cap" className="input" maxLength={300} value={caption} onChange={(e) => setCaption(e.target.value)} /></div>
        <button className="btn-primary" disabled={busy}><Upload className="h-4 w-4" aria-hidden /> {busy ? 'Working…' : 'Upload'}</button>
      </form>

      <details className="card p-5"><summary className="cursor-pointer text-sm font-semibold">Or add a link to a photo or video hosted elsewhere</summary>
        <form onSubmit={addLink} className="mt-3 grid gap-3 sm:grid-cols-4">
          <div><label htmlFor="l-kind" className="label">Type</label><select id="l-kind" className="input" value={link.kind} onChange={(e) => setLink({ ...link, kind: e.target.value })}><option value="image">Photo</option><option value="video">Video</option></select></div>
          <div className="sm:col-span-3"><label htmlFor="l-url" className="label">Link (https://…)</label><input id="l-url" className="input" type="url" required value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} /></div>
          <div className="sm:col-span-3"><label htmlFor="l-cap" className="label">Caption (optional)</label><input id="l-cap" className="input" maxLength={300} value={link.caption} onChange={(e) => setLink({ ...link, caption: e.target.value })} /></div>
          <div className="flex items-end"><button className="btn-outline w-full" disabled={busy}>Add link</button></div>
        </form></details>

      <section aria-labelledby="mine"><h2 id="mine" className="mb-3 text-base">Your files ({media.length}/30)</h2>
        {media.length === 0 ? <p className="card p-6 text-center text-sm text-ink-500">No photos or videos yet. Add at least one photo to request verification.</p> : (
          <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {media.map((m) => (
              <li key={m.id} className="card overflow-hidden">
                {m.kind === 'video' ? <video src={m.url} controls preload="metadata" className="aspect-video w-full bg-black" />
                  // eslint-disable-next-line @next/next/no-img-element
                  : <img src={m.url} alt={m.caption || 'Business photo'} loading="lazy" className="aspect-video w-full object-cover" />}
                <div className="flex items-center justify-between gap-2 p-3"><p className="truncate text-xs text-ink-500">{m.caption || (m.kind === 'video' ? 'Video' : 'Photo')}</p>
                  <button onClick={() => remove(m.id)} disabled={busy} className="rounded p-1.5 text-red-700 hover:bg-red-50" aria-label={`Delete ${m.kind}`}><Trash2 className="h-4 w-4" /></button></div>
              </li>))}
          </ul>)}
      </section>
    </div>
  );
}
