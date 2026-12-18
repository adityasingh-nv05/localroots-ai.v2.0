import { notFound } from 'next/navigation';
import { loadMyBusiness, requireUser } from '@/lib/guards';
import { PublishBadge, StatusBadge } from '@/components/ui';
import { VendorSidebar } from '@/components/VendorSidebar';

export default async function BusinessLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser(['vendor'], `/dashboard/${id}`);
  const data = await loadMyBusiness(id);
  if (!data) notFound();
  const b = data.business;

  const navItems = [
    { href: `/dashboard/${id}`, label: 'Overview', exact: true },
    ...(data.myRole !== 'staff' ? [{ href: `/dashboard/${id}/edit`, label: 'Details' }] : []),
    ...(data.myRole !== 'staff' ? [{ href: `/dashboard/${id}/media`, label: 'Photos and videos' }] : []),
    { href: `/dashboard/${id}/listings`, label: 'Products' },
    ...(data.myRole !== 'staff' ? [{ href: `/dashboard/${id}/team`, label: 'Team' }] : []),
    ...(data.myRole !== 'staff' ? [{ href: `/dashboard/${id}/billing`, label: 'Plan and billing' }] : []),
  ];

  return (
    <div className="flex min-h-screen flex-col bg-cream-100 md:flex-row">
      <VendorSidebar items={navItems} userName={user.fullName} />
      <div className="min-w-0 flex-1 px-5 py-8 sm:px-8 lg:px-10">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-bold text-indigo-950 sm:text-4xl">{b.name}</h1>
          <PublishBadge active={b.is_active} />
          <StatusBadge status={b.verification_status} />
        </div>
        {children}
      </div>
    </div>
  );
}
