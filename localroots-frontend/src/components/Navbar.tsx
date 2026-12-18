'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import type { User } from '@/lib/types';
import { Logo } from './Logo';
import { LogoutButton } from './LogoutButton';

export function Navbar({ user }: { user: User | null }) {
  const path = usePathname() || '/';
  // Hide top navbar inside the full-height Vendor Dashboard workspace (it has its own dark indigo sidebar!)
  if (path.startsWith('/dashboard/') && !path.startsWith('/dashboard/new')) {
    return null;
  }
  const dark = path === '/map';

  const navLinks = [
    { href: '/map', label: 'Map', active: path === '/map' },
    { href: '/explore', label: 'Explore', active: path.startsWith('/explore') || path.startsWith('/business') || path.startsWith('/states') },
    { href: '/stories', label: 'Stories', active: path.startsWith('/stories') },
    { href: '/artisans', label: 'Artisans', active: path.startsWith('/artisans') },
    {
      href: user?.role === 'admin' ? '/admin' : user ? '/dashboard' : '/register?vendor=1',
      label: user?.role === 'admin' ? 'Admin' : user?.role === 'vendor' ? 'My businesses' : 'List your business',
      active: path.startsWith('/admin') || path.startsWith('/dashboard'),
    },
  ];

  return (
    <header
      className={`sticky top-0 z-40 transition-colors ${
        dark
          ? 'border-b border-white/10 bg-indigo-950/90 backdrop-blur-md text-white'
          : 'border-b border-cream-300/80 bg-cream-50/95 backdrop-blur-md text-indigo-950'
      }`}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-turmeric-400 focus:px-3 focus:py-2 focus:text-indigo-950"
      >
        Skip to content
      </a>
      <div className="container-wide flex h-16 items-center justify-between gap-4">
        <Logo dark={dark} />

        <nav aria-label="Main" className="hidden items-center gap-6 md:flex">
          <div className="flex items-center gap-5">
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={l.active ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium transition ${
                  dark
                    ? l.active
                      ? 'text-white'
                      : 'text-indigo-200 hover:text-white'
                    : l.active
                      ? 'text-indigo-950'
                      : 'text-ink-700 hover:text-indigo-950'
                }`}
              >
                {l.label}
                {l.active && (
                  <span className="absolute -bottom-1 left-0 right-0 h-[2.5px] rounded-full bg-turmeric-400" />
                )}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2.5">
            {user ? (
              <>
                <span className={`hidden text-sm lg:inline ${dark ? 'text-indigo-200' : 'text-ink-500'}`}>
                  Hi, {user.fullName.split(' ')[0]}
                </span>
                <LogoutButton dark={dark} />
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className={dark ? 'btn-outline-dark px-4 py-2' : 'btn-outline px-4 py-2'}
                >
                  Log in
                </Link>
                <Link href="/register" className="btn-turmeric px-4 py-2">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </nav>

        <details className="relative md:hidden">
          <summary
            className={`inline-flex cursor-pointer list-none items-center justify-center rounded-lg p-2 ${
              dark ? 'text-white hover:bg-white/10' : 'text-indigo-950 hover:bg-indigo-900/5'
            }`}
            aria-label="Menu"
          >
            <Menu className="h-5 w-5" />
          </summary>
          <div
            className={`absolute right-0 mt-2 flex w-60 flex-col gap-1 rounded-xl p-2 shadow-lift ring-1 ${
              dark
                ? 'bg-indigo-900 text-white ring-white/15'
                : 'bg-cream-50 text-indigo-950 ring-cream-300'
            }`}
          >
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium ${
                  l.active
                    ? dark
                      ? 'bg-white/10 text-turmeric-300'
                      : 'bg-cream-200 text-indigo-950'
                    : dark
                      ? 'hover:bg-white/5'
                      : 'hover:bg-cream-200/70'
                }`}
              >
                {l.label}
              </Link>
            ))}
            <div className="my-1 border-t border-current opacity-10" />
            {user ? (
              <LogoutButton dark={dark} />
            ) : (
              <div className="flex flex-col gap-1.5 pt-1">
                <Link href="/login" className={dark ? 'btn-outline-dark' : 'btn-outline'}>
                  Log in
                </Link>
                <Link href="/register" className="btn-turmeric">
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </details>
      </div>
    </header>
  );
}
