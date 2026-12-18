import type { Metadata } from 'next';
import Link from 'next/link';
import { serverApi, ApiError } from '@/lib/server-api';
import { safely } from '@/lib/safe';
import type { Category, SearchResponse } from '@/lib/types';
import { ExploreFilters, type FilterValues } from '@/components/ExploreFilters';
import { ResultsView } from '@/components/ResultsView';
import { Alert, EmptyState, Pagination } from '@/components/ui';
import { toQuery } from '@/lib/format';

export const metadata: Metadata = { title: 'Explore local businesses' };

const KEYS = ['q', 'category', 'stateId', 'districtId', 'cityId', 'localityId', 'pincode', 'verifiedOnly', 'minRating', 'lat', 'lng', 'radiusKm', 'sort', 'page'] as const;

export default async function ExplorePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const sp: Record<string, string> = {};
  for (const k of KEYS) { const v = raw[k]; if (typeof v === 'string' && v) sp[k] = v; }

  const cats = await safely(() => serverApi<{ categories: Category[] }>('/categories').then((r) => r.categories), [] as Category[]);
  let data: SearchResponse | null = null; let error = '';
  try { data = await serverApi<SearchResponse>(`/businesses${toQuery({ ...sp, pageSize: 12 })}`); }
  catch (e) { error = e instanceof ApiError && e.status === 400 ? 'Some of the filters are not valid. Try resetting them.' : 'We could not load results right now. Please try again in a moment.'; }

  const initial: FilterValues = {
    q: sp.q ?? '', category: sp.category ?? '', pincode: sp.pincode ?? '', verifiedOnly: sp.verifiedOnly === 'true', minRating: sp.minRating ?? '', sort: sp.sort ?? 'relevance',
    geo: { stateId: sp.stateId ?? '', districtId: sp.districtId ?? '', cityId: sp.cityId ?? '', localityId: sp.localityId ?? '' },
    lat: sp.lat ?? '', lng: sp.lng ?? '', radiusKm: sp.radiusKm ?? '',
  };
  const { page: _p, ...paramsNoPage } = sp;

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl sm:text-3xl">Explore local businesses</h1>
      <p className="mt-1 text-sm text-ink-500">{data ? `${data.total} ${data.total === 1 ? 'business' : 'businesses'} found` : 'Search and filter by place, category and rating'}</p>
      <div className="mt-6 grid gap-6 md:grid-cols-[18rem_1fr]">
        <aside><ExploreFilters key={JSON.stringify(sp)} categories={cats.data} initial={initial} /></aside>
        <section aria-live="polite">
          {error && <Alert kind="error">{error}</Alert>}
          {data && data.results.length === 0 && (
            <EmptyState title="No businesses match yet" action={<Link className="btn-outline" href="/explore">Clear all filters</Link>}>
              Try fewer filters, a wider area, or a different spelling. Are you a business owner? <Link className="font-medium text-brand-700 hover:underline" href="/register?vendor=1">List yours</Link>.
            </EmptyState>)}
          {data && data.results.length > 0 && (<><ResultsView results={data.results} /><Pagination page={data.page} totalPages={data.totalPages} basePath="/explore" params={paramsNoPage} /></>)}
        </section>
      </div>
    </div>
  );
}
