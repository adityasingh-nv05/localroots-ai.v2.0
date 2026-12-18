// Bootstrap the FIRST admin from the server's terminal (trusted context). Usage: npm run make-admin -- you@example.com
import { pool } from './db.js';
const email = (process.argv[2] ?? '').trim().toLowerCase();
if (!email) { console.error('Usage: npm run make-admin -- email@example.com'); process.exit(1); }
const r = await pool.query(`UPDATE users SET role='admin', email_verified=true WHERE email=$1 RETURNING id`, [email]);
if (!r.rowCount) { console.error('No user with that email. Register first.'); process.exit(1); }
await pool.query(`INSERT INTO audit_log(actor_id,action,target_type,target_id,details) VALUES (NULL,'user.make_admin_cli','user',$1,'{}')`, [r.rows[0].id]);
console.log(`${email} is now an admin.`);
await pool.end();
