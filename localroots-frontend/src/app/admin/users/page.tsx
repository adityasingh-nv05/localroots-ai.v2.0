import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/guards';
import { getCurrentUser, serverApi } from '@/lib/server-api';
import type { AdminUser } from '@/lib/types';
import { dateShort, toQuery } from '@/lib/format';
import { UserActions } from '@/components/AdminActions';

export const metadata: Metadata = { title: 'Users · Admin' };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ role?: string; page?: string }> }) {
  await requireUser(['admin'], '/admin/users');
  const sp = await searchParams;
  const role = ['customer', 'vendor', 'admin'].includes(sp.role ?? '') ? sp.role! : '';
  const page = Math.max(1, Number(sp.page) || 1);
  const [me, { users }] = await Promise.all([getCurrentUser(), serverApi<{ users: AdminUser[] }>(`/admin/users${toQuery({ role, page })}`, { auth: true })]);
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">{['', 'customer', 'vendor', 'admin'].map((r) => <Link key={r} href={`/admin/users${toQuery({ role: r })}`} className={`rounded-full px-3 py-1 text-sm font-medium capitalize ${r === role ? 'bg-brand-600 text-white' : 'bg-white text-ink-700 ring-1 ring-ink-100 hover:bg-ink-50'}`}>{r || 'All'}</Link>)}</div>
      <div className="card overflow-x-auto"><table className="w-full text-sm">
        <thead><tr className="border-b border-ink-100 text-left text-ink-500"><th className="p-3 font-medium">Name</th><th className="p-3 font-medium">Role</th><th className="p-3 font-medium">Email</th><th className="p-3 font-medium">Joined</th><th className="p-3 font-medium">Actions</th></tr></thead>
        <tbody>{users.map((u) => (
          <tr key={u.id} className="border-b border-ink-100 align-top last:border-0">
            <td className="p-3"><p className="font-medium">{u.full_name}</p>{u.is_disabled && <span className="rounded bg-red-100 px-1.5 text-xs font-semibold text-red-700">disabled</span>}</td>
            <td className="p-3 capitalize">{u.role}</td>
            <td className="p-3"><p className="break-all">{u.email}</p><p className="text-xs text-ink-500">{u.email_verified ? 'verified' : 'not verified'}</p></td>
            <td className="p-3 text-ink-500">{dateShort(u.created_at)}</td>
            <td className="p-3"><UserActions id={u.id} role={u.role} disabled={u.is_disabled} isMe={u.id === me?.id} /></td></tr>))}</tbody></table></div>
      <nav className="mt-4 flex justify-between text-sm" aria-label="Pagination">
        {page > 1 ? <Link className="btn-outline" href={`/admin/users${toQuery({ role, page: page - 1 })}`}>← Previous</Link> : <span />}
        {users.length === 50 && <Link className="btn-outline" href={`/admin/users${toQuery({ role, page: page + 1 })}`}>Next →</Link>}
      </nav>
    </div>
  );
}
