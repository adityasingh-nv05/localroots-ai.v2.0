import pg from 'pg';
import { config } from './config.js';

// numeric -> JS number (ratings, prices, coordinates fit safely)
pg.types.setTypeParser(1700, (v) => parseFloat(v));
pg.types.setTypeParser(20, (v) => parseInt(v, 10)); // bigint (count)

export const pool = new pg.Pool({ connectionString: config.DATABASE_URL, max: 10 });

export async function query<T extends pg.QueryResultRow = any>(text: string, params?: any[]) {
  return pool.query<T>(text, params);
}

export async function withTx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function audit(
  actorId: string | null, action: string, targetType?: string, targetId?: string, details: object = {},
  client: { query: typeof pool.query } = pool,
) {
  await client.query(
    'INSERT INTO audit_log (actor_id, action, target_type, target_id, details) VALUES ($1,$2,$3,$4,$5)',
    [actorId, action, targetType ?? null, targetId ?? null, JSON.stringify(details)],
  );
}
