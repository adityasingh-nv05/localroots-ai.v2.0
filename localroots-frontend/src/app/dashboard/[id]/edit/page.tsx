import { notFound, redirect } from 'next/navigation';
import { loadMyBusiness } from '@/lib/guards';
import { serverApi } from '@/lib/server-api';
import type { Category } from '@/lib/types';
import { BusinessForm } from '@/components/BusinessForm';

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await loadMyBusiness(id);
  if (!data) notFound();
  if (data.myRole === 'staff') redirect(`/dashboard/${id}`);
  const { categories } = await serverApi<{ categories: Category[] }>('/categories');
  return <div className="max-w-3xl"><BusinessForm categories={categories} business={data.business} /></div>;
}
