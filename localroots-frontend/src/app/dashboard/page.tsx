import type { Metadata } from 'next';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { requireUser } from '@/lib/guards';
import { serverApi } from '@/lib/server-api';
import type { VendorBusinessRow } from '@/lib/types';
import { dateShort } from '@/lib/format';
import { BecomeVendor } from '@/components/BecomeVendor';
import { EmptyState, PageHeader, PublishBadge, StatusBadge } from '@/components/ui';

export const metadata: Metadata = { title: 'My businesses' };

export default async function DashboardPage() {
  const user = await requireUser(['customer', 'vendor']);
  if (user.role === 'customer') return <div className="container-page py-8"><PageHeader title="Business dashboard" /><BecomeVendor emailVerified={user.emailVerified} /></div>;

  const { businesses } = await serverApi<{ businesses: VendorBusinessRow[] }>('/vendor/businesses', { auth: true });
  return (
    <div className="container-page py-8">
      <PageHeader title="My businesses" subtitle="Manage your listings, photos, products and team."
        actions={<Link className="btn-primary" href="/dashboard/new"><Plus className="h-4 w-4" aria-hidden /> Add business</Link>} />
      {businesses.length === 0
        ? <EmptyState title="You have not added a business yet" action={<Link className="btn-primary" href="/dashboard/new">Add your first business</Link>}>It takes a few minutes. You can save it as a draft and finish later. Nothing is public until our team publishes it.</EmptyState>
        : <ul className="grid gap-4 md:grid-cols-2">
            {businesses.map((b) => (
              <li key={b.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-2"><h2 className="text-lg">{b.name}</h2><span className="text-xs capitalize text-ink-500">{b.my_role}</span></div>
                <div className="mt-2 flex flex-wrap gap-2"><PublishBadge active={b.is_active} /><StatusBadge status={b.verification_status} /></div>
                {b.subscription_status === 'trialing' && b.trial_ends_at && <p className="mt-2 text-xs text-ink-500">Free trial until {dateShort(b.trial_ends_at)}</p>}
                <div className="mt-4 flex flex-wrap gap-2"><Link className="btn-primary" href={`/dashboard/${b.id}`}>Manage</Link>{b.is_active && <Link className="btn-outline" href={`/business/${b.slug}`}>View public page</Link>}</div>
              </li>))}
          </ul>}
    </div>
  );
}
