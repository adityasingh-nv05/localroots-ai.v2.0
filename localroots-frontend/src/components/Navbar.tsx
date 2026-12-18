import Link from 'next/link';
import { Menu, Sprout } from 'lucide-react';
import { getCurrentUser } from '@/lib/server-api';
import { LogoutButton } from './LogoutButton';

export async function Navbar() {
  const user = await getCurrentUser();
  const links = (
    <>
      <Link href="/explore" className="btn-ghost">Explore</Link>
      {user?.role === 'admin' && <Link href="/admin" className="btn-ghost">Admin</Link>}
      {user && user.role !== 'admin' && <Link href="/dashboard" className="btn-ghost">{user.role === 'vendor' ? 'My businesses' : 'List your business'}</Link>}
      {!user && <Link href="/register?vendor=1" className="btn-ghost">List your business</Link>}
    </>
  );
  return (
    <header className="sticky top-0 z-30 border-b border-ink-100 bg-white/95 backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-brand-700">
          <Sprout className="h-6 w-6 text-brand-600" aria-hidden /> LocalRoots <span className="rounded bg-saffron-100 px-1.5 text-xs font-bold text-saffron-700">AI</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 sm:flex">
          {links}
          {user ? (
            <>
              <span className="mx-2 hidden text-sm text-ink-500 md:inline">Hi, {user.fullName.split(' ')[0]}</span>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/login" className="btn-outline">Log in</Link>
              <Link href="/register" className="btn-primary">Sign up</Link>
            </>
          )}
        </nav>
        {/* phone menu: plain HTML <details>, works without JavaScript */}
        <details className="relative sm:hidden">
          <summary className="btn-ghost cursor-pointer list-none" aria-label="Menu"><Menu className="h-5 w-5" /></summary>
          <div className="absolute right-0 mt-2 flex w-56 flex-col gap-1 rounded-xl bg-white p-2 shadow-lg ring-1 ring-ink-100">
            {links}
            {user ? <LogoutButton /> : (<><Link href="/login" className="btn-outline">Log in</Link><Link href="/register" className="btn-primary">Sign up</Link></>)}
          </div>
        </details>
      </div>
    </header>
  );
}
