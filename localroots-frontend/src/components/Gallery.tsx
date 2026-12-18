'use client';
import { useState } from 'react';
import { Store } from 'lucide-react';
import type { Media } from '@/lib/types';

export function Gallery({ media, name }: { media: Media[]; name: string }) {
  const [i, setI] = useState(0);
  if (!media.length) return <div className="flex aspect-[16/9] items-center justify-center rounded-xl bg-brand-50 text-brand-300"><Store className="h-14 w-14" aria-hidden /><span className="sr-only">No photos yet</span></div>;
  const cur = media[Math.min(i, media.length - 1)];
  return (
    <div>
      <div className="overflow-hidden rounded-xl bg-ink-900">
        {cur.kind === 'video'
          ? <video key={cur.id} src={cur.url} controls preload="metadata" className="aspect-[16/9] w-full bg-black" />
          // eslint-disable-next-line @next/next/no-img-element
          : <img key={cur.id} src={cur.url} alt={cur.caption || `${name} photo ${i + 1}`} className="aspect-[16/9] w-full object-cover" />}
      </div>
      {cur.caption && <p className="mt-1 text-xs text-ink-500">{cur.caption}</p>}
      {media.length > 1 && (
        <ul className="mt-2 flex gap-2 overflow-x-auto pb-1" aria-label="Photos and videos">
          {media.map((m, idx) => (
            <li key={m.id}>
              <button onClick={() => setI(idx)} aria-label={`Show ${m.kind} ${idx + 1}`} aria-current={idx === i} className={`block h-16 w-24 overflow-hidden rounded-lg ring-2 ${idx === i ? 'ring-brand-600' : 'ring-transparent'}`}>
                {m.kind === 'video'
                  ? <span className="flex h-full w-full items-center justify-center bg-ink-900 text-xs font-semibold text-white">▶ Video</span>
                  // eslint-disable-next-line @next/next/no-img-element
                  : <img src={m.url} alt="" loading="lazy" className="h-full w-full object-cover" />}
              </button>
            </li>))}
        </ul>)}
    </div>
  );
}
