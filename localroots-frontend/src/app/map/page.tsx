import type { Metadata } from 'next';
import { serverApi } from '@/lib/server-api';
import { safely } from '@/lib/safe';
import type { MapPlaceRow } from '@/lib/types';
import { INDIA_MAP_SEED_DOTS, type MapDotPlace } from '@/lib/showcase';
import { IndiaMapExplorer } from '@/components/IndiaMapExplorer';

export const metadata: Metadata = {
  title: 'India Map — Around you',
  description: 'Explore local businesses across all 28 states and 8 union territories on an interactive category-coloured India map.',
};

export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const initialCategory = typeof sp.category === 'string' ? sp.category : undefined;

  const liveRes = await safely(
    () => serverApi<{ places: MapPlaceRow[] }>('/map/places').then((r) => r.places),
    [] as MapPlaceRow[],
  );

  const liveDots: MapDotPlace[] = liveRes.data.map((p) => ({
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

  const places = [...liveDots, ...INDIA_MAP_SEED_DOTS];

  return <IndiaMapExplorer initialPlaces={places} initialCategory={initialCategory} />;
}
