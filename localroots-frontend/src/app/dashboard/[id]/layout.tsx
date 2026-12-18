import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { loadMyBusiness, requireUser } from '@/lib/guards';
import { PublishBadge, StatusBadge } from '@/components/ui';
import { TabNav } from '@/components/TabNav';

export default async function BusinessLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUser(['vendor'], `/dashboard/${id}`);
  const data = await loadMyBusiness(id);
  if (!data) notFound();
  const b = data.business, owner = data.myRole === 'owner';
  const tabs = [
    { href: `/dashboard/${id}`, label: 'Overview', exact: true },
    ...(data.myRole !== 'staff' ? [{ href: `/dashboard/${id}/edit`, label: 'Details' }] : []),
    ...(data.myRole !== 'staff' ? [{ href: `/dashboard/${id}/media`, label: 'Photos & videos' }] : []),
    { href: `/dashboard/${id}/listings`, label: 'Products & services' },
    ...(data.myRole !== 'staff' ? [{ href: `/dashboard/${id}/team`, label: 'Team' }] : []),
    ...(data.myRole !== 'staff' ? [{ href: `/dashboard/${id}/billing`, label: 'Plan & billing' }] : []),
  ];
  void owner;
  return (
    <div className="container-page py-8">
      <Link href="/dashboard" className="mb-3 inline-flex items-center gap-1 text-sm text-ink-500 hover:text-brand-700"><ArrowLeft className="h-4 w-4" aria-hidden /> All businesses</Link>
      <div className="mb-4 flex flex-wrap items-center gap-3"><h1 className="text-2xl sm:text-3xl">{b.name}</h1><PublishBadge active={b.is_active} /><StatusBadge status={b.verification_status} /></div>
      <TabNav tabs={tabs} />
      <div className="mt-6">{children}</div>
    </div>
  );
}
