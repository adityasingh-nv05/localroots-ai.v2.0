import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { query, withTx, audit } from '../db.js';
import { authenticate } from '../lib/auth.js';
import { badRequest, conflict, forbidden, parse, unauthorized } from '../lib/http.js';
import { randomToken, sha256 } from '../lib/util.js';
import { isProd, routeLimit } from '../config.js';
import { mails, sendMail } from '../lib/mailer.js';

const password = z.string().min(8, 'at least 8 characters').max(72, 'at most 72 characters')
  .refine((p) => /[A-Za-z]/.test(p) && /[0-9]/.test(p), 'must contain a letter and a number');
const email = z.string().trim().toLowerCase().email().max(254);
const phone = z.string().trim().regex(/^\+?[0-9]{8,15}$/, 'digits only, 8-15 long, optional leading +');

const registerSchema = z.object({ email, password, fullName: z.string().trim().min(1).max(120), phone: phone.optional() }).strict();
const loginSchema = z.object({ email, password: z.string().min(1).max(72) }).strict();

// A fixed hash so login takes similar time whether or not the account exists
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password-1', 10);
const publicUser = (u: any) => ({ id: u.id, email: u.email, fullName: u.full_name, role: u.role, emailVerified: u.email_verified });

async function issueToken(userId: string, purpose: 'verify_email' | 'reset_password', ttlMinutes: number) {
  const token = randomToken();
  await query('UPDATE auth_tokens SET used_at = now() WHERE user_id=$1 AND purpose=$2 AND used_at IS NULL', [userId, purpose]);
  await query(`INSERT INTO auth_tokens(user_id,purpose,token_hash,expires_at) VALUES ($1,$2,$3, now() + ($4 || ' minutes')::interval)`,
    [userId, purpose, sha256(token), String(ttlMinutes)]);
  return token;
}
async function consumeToken(token: string, purpose: string) {
  const r = await query(
    `UPDATE auth_tokens SET used_at = now()
      WHERE token_hash=$1 AND purpose=$2 AND used_at IS NULL AND expires_at > now() RETURNING user_id`,
    [sha256(token), purpose]);
  if (!r.rows[0]) throw badRequest('This link is invalid or has expired', 'invalid_token');
  return r.rows[0].user_id as string;
}

export async function authRoutes(app: FastifyInstance) {
  const strict = { config: { rateLimit: { max: routeLimit(10), timeWindow: '1 minute' } } };

  app.post('/auth/register', strict, async (req, reply) => {
    const b = parse(registerSchema, req.body);
    const hash = await bcrypt.hash(b.password, 12);
    let user;
    try {
      // role is always 'customer' here - never read from the request
      user = (await query(`INSERT INTO users(email,password_hash,full_name,phone) VALUES ($1,$2,$3,$4) RETURNING *`,
        [b.email, hash, b.fullName, b.phone ?? null])).rows[0];
    } catch (e: any) {
      if (e.code === '23505') throw conflict('An account with this email already exists');
      throw e;
    }
    const verifyToken = await issueToken(user.id, 'verify_email', 60 * 24);
    await sendMail(mails.verifyEmail(user.email, user.full_name, verifyToken));
    const token = app.jwt.sign({ sub: user.id }, { expiresIn: '7d' });
    return reply.status(201).send({ user: publicUser(user), token, ...(isProd ? {} : { devVerifyToken: verifyToken }) });
  });

  app.post('/auth/login', strict, async (req) => {
    const b = parse(loginSchema, req.body);
    const u = (await query('SELECT * FROM users WHERE email=$1', [b.email])).rows[0];
    const ok = await bcrypt.compare(b.password, u?.password_hash ?? DUMMY_HASH);
    if (!u || !ok || u.is_disabled) throw unauthorized('Incorrect email or password');
    return { user: publicUser(u), token: app.jwt.sign({ sub: u.id }, { expiresIn: '7d' }) };
  });

  app.get('/auth/me', { preHandler: authenticate }, async (req) => ({ user: req.user }));

  app.post('/auth/verify-email', strict, async (req) => {
    const { token } = parse(z.object({ token: z.string().min(10).max(200) }).strict(), req.body);
    const userId = await consumeToken(token, 'verify_email');
    await query('UPDATE users SET email_verified = true WHERE id=$1', [userId]);
    return { ok: true };
  });

  app.post('/auth/resend-verification', { preHandler: authenticate, ...strict }, async (req) => {
    if (req.user.emailVerified) return { ok: true, alreadyVerified: true };
    const t = await issueToken(req.user.id, 'verify_email', 60 * 24);
    await sendMail(mails.verifyEmail(req.user.email, req.user.fullName, t));
    return { ok: true, ...(isProd ? {} : { devVerifyToken: t }) };
  });

  app.post('/auth/forgot-password', strict, async (req) => {
    const { email: e } = parse(z.object({ email }).strict(), req.body);
    const u = (await query('SELECT id,email,full_name FROM users WHERE email=$1 AND NOT is_disabled', [e])).rows[0];
    let devToken: string | undefined;
    if (u) { devToken = await issueToken(u.id, 'reset_password', 30); await sendMail(mails.resetPassword(u.email, u.full_name, devToken)); }
    // same response whether or not the account exists (no account enumeration)
    return { ok: true, ...(!isProd && devToken ? { devResetToken: devToken } : {}) };
  });

  app.post('/auth/reset-password', strict, async (req) => {
    const b = parse(z.object({ token: z.string().min(10).max(200), password }).strict(), req.body);
    const userId = await consumeToken(b.token, 'reset_password');
    await query('UPDATE users SET password_hash=$2 WHERE id=$1', [userId, await bcrypt.hash(b.password, 12)]);
    await audit(userId, 'auth.password_reset', 'user', userId);
    return { ok: true };
  });

  // customer -> vendor. Requires a verified email. Admins keep their role.
  app.post('/auth/become-vendor', { preHandler: authenticate }, async (req) => {
    if (!req.user.emailVerified) throw forbidden('Please verify your email address first');
    if (req.user.role === 'admin') throw conflict('Admins cannot become vendors');
    if (req.user.role === 'vendor') return { ok: true, role: 'vendor' };
    await withTx(async (c) => {
      await c.query(`UPDATE users SET role='vendor' WHERE id=$1 AND role='customer'`, [req.user.id]);
      await audit(req.user.id, 'user.become_vendor', 'user', req.user.id, {}, c as any);
    });
    return { ok: true, role: 'vendor' };
  });
}
