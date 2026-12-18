import Link from 'next/link';
import { Sprout } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-ink-100 bg-white">
      <div className="container-page flex flex-col gap-4 py-8 text-sm text-ink-500 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 font-semibold text-brand-700"><Sprout className="h-5 w-5" aria-hidden /> LocalRoots AI</p>
        <p>Discover genuine local businesses across India.</p>
        <nav aria-label="Footer" className="flex gap-4">
          <Link href="/explore" className="hover:text-brand-700">Explore</Link>
          <Link href="/register?vendor=1" className="hover:text-brand-700">List your business</Link>
        </nav>
      </div>
    </footer>
  );
}
