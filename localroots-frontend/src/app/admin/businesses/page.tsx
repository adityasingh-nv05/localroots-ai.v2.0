import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/guards';
import { serverApi } from '@/lib/server-api';
import type { AdminBusinessRow } from '@/lib/types';
import { dateShort, toQuery } from '@/lib/format';
import { EmptyState, PublishBadge, StatusBadge } from '@/components/ui';

export const metadata: Metadata = { title: 'All businesses · Admin' };

export default async function AdminBusinesses({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  await requireUser(['admin'], '/admin/businesses');
  const sp = await searchParams;
  const status = ['all', 'published', 'unpublished'].includes(sp.status ?? '') ? sp.status! : 'all';
  const page = Math.max(1, Number(sp.page) || 1);
  const q = (sp.q ?? '').slice(0, 100);
  const { businesses } = await serverApi<{ businesses: AdminBusinessRow[] }>(`/admin/businesses${toQuery({ status, q, page })}`, { auth: true });
  return (
    <div>
      {/* a plain GET form: works without JavaScript */}
      <form className="mb-4 flex flex-wrap items-end gap-3" role="search">
        <div><label htmlFor="aq" className="label">Name</label><input id="aq" name="q" defaultValue={q} className="input" /></div>
        <div><label htmlFor="as" className="label">Status</label><select id="as" name="status" defaultValue={status} className="input"><option value="all">All</option><option value="published">Published</option><option value="unpublished">Not published</option></select></div>
        <button className="btn-primary">Filter</button>
      </form>
      {businesses.length === 0 ? <EmptyState title="No businesses found" /> : (
        <div className="card overflow-x-auto"><table className="w-full text-sm">
          <thead><tr className="border-b border-ink-100 text-left text-ink-500"><th className="p-3 font-medium">Business</th><th className="p-3 font-medium">Place</th><th className="p-3 font-medium">Status</th><th className="p-3 font-medium">Added</th></tr></thead>
          <tbody>{businesses.map((b) => (
            <tr key={b.id} className="border-b border-ink-100 last:border-0">
              <td className="p-3"><Link className="font-medium text-brand-700 hover:underline" href={`/admin/businesses/${b.id}`}>{b.name}</Link></td>
              <td className="p-3 text-ink-700">{b.city}, {b.state}</td>
              <td className="p-3"><div className="flex flex-wrap gap-1.5"><PublishBadge active={b.is_active} /><StatusBadge status={b.verification_status} /></div></td>
              <td className="p-3 text-ink-500">{dateShort(b.created_at)}</td></tr>))}</tbody></table></div>)}
      <nav className="mt-4 flex justify-between text-sm" aria-label="Pagination">
        {page > 1 ? <Link className="btn-outline" href={`/admin/businesses${toQuery({ q, status, page: page - 1 })}`}>← Previous</Link> : <span />}
        {businesses.length === 50 && <Link className="btn-outline" href={`/admin/businesses${toQuery({ q, status, page: page + 1 })}`}>Next →</Link>}
      </nav>
    </div>
  );
}
