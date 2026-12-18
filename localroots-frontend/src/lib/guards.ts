import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { ApiError, getCurrentUser, serverApi } from './server-api';
import type { Role, User, VendorBusinessDetail } from './types';

/** Make sure someone is logged in (and has one of the allowed roles), otherwise redirect. */
export async function requireUser(roles?: Role[], next = '/dashboard'): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  if (roles && !roles.includes(user.role)) redirect(user.role === 'admin' ? '/admin' : '/dashboard');
  return user;
}

/** Load one of my businesses (cached for the duration of a page render). */
export const loadMyBusiness = cache(async (id: string): Promise<VendorBusinessDetail | null> => {
  try { return await serverApi<VendorBusinessDetail>(`/vendor/businesses/${id}`, { auth: true }); }
  catch (e) { if (e instanceof ApiError && [400, 401, 403, 404].includes(e.status)) return null; throw e; }
});
