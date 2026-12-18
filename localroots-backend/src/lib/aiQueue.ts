// Queue primitives for the multi-model AI system (built in the final phase).
// API routes only ENQUEUE tasks; separate worker processes CLAIM and complete them.
import { pool } from '../db.js';

export interface AiTask { id: string; business_id: string | null; requested_by: string; type: string; input: any; attempts: number }

/** Atomically claim the oldest queued task (safe with many workers via SKIP LOCKED). */
export async function claimNextTask(types?: string[]): Promise<AiTask | null> {
  const r = await pool.query(
    `UPDATE ai_tasks SET status='running', started_at=now(), attempts=attempts+1
      WHERE id = (SELECT id FROM ai_tasks WHERE status='queued' AND ($1::text[] IS NULL OR type::text = ANY($1))
                   ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1)
      RETURNING id,business_id,requested_by,type,input,attempts`, [types ?? null]);
  return r.rows[0] ?? null;
}
export async function completeTask(id: string, output: object) {
  await pool.query(`UPDATE ai_tasks SET status='succeeded', output=$2, finished_at=now(), error=NULL WHERE id=$1 AND status='running'`, [id, JSON.stringify(output)]);
}
export async function failTask(id: string, error: string, maxAttempts = 3) {
  await pool.query(
    `UPDATE ai_tasks SET status = CASE WHEN attempts >= $3 THEN 'failed'::ai_task_status ELSE 'queued'::ai_task_status END,
            error=$2, finished_at = CASE WHEN attempts >= $3 THEN now() ELSE NULL END
      WHERE id=$1 AND status='running'`, [id, error.slice(0, 1000), maxAttempts]);
}
