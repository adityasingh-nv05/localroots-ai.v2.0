import 'dotenv/config';
/** Test database URL: TEST_DATABASE_URL if set, otherwise your DATABASE_URL with "_test" added to the database name. */
export function testDbUrl(): string {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error('Set DATABASE_URL (or TEST_DATABASE_URL) in .env before running tests');
  const u = new URL(base);
  const name = u.pathname.replace(/^\//, '');
  u.pathname = '/' + (name.endsWith('_test') ? name : `${name}_test`);
  return u.toString();
}
