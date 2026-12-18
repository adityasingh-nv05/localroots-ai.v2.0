import type { Metadata } from 'next';
import { requireUser } from '@/lib/guards';
import { serverApi } from '@/lib/server-api';
import type { Category } from '@/lib/types';
import { BusinessForm } from '@/components/BusinessForm';
import { PageHeader } from '@/components/ui';

export const metadata: Metadata = { title: 'Add a business' };
export default async function NewBusinessPage() {
  await requireUser(['vendor'], '/dashboard/new');
  const { categories } = await serverApi<{ categories: Category[] }>('/categories');
  return <div className="container-page max-w-3xl py-8"><PageHeader title="Add your business" subtitle="Start with the basics. You can add photos and products afterwards." /><BusinessForm categories={categories} /></div>;
}
