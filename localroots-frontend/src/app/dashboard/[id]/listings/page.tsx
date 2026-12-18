import { notFound } from 'next/navigation';
import { loadMyBusiness } from '@/lib/guards';
import { ListingsManager } from '@/components/ListingsManager';

export default async function ListingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await loadMyBusiness(id);
  if (!data) notFound();
  return <div className="max-w-4xl"><ListingsManager businessId={id} listings={data.listings} /></div>;
}
