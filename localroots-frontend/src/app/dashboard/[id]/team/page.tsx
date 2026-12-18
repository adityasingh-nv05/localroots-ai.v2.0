import { notFound, redirect } from 'next/navigation';
import { loadMyBusiness, requireUser } from '@/lib/guards';
import { serverApi } from '@/lib/server-api';
import type { Member } from '@/lib/types';
import { TeamManager } from '@/components/TeamManager';

export default async function TeamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(['vendor'], `/dashboard/${id}/team`);
  const data = await loadMyBusiness(id);
  if (!data) notFound();
  if (data.myRole === 'staff') redirect(`/dashboard/${id}`);
  const { members } = await serverApi<{ members: Member[] }>(`/vendor/businesses/${id}/members`, { auth: true });
  return <div className="max-w-3xl"><TeamManager businessId={id} members={members} isOwner={data.myRole === 'owner'} /></div>;
}
