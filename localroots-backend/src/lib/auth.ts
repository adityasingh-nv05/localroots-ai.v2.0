import type { FastifyReply, FastifyRequest } from 'fastify';
import { query } from '../db.js';
import { forbidden, unauthorized, notFound } from './http.js';

export type Role = 'customer' | 'vendor' | 'admin';
export interface AuthUser { id: string; email: string; role: Role; fullName: string; emailVerified: boolean }

declare module '@fastify/jwt' {
  interface FastifyJWT { payload: { sub: string }; user: AuthUser }
}

/** Verifies the JWT, then loads the user FRESH from the database.
 *  The role is NEVER taken from the token or the client - only from the DB. */
export async function authenticate(req: FastifyRequest, _reply: FastifyReply) {
  try { await req.jwtVerify(); } catch { throw unauthorized('Invalid or expired token'); }
  const sub = (req.user as any).sub as string;
  const r = await query('SELECT id,email,role,full_name,email_verified,is_disabled FROM users WHERE id=$1', [sub]);
  const u = r.rows[0];
  if (!u || u.is_disabled) throw unauthorized('Account not available');
  req.user = { id: u.id, email: u.email, role: u.role, fullName: u.full_name, emailVerified: u.email_verified };
}
export const requireRole = (...roles: Role[]) => async (req: FastifyRequest) => {
  if (!roles.includes(req.user.role)) throw forbidden();
};
export function requireVerifiedEmail(req: FastifyRequest) {
  if (!req.user.emailVerified) throw forbidden('Please verify your email address first');
}

/** Returns the caller's membership role on a business, or null. Admins get 'admin'. */
export async function businessAccess(userId: string, role: Role, businessId: string): Promise<'owner' | 'manager' | 'staff' | 'admin' | null> {
  const r = await query('SELECT role FROM business_members WHERE business_id=$1 AND user_id=$2', [businessId, userId]);
  if (r.rows[0]) return r.rows[0].role;
  return role === 'admin' ? 'admin' : null;
}
/** 404 (not 403) when the caller has no relationship, so business existence is not leaked. */
export async function requireBusinessRole(req: FastifyRequest, businessId: string, allowed: Array<'owner' | 'manager' | 'staff' | 'admin'>) {
  const access = await businessAccess(req.user.id, req.user.role, businessId);
  if (!access) throw notFound('Business not found');
  if (!allowed.includes(access)) throw forbidden('Your role on this business does not allow that');
  return access;
}
