'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function TabNav({
  tabs,
  variant = 'pills',
}: {
  tabs: { href: string; label: string; exact?: boolean }[];
  variant?: 'pills' | 'underline';
}) {
  const path = usePathname() || '';

  if (variant === 'underline') {
    return (
      <nav aria-label="Sections" className="-mx-1 flex gap-1 overflow-x-auto border-b border-cream-300 px-1">
        {tabs.map((t) => {
          const active = t.exact ? path === t.href : path.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? 'page' : undefined}
              className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-semibold transition ${
                active
                  ? 'border-turmeric-400 text-indigo-950'
                  : 'border-transparent text-ink-500 hover:text-indigo-950'
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Sections" className="flex flex-wrap gap-2">
      {tabs.map((t) => {
        const active = t.exact ? path === t.href : path.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? 'page' : undefined}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition ${
              active
                ? 'bg-indigo-950 text-white shadow-sm'
                : 'border border-cream-400 bg-white text-indigo-950 hover:border-indigo-900/40 hover:bg-cream-50'
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
