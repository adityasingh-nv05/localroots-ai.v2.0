import { requireUser } from '@/lib/guards';
import { TabNav } from '@/components/TabNav';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireUser(['admin'], '/admin');
  return (
    <div className="container-wide py-8">
      <TabNav
        variant="pills"
        tabs={[
          { href: '/admin', label: 'Verification queue', exact: true },
          { href: '/admin/businesses', label: 'All businesses' },
          { href: '/admin/users', label: 'Users' },
          { href: '/admin/audit', label: 'Audit log' },
        ]}
      />
      <div className="mt-6">{children}</div>
    </div>
  );
}
