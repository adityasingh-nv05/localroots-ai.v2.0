'use client';
import { Star } from 'lucide-react';
import { useState } from 'react';

export function Stars({ value, count, size = 'sm' }: { value: number; count?: number; size?: 'sm' | 'lg' }) {
  const px = size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';
  const rounded = Math.round(value);
  return (
    <span className="inline-flex items-center gap-1" aria-label={count === 0 ? 'No ratings yet' : `Rated ${value.toFixed(1)} out of 5`}>
      <span className="inline-flex" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`${px} ${i <= rounded && count !== 0 ? 'fill-turmeric-400 text-turmeric-400' : 'text-cream-400'}`} />)}
      </span>
      {count === 0 ? <span className="text-xs text-ink-500">No reviews yet</span>
        : <span className="text-sm font-medium text-ink-700">{value.toFixed(1)}{count !== undefined && <span className="font-normal text-ink-500"> ({count})</span>}</span>}
    </span>
  );
}

export function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div role="radiogroup" aria-label="Your rating" className="inline-flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} star${i > 1 ? 's' : ''}`}
          onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(0)} onClick={() => onChange(i)} className="rounded p-0.5">
          <Star className={`h-8 w-8 ${i <= (hover || value) ? 'fill-turmeric-400 text-turmeric-400' : 'text-cream-400'}`} />
        </button>
      ))}
    </div>
  );
}
