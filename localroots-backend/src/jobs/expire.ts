import { expireSubscriptions } from '../lib/billing.js';
import { pool } from '../db.js';
// Run from cron / a scheduler: npm run job:expire
const n = await expireSubscriptions();
console.log(`expired ${n} subscription(s)`);
await pool.end();
