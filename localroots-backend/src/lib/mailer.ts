import nodemailer from 'nodemailer';
import { config, isProd, isTest } from '../config.js';

export interface Mail { to: string; subject: string; text: string; html?: string }
type Sender = (m: Mail) => Promise<void>;

/** Test hook: captured messages. */
export const outbox: Mail[] = [];

let sender: Sender | null = null;
export const smtpConfigured = () => Boolean(config.SMTP_HOST);

function buildSender(): Sender {
  if (isTest) return async (m) => { outbox.push(m); };
  if (config.SMTP_HOST) {
    const t = nodemailer.createTransport({
      host: config.SMTP_HOST, port: config.SMTP_PORT, secure: config.SMTP_SECURE === 'true',
      auth: config.SMTP_USER ? { user: config.SMTP_USER, pass: config.SMTP_PASS } : undefined,
    });
    return async (m) => { await t.sendMail({ from: config.MAIL_FROM, ...m }); };
  }
  // No SMTP configured: print to the console in development so you can click the link.
  return async (m) => { console.log(`\n[mail:dev] To: ${m.to}\nSubject: ${m.subject}\n${m.text}\n`); };
}

/** Never throws: a mail outage must not break sign-up. Returns whether it was sent. */
export async function sendMail(m: Mail): Promise<boolean> {
  try {
    sender ??= buildSender();
    await sender(m);
    return true;
  } catch (e) {
    console.error('[mail] send failed:', (e as Error).message);
    return false;
  }
}
export function warnIfMailMissing() {
  if (isProd && !smtpConfigured())
    console.warn('[mail] SMTP_HOST is not set: verification and reset emails will NOT be delivered in production.');
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const wrap = (title: string, body: string, cta?: { url: string; label: string }) => `<!doctype html><html><body style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#222">
<h2 style="color:#2f6f3e">${esc(title)}</h2><p>${body}</p>
${cta ? `<p><a href="${esc(cta.url)}" style="background:#2f6f3e;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">${esc(cta.label)}</a></p><p style="font-size:12px;color:#666">Or paste this link: ${esc(cta.url)}</p>` : ''}
<p style="font-size:12px;color:#888">LocalRoots AI</p></body></html>`;

export const mails = {
  verifyEmail: (to: string, name: string, token: string): Mail => {
    const url = `${config.APP_URL}/verify-email?token=${encodeURIComponent(token)}`;
    return { to, subject: 'Verify your LocalRoots email', text: `Hi ${name},\n\nConfirm your email to finish setting up your account:\n${url}\n\nThis link works for 24 hours. If you did not sign up, ignore this email.`,
      html: wrap('Confirm your email', `Hi ${esc(name)}, confirm your email to finish setting up your account. This link works for 24 hours.`, { url, label: 'Verify email' }) };
  },
  resetPassword: (to: string, name: string, token: string): Mail => {
    const url = `${config.APP_URL}/reset-password?token=${encodeURIComponent(token)}`;
    return { to, subject: 'Reset your LocalRoots password', text: `Hi ${name},\n\nReset your password here (valid for 30 minutes):\n${url}\n\nIf you did not ask for this, you can ignore this email.`,
      html: wrap('Reset your password', `Hi ${esc(name)}, use the button below to choose a new password. The link is valid for 30 minutes. If you did not request this, ignore this email.`, { url, label: 'Reset password' }) };
  },
  verificationApproved: (to: string, name: string, business: string): Mail => ({
    to, subject: `${business} is now verified on LocalRoots`, text: `Hi ${name},\n\nGood news: ${business} passed verification and is now live with a Verified badge.`,
    html: wrap('You are verified', `Hi ${esc(name)}, <b>${esc(business)}</b> passed verification and is now live with a Verified badge.`) }),
  verificationRejected: (to: string, name: string, business: string, note: string): Mail => ({
    to, subject: `Verification update for ${business}`, text: `Hi ${name},\n\nWe could not verify ${business} yet.\nReason: ${note}\n\nFix the points above and submit a new request from your dashboard.`,
    html: wrap('We could not verify yet', `Hi ${esc(name)}, we could not verify <b>${esc(business)}</b> yet.<br><br><b>Reason:</b> ${esc(note)}<br><br>Fix the points above and submit a new request from your dashboard.`) }),
};
