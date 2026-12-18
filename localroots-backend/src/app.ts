import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import jwt from '@fastify/jwt';
import multipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import fs from 'node:fs';
import { LocalDiskStorage } from './lib/storage.js';
import { config } from './config.js';
import { installErrorHandler } from './lib/http.js';
import { publicRoutes } from './routes/public.js';
import { authRoutes } from './routes/auth.js';
import { businessRoutes } from './routes/businesses.js';
import { vendorRoutes } from './routes/vendor.js';
import { adminRoutes } from './routes/admin.js';
import { aiRoutes } from './routes/ai.js';
import { billingRoutes } from './routes/billing.js';

export async function buildApp(opts: { logger?: boolean; rateLimitMax?: number } = {}) {
  const app = Fastify({ logger: opts.logger ?? false, bodyLimit: 256 * 1024, trustProxy: true });
  await app.register(helmet);
  await app.register(cors, { origin: config.CORS_ORIGIN.split(','), credentials: true });
  await app.register(rateLimit, { max: opts.rateLimitMax ?? 300, timeWindow: '1 minute' });
  await app.register(jwt, { secret: config.JWT_SECRET });
  await app.register(multipart, { limits: { fileSize: Math.max(config.MAX_IMAGE_MB, config.MAX_VIDEO_MB) * 1024 * 1024, files: 1, fields: 5, fieldSize: 2000 } });
  const root = new LocalDiskStorage().root;
  fs.mkdirSync(root, { recursive: true });
  await app.register(fastifyStatic, {
    root, prefix: '/uploads/', index: false, list: false, decorateReply: false, dotfiles: 'deny',
    setHeaders: (res) => {
      res.header('X-Content-Type-Options', 'nosniff');
      res.header('Cross-Origin-Resource-Policy', 'cross-origin');   // website on another origin may show these images
      res.header('Cache-Control', 'public, max-age=31536000, immutable');
    },
  });
  installErrorHandler(app);
  for (const r of [publicRoutes, authRoutes, businessRoutes, vendorRoutes, adminRoutes, aiRoutes, billingRoutes]) await app.register(r);
  return app;
}
