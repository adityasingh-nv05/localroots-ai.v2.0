import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/guards';
import { serverApi } from '@/lib/server-api';
import type { QueueItem } from '@/lib/types';
import { dateTime } from '@/lib/format';
import { EmptyState } from '@/components/ui';

export const metadata: Metadata = { title: 'Verification queue · Admin' };

export default async function QueuePage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireUser(['admin'], '/admin');
  const sp = await searchParams;
  const status = ['pending', 'approved', 'rejected'].includes(sp.status ?? '') ? sp.status! : 'pending';
  const { requests } = await serverApi<{ requests: QueueItem[] }>(`/admin/verification-requests?status=${status}`, { auth: true });
  return (
    <div>
      <div className="mb-4 inline-flex rounded-lg bg-white p-1 ring-1 ring-ink-100" role="tablist">
        {['pending', 'approved', 'rejected'].map((s) => <Link key={s} href={s === 'pending' ? '/admin' : `/admin?status=${s}`} role="tab" aria-selected={s === status}
          className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize ${s === status ? 'bg-brand-600 text-white' : 'text-ink-700 hover:bg-ink-50'}`}>{s}</Link>)}
      </div>
      {requests.length === 0 ? <EmptyState title={status === 'pending' ? 'Nothing waiting for review' : `No ${status} requests`}>{status === 'pending' ? 'New verification requests from vendors will appear here.' : undefined}</EmptyState> : (
        <ul className="space-y-3">
          {requests.map((r) => (
            <li key={r.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0"><p className="font-semibold">{r.business_name}</p>
                <p className="text-sm text-ink-500">Requested by {r.submitted_by_name} · {dateTime(r.created_at)}</p>
                {r.evidence?.registrationNumber && <p className="text-sm text-ink-700">{String(r.evidence.registrationType ?? 'registration').toUpperCase()}: {String(r.evidence.registrationNumber)}</p>}</div>
              <Link className="btn-primary" href={`/admin/businesses/${r.business_id}`}>{status === 'pending' ? 'Review' : 'Open'}</Link>
            </li>))}
        </ul>)}
    </div>
  );
}
