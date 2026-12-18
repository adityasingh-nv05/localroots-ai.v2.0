import pg from 'pg';
import { testDbUrl } from './test-db.js';
// Wipes and rebuilds the TEST database only. Refuses to run against anything not named *_test.
export default async function setup() {
  const url = testDbUrl();
  const dbName = new URL(url).pathname.replace(/^\//, '');
  if (!dbName.endsWith('_test')) throw new Error(`Refusing to wipe "${dbName}": test database name must end with _test`);
  process.env.DATABASE_URL = url;
  process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123456';
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  await c.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await c.end();
  const { migrate } = await import('../src/migrate.js');
  const { seed } = await import('../src/seed.js');
  const { pool } = await import('../src/db.js');
  await migrate(() => {}); await seed(() => {});
  await pool.end();
}
