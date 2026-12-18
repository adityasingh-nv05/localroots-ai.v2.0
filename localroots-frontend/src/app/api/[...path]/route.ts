// The website's secure bridge to the backend.
//  - The login token lives in an httpOnly cookie, so JavaScript on the page (and any attacker script) can never read it.
//  - Only a fixed list of backend areas can be reached, and the payment webhook is NOT reachable from here.
import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = (process.env.BACKEND_URL ?? 'http://localhost:4000').replace(/\/$/, '');
const COOKIE = 'lr_token';
const ALLOWED = ['auth', 'categories', 'geography', 'businesses', 'vendor', 'admin', 'ai', 'billing'];
const MAX_AGE = 60 * 60 * 24 * 7; // matches the 7-day token

function cookieOptions(maxAge: number) {
  return { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge };
}

async function handle(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const [area, second] = path;
  if (!ALLOWED.includes(area) || (area === 'billing' && second === 'webhook'))
    return NextResponse.json({ error: 'not_found', message: 'Route not found' }, { status: 404 });

  // Local logout: just clear the cookie
  if (area === 'auth' && second === 'logout' && req.method === 'POST') {
    const res = NextResponse.json({ ok: true });
    res.cookies.set(COOKIE, '', cookieOptions(0));
    return res;
  }

  // CSRF defence for anything that changes data: the request must come from this same site
  if (!['GET', 'HEAD'].includes(req.method)) {
    const origin = req.headers.get('origin');
    if (origin && new URL(origin).host !== req.headers.get('host'))
      return NextResponse.json({ error: 'forbidden', message: 'Cross-site request blocked' }, { status: 403 });
  }

  const target = `${BACKEND_URL}/${path.map(encodeURIComponent).join('/')}${req.nextUrl.search}`;
  const headers: Record<string, string> = { Accept: 'application/json' };
  const ct = req.headers.get('content-type');
  if (ct) headers['content-type'] = ct;
  const token = req.cookies.get(COOKIE)?.value;           // token comes ONLY from the cookie, never from the browser's headers
  if (token) headers.authorization = `Bearer ${token}`;
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) headers['x-forwarded-for'] = fwd;

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: req.method, headers, redirect: 'manual',
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : await req.arrayBuffer(),
    });
  } catch {
    return NextResponse.json({ error: 'backend_unreachable', message: 'The LocalRoots server is not reachable right now.' }, { status: 503 });
  }

  if (upstream.status === 204) return new NextResponse(null, { status: 204 });
  const text = await upstream.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { /* not JSON */ }

  // Login / register: move the token into the cookie and keep it out of the response body
  if (area === 'auth' && (second === 'login' || second === 'register') && upstream.ok && json?.token) {
    const { token: newToken, ...rest } = json;
    const res = NextResponse.json(rest, { status: upstream.status });
    res.cookies.set(COOKIE, newToken, cookieOptions(MAX_AGE));
    return res;
  }
  const res = new NextResponse(text, { status: upstream.status, headers: { 'content-type': upstream.headers.get('content-type') ?? 'application/json' } });
  // an expired/invalid token: clear the dead cookie
  if (upstream.status === 401 && token) res.cookies.set(COOKIE, '', cookieOptions(0));
  return res;
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
