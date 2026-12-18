import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/guards';
import { serverApi } from '@/lib/server-api';
import type { AuditEntry } from '@/lib/types';
import { dateTime } from '@/lib/format';

export const metadata: Metadata = { title: 'Audit log · Admin' };

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireUser(['admin'], '/admin/audit');
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const { entries } = await serverApi<{ entries: AuditEntry[] }>(`/admin/audit-log?page=${page}`, { auth: true });
  return (
    <div>
      <p className="mb-3 text-sm text-ink-500">Every sensitive action (approvals, publishing, role changes) is recorded here and cannot be edited.</p>
      <div className="card overflow-x-auto"><table className="w-full text-sm">
        <thead><tr className="border-b border-ink-100 text-left text-ink-500"><th className="p-3 font-medium">When</th><th className="p-3 font-medium">Action</th><th className="p-3 font-medium">Target</th><th className="p-3 font-medium">Details</th></tr></thead>
        <tbody>{entries.map((e) => (
          <tr key={e.id} className="border-b border-ink-100 align-top last:border-0">
            <td className="whitespace-nowrap p-3 text-ink-500">{dateTime(e.created_at)}</td><td className="p-3 font-mono text-xs">{e.action}</td>
            <td className="p-3 text-xs text-ink-700">{e.target_type === 'business' && e.target_id ? <Link className="text-brand-700 hover:underline" href={`/admin/businesses/${e.target_id}`}>business</Link> : e.target_type ?? '—'}</td>
            <td className="max-w-xs break-words p-3 text-xs text-ink-500">{e.details && Object.keys(e.details).length ? JSON.stringify(e.details) : ''}</td></tr>))}</tbody></table></div>
      <nav className="mt-4 flex justify-between text-sm" aria-label="Pagination">
        {page > 1 ? <Link className="btn-outline" href={`/admin/audit?page=${page - 1}`}>← Newer</Link> : <span />}
        {entries.length === 100 && <Link className="btn-outline" href={`/admin/audit?page=${page + 1}`}>Older →</Link>}
      </nav>
    </div>
  );
}
