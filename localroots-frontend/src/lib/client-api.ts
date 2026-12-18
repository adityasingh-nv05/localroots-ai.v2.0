'use client';
// Browser-side helper. All calls go to THIS website's /api/... which forwards them (with the login cookie) to the backend.

export interface ApiFailure { status: number; code: string; message: string; details?: { path: string; message: string }[] }
export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiFailure };

export async function api<T = any>(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
    const res = await fetch(`/api${path}`, {
      method, credentials: 'same-origin',
      headers: body !== undefined && !isForm ? { 'Content-Type': 'application/json' } : undefined,
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
    if (res.status === 204) return { ok: true, data: undefined as T };
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: { status: res.status, code: json.error ?? 'error', message: friendly(res.status, json), details: json.details } };
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, error: { status: 0, code: 'network', message: 'Could not reach the server. Check your internet connection and try again.' } };
  }
}

function friendly(status: number, j: any): string {
  if (status === 429) return 'Too many attempts. Please wait a minute and try again.';
  if (j?.details?.length) return j.details.map((d: any) => (d.path ? `${d.path}: ` : '') + d.message).join('. ');
  return j?.message ?? 'Something went wrong. Please try again.';
}

export const get = <T,>(p: string) => api<T>('GET', p);
export const post = <T,>(p: string, b?: unknown) => api<T>('POST', p, b ?? {});
export const patch = <T,>(p: string, b: unknown) => api<T>('PATCH', p, b);
export const put = <T,>(p: string, b: unknown) => api<T>('PUT', p, b);
export const del = <T,>(p: string) => api<T>('DELETE', p);
