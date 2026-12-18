// Server-side helpers (used by pages that render on the server). Never import this in a "use client" file.
import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import type { User } from './types';

export const BACKEND_URL = (process.env.BACKEND_URL ?? 'http://localhost:4000').replace(/\/$/, '');
export const TOKEN_COOKIE = 'lr_token';

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}

/** Call the backend from a server component. Adds the logged-in user's token automatically. */
export async function serverApi<T>(path: string, opts: { auth?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (opts.auth) {
    const token = (await cookies()).get(TOKEN_COOKIE)?.value;
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  let res: Response;
  try { res = await fetch(`${BACKEND_URL}${path}`, { headers, cache: 'no-store' }); }
  catch { throw new ApiError(503, 'backend_unreachable', 'The LocalRoots server is not reachable right now.'); }
  const body: any = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.error ?? 'error', body.message ?? 'Something went wrong');
  return body as T;
}

/** The logged-in user, or null. Cached for the duration of one page render. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value;
  if (!token) return null;
  try { return (await serverApi<{ user: User }>('/auth/me', { auth: true })).user; }
  catch { return null; }
});

/** Same, but turns "not found" into null so pages can show a friendly 404. */
export async function serverApiOrNull<T>(path: string, opts: { auth?: boolean } = {}): Promise<T | null> {
  try { return await serverApi<T>(path, opts); }
  catch (e) { if (e instanceof ApiError && (e.status === 404 || e.status === 400)) return null; throw e; }
}
