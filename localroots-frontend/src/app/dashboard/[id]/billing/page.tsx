import { notFound, redirect } from 'next/navigation';
import { loadMyBusiness, requireUser } from '@/lib/guards';
import { serverApi } from '@/lib/server-api';
import type { Subscription } from '@/lib/types';
import { BillingPanel } from '@/components/BillingPanel';

export default async function BillingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(['vendor']);
  const data = await loadMyBusiness(id);
  if (!data) notFound();
  if (data.myRole === 'staff') redirect(`/dashboard/${id}`);
  const [plans, bill] = await Promise.all([
    serverApi<{ billingEnabled: boolean; plans: { plan: string; available: boolean }[] }>('/billing/plans'),
    serverApi<{ subscription: Subscription | null; payments: { id: string; amount_paise: number; currency: string; status: string; created_at: string }[] }>(`/billing/businesses/${id}`, { auth: true }),
  ]);
  return <div className="max-w-3xl"><BillingPanel businessId={id} subscription={bill.subscription} payments={bill.payments} billingEnabled={plans.billingEnabled} plans={plans.plans}
    isOwner={data.myRole === 'owner'} userName={user.fullName} userEmail={user.email} /></div>;
}
