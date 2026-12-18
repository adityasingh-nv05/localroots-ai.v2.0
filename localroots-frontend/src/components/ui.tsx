import Link from 'next/link';
import { AlertCircle, CheckCircle2, Info, Loader2, ShieldCheck, Clock, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import type { VerificationStatus } from '@/lib/types';
import { toQuery } from '@/lib/format';

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'success' | 'info' | 'warning'; children: ReactNode }) {
  const styles = {
    error: 'bg-madder-50 text-madder-700 ring-madder-200',
    success: 'bg-teal-50 text-teal-700 ring-teal-200',
    info: 'bg-indigo-50 text-indigo-800 ring-indigo-200',
    warning: 'bg-turmeric-50 text-turmeric-700 ring-turmeric-200',
  }[kind];
  const Icon = { error: AlertCircle, success: CheckCircle2, info: Info, warning: AlertCircle }[kind];
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`flex gap-2 rounded-lg px-3 py-2.5 text-sm ring-1 ${styles}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return <span className="inline-flex items-center gap-2 text-sm text-ink-500" role="status"><Loader2 className="h-4 w-4 animate-spin" aria-hidden />{label}…</span>;
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <h3 className="font-display text-xl text-indigo-950">{title}</h3>
      {children && <p className="mt-1 max-w-md text-sm text-ink-500">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="font-display text-3xl font-bold text-indigo-950 sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function VerifiedBadge({ small = false }: { small?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-teal-500 font-semibold text-white shadow-sm ${
        small ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-sm'
      }`}
      title="Checked by LocalRoots against our verification standards"
    >
      <ShieldCheck className={small ? 'h-3.5 w-3.5' : 'h-4 w-4'} aria-hidden /> Verified
    </span>
  );
}

const STATUS_STYLE: Record<VerificationStatus, { label: string; cls: string; Icon: any }> = {
  unverified: { label: 'Almost ready', cls: 'bg-turmeric-100 text-turmeric-700', Icon: Info },
  pending: { label: 'Waiting for review', cls: 'bg-teal-50 text-teal-700 ring-1 ring-teal-200', Icon: Clock },
  verified: { label: 'Verified', cls: 'bg-teal-500 text-white', Icon: ShieldCheck },
  rejected: { label: 'Needs changes', cls: 'bg-madder-50 text-madder-700 ring-1 ring-madder-200', Icon: XCircle },
};
export function StatusBadge({ status }: { status: VerificationStatus }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${s.cls}`}>
      <s.Icon className="h-3.5 w-3.5" aria-hidden />
      {s.label}
    </span>
  );
}

export function PublishBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
        active ? 'bg-teal-50 text-teal-700 ring-1 ring-teal-200' : 'bg-indigo-100 text-indigo-800'
      }`}
    >
      {active ? 'Live' : 'Not published'}
    </span>
  );
}

export function Pagination({
  page,
  totalPages,
  basePath,
  params,
}: {
  page: number;
  totalPages: number;
  basePath: string;
  params: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;
  const href = (p: number) => `${basePath}${toQuery({ ...params, page: p === 1 ? undefined : p })}`;
  return (
    <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-3 text-sm">
      {page > 1 ? <Link className="btn-outline" href={href(page - 1)}>← Previous</Link> : <span />}
      <span className="text-ink-500">Page {page} of {totalPages}</span>
      {page < totalPages ? <Link className="btn-indigo" href={href(page + 1)}>Next →</Link> : <span />}
    </nav>
  );
}
