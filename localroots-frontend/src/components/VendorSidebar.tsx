'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Logo } from './Logo';

export function VendorSidebar({
  items,
  userName,
}: {
  items: { href: string; label: string; exact?: boolean }[];
  userName: string;
}) {
  const path = usePathname() || '';

  return (
    <aside className="flex w-full flex-col bg-indigo-950 text-indigo-100 md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0">
      <div className="px-5 py-6">
        <Logo dark />
      </div>

      <nav aria-label="Vendor navigation" className="flex flex-row gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-visible md:pb-0">
        {items.map((item) => {
          const active = item.exact ? path === item.href : path.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`whitespace-nowrap rounded-lg px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? 'border-l-2 border-turmeric-400 bg-indigo-800/80 text-white'
                  : 'text-indigo-200/85 hover:bg-white/5 hover:text-white'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="hidden border-t border-white/10 px-5 py-5 text-xs md:block">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-indigo-300 hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> All businesses
        </Link>
        <p className="mt-3 text-indigo-300/75">Signed in as {userName}</p>
      </div>
    </aside>
  );
}
