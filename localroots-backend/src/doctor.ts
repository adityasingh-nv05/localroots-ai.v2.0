// npm run doctor  -> checks your setup and says what to fix.
import fs from 'node:fs';
import 'dotenv/config';
const ok = (m: string) => console.log(`  ✔ ${m}`), bad = (m: string, fix: string) => { problems++; console.log(`  ✘ ${m}\n      fix: ${fix}`); }, info = (m: string) => console.log(`  ℹ ${m}`);
let problems = 0;
console.log('\nLocalRoots backend doctor\n');

const major = Number(process.versions.node.split('.')[0]);
major >= 20 ? ok(`Node ${process.versions.node}`) : bad(`Node ${process.versions.node} is too old`, 'install Node 20 or newer (https://nodejs.org)');
fs.existsSync('.env') ? ok('.env file found') : bad('.env file missing', 'run: cp .env.example .env');
if (!process.env.DATABASE_URL) bad('DATABASE_URL is not set', 'edit .env, e.g. postgres://YOUR_MAC_USERNAME@localhost:5432/localroots');
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.includes('change-me')) bad('JWT_SECRET is missing, too short, or still the example value', 'put the output of: openssl rand -hex 32 into .env');
else ok('JWT_SECRET looks fine');

if (process.env.DATABASE_URL && process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32) {
  const { pool } = await import('./db.js');
  const { config } = await import('./config.js');
  try {
    await pool.query('SELECT 1'); ok('connected to PostgreSQL');
    for (const ext of ['pgcrypto', 'citext']) {
      const r = await pool.query('SELECT 1 FROM pg_available_extensions WHERE name=$1', [ext]);
      r.rowCount ? ok(`extension ${ext} available`) : bad(`extension ${ext} is not available`, 'install postgresql contrib package (Homebrew postgresql includes it)');
    }
    const t = await pool.query(`SELECT to_regclass('schema_migrations') AS t`);
    if (!t.rows[0].t) bad('database is empty', 'run: npm run migrate && npm run seed');
    else {
      const fsx = fs.readdirSync('db/migrations').filter((f) => f.endsWith('.sql'));
      const done = (await pool.query('SELECT name FROM schema_migrations')).rows.map((r: any) => r.name);
      const pending = fsx.filter((f) => !done.includes(f));
      pending.length ? bad(`${pending.length} migration(s) not applied: ${pending.join(', ')}`, 'run: npm run migrate') : ok('all migrations applied');
      const n = (await pool.query('SELECT count(*)::int n FROM states')).rows[0].n;
      n === 36 ? ok('36 states/UTs present') : bad(`found ${n} states/UTs (expected 36)`, 'run: npm run seed');
    }
  } catch (e: any) { bad(`cannot use the database: ${e.message}`, 'is PostgreSQL running (brew services list)? does the database exist (createdb localroots)? is DATABASE_URL right?'); }
  await pool.end();
  try { fs.mkdirSync(config.UPLOAD_DIR, { recursive: true }); fs.accessSync(config.UPLOAD_DIR, fs.constants.W_OK); ok(`upload folder writable (${config.UPLOAD_DIR})`); } catch { bad('upload folder is not writable', `check permissions of ${config.UPLOAD_DIR}`); }
  try { const sharp = (await import('sharp')).default; await sharp({ create: { width: 2, height: 2, channels: 3, background: '#000' } }).png().toBuffer(); ok('image processing (sharp) works'); } catch { bad('image processing (sharp) failed', 'run: npm rebuild sharp'); }
  config.SMTP_HOST ? ok(`email: SMTP configured (${config.SMTP_HOST})`) : info('email: SMTP not set - emails print to this server\'s console in development (fine for now)');
  const { billingConfigured } = await import('./config.js');
  billingConfigured() ? ok('payments: Razorpay keys set') : info('payments: Razorpay not set - billing endpoints answer "not configured" (fine until you are ready)');
}
console.log(problems ? `\n${problems} problem(s) found. Fix them and run "npm run doctor" again.\n` : '\nAll good.\n');
process.exit(problems ? 1 : 0);
