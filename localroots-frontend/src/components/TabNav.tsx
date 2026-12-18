'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function TabNav({ tabs }: { tabs: { href: string; label: string; exact?: boolean }[] }) {
  const path = usePathname();
  return (
    <nav aria-label="Sections" className="-mx-1 flex gap-1 overflow-x-auto border-b border-ink-100 px-1">
      {tabs.map((t) => {
        const active = t.exact ? path === t.href : path.startsWith(t.href);
        return <Link key={t.href} href={t.href} aria-current={active ? 'page' : undefined}
          className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium ${active ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-500 hover:text-ink-900'}`}>{t.label}</Link>;
      })}
    </nav>
  );
}
