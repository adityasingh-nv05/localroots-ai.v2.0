import 'dotenv/config';
import { z } from 'zod';

const opt = z.string().trim().optional().transform((v) => (v ? v : undefined));
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  /** Where the website lives (used inside emails: verify / reset links) */
  APP_URL: z.string().default('http://localhost:3000'),
  /** Where THIS API is reachable from browsers (used to build uploaded-file URLs) */
  API_URL: z.string().default('http://localhost:4000'),
  // ---- email (any SMTP provider: Brevo, Gmail app-password, Resend SMTP, ...) ----
  SMTP_HOST: opt, SMTP_PORT: z.coerce.number().int().default(587), SMTP_USER: opt, SMTP_PASS: opt,
  SMTP_SECURE: z.enum(['true', 'false']).default('false'),
  MAIL_FROM: z.string().default('LocalRoots <no-reply@localroots.local>'),
  // ---- uploads ----
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_IMAGE_MB: z.coerce.number().positive().default(8),
  MAX_VIDEO_MB: z.coerce.number().positive().default(30),
  // ---- billing (Razorpay). All optional: billing endpoints answer 503 until these are set. ----
  RAZORPAY_KEY_ID: opt, RAZORPAY_KEY_SECRET: opt, RAZORPAY_WEBHOOK_SECRET: opt,
  RAZORPAY_PLAN_BASIC: opt, RAZORPAY_PLAN_GROWTH: opt,
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) console.error(` - ${issue.path.join('.')}: ${issue.message}`);
  process.exit(1);
}
export const config = parsed.data;
export const isProd = config.NODE_ENV === 'production';
export const isTest = config.NODE_ENV === 'test';
/** Per-route rate-limit ceiling; effectively disabled only when running the automated tests. */
export const routeLimit = (max: number) => (isTest ? 1_000_000 : max);
export const billingConfigured = () =>
  Boolean(config.RAZORPAY_KEY_ID && config.RAZORPAY_KEY_SECRET && config.RAZORPAY_WEBHOOK_SECRET);
