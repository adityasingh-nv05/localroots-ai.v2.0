import type { Metadata } from 'next';
import { serverApi } from '@/lib/server-api';
import { safely } from '@/lib/safe';
import type { MapPlaceRow, SearchResponse } from '@/lib/types';
import { INDIA_MAP_SEED_DOTS, SHOWCASE_BUSINESSES, type MapDotPlace } from '@/lib/showcase';
import { toQuery } from '@/lib/format';
import { ExploreWorkbench } from '@/components/ExploreWorkbench';

export const metadata: Metadata = {
  title: 'Explore local places',
  description: 'Search and filter verified local shops, kitchens, weavers, and services across India.',
};

const KEYS = ['q', 'category', 'categories', 'stateCode', 'stateId', 'districtId', 'cityId', 'localityId', 'pincode', 'verifiedOnly', 'minRating', 'lat', 'lng', 'radiusKm', 'sort', 'page'] as const;

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const sp: Record<string, string> = {};
  for (const k of KEYS) {
    const v = raw[k];
    if (typeof v === 'string' && v) sp[k] = v;
  }

  const [bizRes, mapRes] = await Promise.all([
    safely(
      () => serverApi<SearchResponse>(`/businesses${toQuery({ ...sp, pageSize: 24 })}`).then((r) => r.results),
      [],
    ),
    safely(
      () => serverApi<{ places: MapPlaceRow[] }>('/map/places').then((r) => r.places),
      [] as MapPlaceRow[],
    ),
  ]);

  const isLiveData = bizRes.data.length > 0;
  const initialResults = isLiveData ? bizRes.data : SHOWCASE_BUSINESSES;

  const liveDots: MapDotPlace[] = mapRes.data.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    categorySlug: p.category_slug,
    stateCode: p.state_code,
    city: p.city,
    lat: p.latitude,
    lng: p.longitude,
    rating: p.rating_avg,
    verified: p.is_verified,
  }));

  const initialCategories = sp.categories
    ? sp.categories.split(',').filter(Boolean)
    : sp.category
      ? [sp.category]
      : [];

  return (
    <ExploreWorkbench
      initialResults={initialResults}
      mapPlaces={[...liveDots, ...INDIA_MAP_SEED_DOTS]}
      initialQuery={sp.q ?? ''}
      initialCategories={initialCategories}
      initialStateCode={sp.stateCode ?? 'KA'}
      initialRadius={sp.radiusKm ?? '10'}
      initialSort={sp.sort ?? 'relevance'}
      initialVerifiedOnly={sp.verifiedOnly === 'true'}
      isLiveData={isLiveData}
    />
  );
}
