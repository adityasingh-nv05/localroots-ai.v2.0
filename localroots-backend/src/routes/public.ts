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

  // Map summary: business counts per state/UT + category breakdown
  app.get('/map/states', async () => {
    const rows = (await query(`
      SELECT s.id, s.name, s.code, s.type,
             count(b.id)::int AS business_count,
             count(b.id) FILTER (WHERE b.verification_status = 'verified')::int AS verified_count
        FROM states s
        LEFT JOIN businesses b ON b.state_id = s.id AND b.is_active
       WHERE s.is_published
       GROUP BY s.id, s.name, s.code, s.type
       ORDER BY s.name
    `)).rows;
    const cats = (await query(`
      SELECT s.code AS state_code, c.slug AS category_slug, c.name AS category_name, count(b.id)::int AS count
        FROM businesses b
        JOIN states s ON s.id = b.state_id
        JOIN categories c ON c.id = b.category_id
       WHERE b.is_active
       GROUP BY s.code, c.slug, c.name
    `)).rows;
    const byState = new Map<string, { slug: string; name: string; count: number }[]>();
    for (const r of cats) {
      const list = byState.get(r.state_code) ?? [];
      list.push({ slug: r.category_slug, name: r.category_name, count: r.count });
      byState.set(r.state_code, list);
    }
    return {
      states: rows.map((s) => ({
        ...s,
        categories: (byState.get(s.code) ?? []).sort((a, b) => b.count - a.count),
      })),
    };
  });

  // Map markers: published businesses with coordinates
  app.get('/map/places', async () => {
    const rows = (await query(`
      SELECT b.id, b.slug, b.name, c.slug AS category_slug, c.name AS category_name,
             s.code AS state_code, s.name AS state_name, ci.name AS city, l.name AS locality,
             b.latitude::float AS latitude, b.longitude::float AS longitude,
             (b.verification_status = 'verified') AS is_verified,
             b.rating_avg::float AS rating_avg, b.rating_count
        FROM businesses b
        JOIN categories c ON c.id = b.category_id
        JOIN states s ON s.id = b.state_id
        JOIN cities ci ON ci.id = b.city_id
        LEFT JOIN localities l ON l.id = b.locality_id
       WHERE b.is_active AND b.latitude IS NOT NULL AND b.longitude IS NOT NULL
       ORDER BY b.rating_avg DESC, b.created_at DESC
       LIMIT 1000
    `)).rows;
    return { places: rows };
  });
}
