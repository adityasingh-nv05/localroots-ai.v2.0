import type { FastifyInstance } from 'fastify';
import { query } from '../db.js';

export async function publicRoutes(app: FastifyInstance) {
  app.get('/health', async () => {
    await query('SELECT 1');
    return { status: 'ok', time: new Date().toISOString() };
  });

  app.get('/categories', async () => ({
    categories: (await query('SELECT id,slug,name,parent_id,sort_order FROM categories ORDER BY sort_order,name')).rows,
  }));

  // geography cascade: state/UT -> district -> city -> locality (published rows only)
  app.get('/geography/states', async () => ({
    states: (await query('SELECT id,name,code,type FROM states WHERE is_published ORDER BY name')).rows,
  }));
  app.get<{ Params: { id: string } }>('/geography/states/:id/districts', async (req) => ({
    districts: (await query('SELECT id,name FROM districts WHERE state_id=$1 AND is_published ORDER BY name', [req.params.id])).rows,
  }));
  app.get<{ Params: { id: string } }>('/geography/districts/:id/cities', async (req) => ({
    cities: (await query('SELECT id,name,type,latitude,longitude FROM cities WHERE district_id=$1 AND is_published ORDER BY name', [req.params.id])).rows,
  }));
  app.get<{ Params: { id: string } }>('/geography/cities/:id/localities', async (req) => ({
    localities: (await query('SELECT id,name,latitude,longitude FROM localities WHERE city_id=$1 AND is_published ORDER BY name', [req.params.id])).rows,
  }));
}
