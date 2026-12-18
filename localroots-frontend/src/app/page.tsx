import Link from 'next/link';
import { BadgeCheck, MapPinned, MessageSquareHeart, Store } from 'lucide-react';
import { serverApi } from '@/lib/server-api';
import { safely } from '@/lib/safe';
import type { Category, SearchResponse } from '@/lib/types';
import { HomeSearch } from '@/components/HomeSearch';
import { BusinessCard } from '@/components/BusinessCard';
import { Alert } from '@/components/ui';

export default async function HomePage() {
  const [cats, top] = await Promise.all([
    safely(() => serverApi<{ categories: Category[] }>('/categories').then((r) => r.categories), [] as Category[]),
    safely(() => serverApi<SearchResponse>('/businesses?sort=rating&pageSize=6').then((r) => r.results), []),
  ]);
  const down = cats.failed && top.failed;

  return (
    <>
      <section className="bg-gradient-to-b from-brand-50 to-ink-50">
        <div className="container-page py-14 text-center sm:py-20">
          <p className="mx-auto mb-3 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
            <BadgeCheck className="h-4 w-4" aria-hidden /> Genuine local businesses, checked by people
          </p>
          <h1 className="mx-auto max-w-3xl text-3xl leading-tight sm:text-5xl">Discover the best of <span className="text-brand-600">local India</span>, right around you</h1>
          <p className="mx-auto mt-4 max-w-2xl text-ink-700">Shops, food, services and hidden hotspots across every state and union territory, with honest reviews and a Verified badge you can trust.</p>
          <HomeSearch categories={cats.data} />
          {down && <div className="mx-auto mt-6 max-w-xl text-left"><Alert kind="warning">The LocalRoots server is not reachable right now, so some content cannot be shown. Please try again in a moment.</Alert></div>}
        </div>
      </section>

      {cats.data.length > 0 && (
        <section className="container-page py-10" aria-labelledby="cats">
          <h2 id="cats" className="mb-4 text-xl">Browse by category</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {cats.data.map((c) => (
              <li key={c.id}><Link href={`/explore?category=${c.slug}`} className="card flex h-full items-center gap-2 px-4 py-3 text-sm font-medium hover:bg-brand-50"><Store className="h-4 w-4 shrink-0 text-brand-600" aria-hidden />{c.name}</Link></li>
            ))}
          </ul>
        </section>
      )}

      <section className="container-page py-6" aria-labelledby="top">
        <div className="mb-4 flex items-end justify-between"><h2 id="top" className="text-xl">Top rated businesses</h2><Link href="/explore?sort=rating" className="text-sm font-medium text-brand-700 hover:underline">See all →</Link></div>
        {top.data.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{top.data.map((b) => <BusinessCard key={b.id} b={b} />)}</div>
        ) : !down && (
          <div className="card p-8 text-center text-sm text-ink-500">No businesses are listed yet. <Link className="font-medium text-brand-700 hover:underline" href="/register?vendor=1">Be the first to list yours →</Link></div>
        )}
      </section>

      <section className="container-page py-12" aria-labelledby="how">
        <h2 id="how" className="mb-6 text-center text-xl">Why people trust LocalRoots</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { Icon: BadgeCheck, t: 'Verified, not just listed', d: 'A business only gets the Verified badge after our team checks its identity, location, contacts and photos. Owners can never verify themselves.' },
            { Icon: MessageSquareHeart, t: 'Genuine reviews', d: 'One review per person, from verified emails. Business owners and their teams cannot review their own shop.' },
            { Icon: MapPinned, t: 'Local, down to your PIN code', d: 'Search by state, district, city, locality or PIN code, or find places on the map near you.' },
          ].map(({ Icon, t, d }) => (
            <div key={t} className="card p-5"><Icon className="h-7 w-7 text-brand-600" aria-hidden /><h3 className="mt-3 text-base">{t}</h3><p className="mt-1 text-sm text-ink-500">{d}</p></div>
          ))}
        </div>
      </section>

      <section className="container-page pb-4">
        <div className="rounded-2xl bg-brand-700 px-6 py-10 text-center text-white">
          <h2 className="text-2xl">Run a local business?</h2>
          <p className="mx-auto mt-2 max-w-xl text-brand-100">List it for free with a one-month trial. Add photos, products and your location, and get found by people nearby.</p>
          <Link href="/register?vendor=1" className="btn-accent mt-5">List your business</Link>
        </div>
      </section>
    </>
  );
}
