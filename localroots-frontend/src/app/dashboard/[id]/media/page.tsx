import { notFound, redirect } from 'next/navigation';
import { loadMyBusiness } from '@/lib/guards';
import { MediaManager } from '@/components/MediaManager';

export default async function MediaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await loadMyBusiness(id);
  if (!data) notFound();
  if (data.myRole === 'staff') redirect(`/dashboard/${id}`);
  return <div className="max-w-4xl"><MediaManager businessId={id} media={data.media} /></div>;
}
