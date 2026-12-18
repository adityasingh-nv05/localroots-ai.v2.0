'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function Footer() {
  const path = usePathname() || '/';
  // Vendor workspace has its own dark sidebar shell; /map is full dark canvas
  if (path.startsWith('/dashboard/') && !path.startsWith('/dashboard/new')) {
    return null;
  }
  return (
    <footer className="bg-indigo-950 text-indigo-200">
      <div className="container-wide flex flex-col gap-4 py-7 text-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href="/" className="whitespace-nowrap font-display text-sm font-bold text-white">
            LocalRoots AI
          </Link>
          <span className="text-indigo-400">·</span>
          <Link href="/map" className="whitespace-nowrap hover:text-white">India map</Link>
          <Link href="/explore" className="whitespace-nowrap hover:text-white">Explore</Link>
          <Link href="/stories" className="whitespace-nowrap hover:text-white">Stories</Link>
          <Link href="/artisans" className="whitespace-nowrap hover:text-white">Artisans</Link>
          <Link href="/register?vendor=1" className="whitespace-nowrap hover:text-white">List your business</Link>
        </div>
        <p className="text-indigo-300/80">
          Map boundaries from open dataset (CC BY 4.0) for preview; Survey of India outline required for launch.
        </p>
      </div>
    </footer>
  );
}
