import { buildApp } from './app.js';
import { config } from './config.js';
import { pool } from './db.js';
import { expireSubscriptions } from './lib/billing.js';
import { warnIfMailMissing } from './lib/mailer.js';

const app = await buildApp({ logger: true });
const stop = async () => { await app.close(); await pool.end(); process.exit(0); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
warnIfMailMissing();
const tick = () => expireSubscriptions().catch((e) => app.log.error(e));
void tick(); setInterval(tick, 60 * 60 * 1000).unref();   // hourly: expire lapsed trials / cancelled plans
await app.listen({ port: config.PORT, host: '0.0.0.0' });
