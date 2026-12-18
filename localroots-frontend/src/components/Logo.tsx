import Link from 'next/link';

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="inline-flex shrink-0 items-center gap-2.5 group">
      <span className="flex h-8 w-8 items-center justify-center rounded-t-full rounded-b-[6px] bg-turmeric-400 text-indigo-950 shadow-sm transition group-hover:scale-105">
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 20V11" />
          <path d="M12 12C12 8 9 5.5 5.5 5.5c0 3.5 2.5 6.5 6.5 6.5Z" />
          <path d="M12 10.5C12 7 15 4.5 18.5 4.5c0 3.5-2.5 6-6.5 6Z" />
        </svg>
      </span>
      <span className={`font-display text-xl font-bold tracking-tight ${dark ? 'text-white' : 'text-indigo-950'}`}>
        LocalRoots
      </span>
      <span className="rounded bg-turmeric-400 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-950">
        AI
      </span>
    </Link>
  );
}
