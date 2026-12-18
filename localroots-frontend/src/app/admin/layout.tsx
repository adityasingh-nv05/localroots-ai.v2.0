import { requireUser } from '@/lib/guards';
import { PageHeader } from '@/components/ui';
import { TabNav } from '@/components/TabNav';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireUser(['admin'], '/admin');
  return (
    <div className="container-page py-8">
      <PageHeader title="Admin" subtitle="Verify businesses, moderate reviews and manage users." />
      <TabNav tabs={[{ href: '/admin', label: 'Verification queue', exact: true }, { href: '/admin/businesses', label: 'All businesses' }, { href: '/admin/users', label: 'Users' }, { href: '/admin/audit', label: 'Audit log' }]} />
      <div className="mt-6">{children}</div>
    </div>
  );
}
