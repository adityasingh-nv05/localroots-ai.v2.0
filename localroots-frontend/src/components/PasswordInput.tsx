'use client';
import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

export function PasswordInput({ id, value, onChange, autoComplete, label = 'Password', hint }: { id: string; value: string; onChange: (v: string) => void; autoComplete: string; label?: string; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        <input id={id} className="input pr-11" type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} required maxLength={72} aria-describedby={hint ? `${id}-hint` : undefined} />
        <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-2 rounded p-1 text-ink-500 hover:text-ink-900" aria-label={show ? 'Hide password' : 'Show password'}>
          {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
      {hint && <p id={`${id}-hint`} className="mt-1 text-xs text-ink-500">{hint}</p>}
    </div>
  );
}
