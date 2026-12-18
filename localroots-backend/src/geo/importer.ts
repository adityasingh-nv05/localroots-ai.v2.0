import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { parse } from 'csv-parse/sync';
import type { PoolClient } from 'pg';
import { pool } from '../db.js';

export interface ImportOptions { dir: string; apply: boolean; publish: boolean; source: string; maxRejectPercent: number }
type Counts = { rows: number; created: number; updated: number; unchanged: number; rejected: number };
export interface ImportReport {
  runId: string; mode: 'dry_run' | 'apply'; aborted: boolean; abortReason?: string;
  entities: Record<string, Counts>; checksums: Record<string, string>; errors: { entity: string; row: number; reason: string }[];
}

const STATE_ALIASES: Record<string, string> = {
  'nct of delhi': 'delhi', 'national capital territory of delhi': 'delhi', 'orissa': 'odisha', 'pondicherry': 'puducherry',
  'uttaranchal': 'uttarakhand', 'jammu and kashmir ut': 'jammu and kashmir', 'jammu kashmir': 'jammu and kashmir',
  'andaman nicobar islands': 'andaman and nicobar islands', 'andaman and nicobar': 'andaman and nicobar islands',
  'dadra and nagar haveli': 'dadra and nagar haveli and daman and diu', 'daman and diu': 'dadra and nagar haveli and daman and diu',
  'dadra nagar haveli and daman diu': 'dadra and nagar haveli and daman and diu', 'the dadra and nagar haveli and daman and diu': 'dadra and nagar haveli and daman and diu',
};
export const norm = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const stateKey = (s: string) => { const n = norm(s); return STATE_ALIASES[n] ?? n; };
const TYPES = new Set(['metro', 'city', 'town', 'village']);
const inIndia = (lat: number, lng: number) => lat >= 6 && lat <= 38 && lng >= 68 && lng <= 98.5;

function readCsv(dir: string, name: string): { rows: Record<string, string>[]; sum: string } | null {
  const f = path.join(dir, name);
  if (!fs.existsSync(f)) return null;
  const buf = fs.readFileSync(f);
  const rows = parse(buf, { columns: (h: string[]) => h.map((x) => x.trim().toLowerCase()), bom: true, trim: true, skip_empty_lines: true, relax_column_count: false }) as Record<string, string>[];
  return { rows, sum: crypto.createHash('sha256').update(buf).digest('hex') };
}
const emptyCounts = (): Counts => ({ rows: 0, created: 0, updated: 0, unchanged: 0, rejected: 0 });

export async function runImport(opt: ImportOptions): Promise<ImportReport> {
  const mode = opt.apply ? 'apply' : 'dry_run';
  const run = (await pool.query(`INSERT INTO import_runs(source,mode,published) VALUES ($1,$2,$3) RETURNING id`, [opt.source, mode, opt.publish])).rows[0];
  const report: ImportReport = { runId: run.id, mode, aborted: false, entities: {}, checksums: {}, errors: [] };
  const fail = (entity: string, row: number, reason: string) => { report.errors.push({ entity, row, reason }); report.entities[entity].rejected++; };

  const client = await pool.connect();
  try {
    await client.query('BEGIN');   // dry-run runs the exact same code, then rolls back => zero writes, exact numbers
    const pub = opt.publish;

    // ---- load lookup maps ----
    const states = new Map<string, any>(), statesByLgd = new Map<string, any>();
    for (const s of (await client.query('SELECT id,name,lgd_code FROM states')).rows) { states.set(stateKey(s.name), s); if (s.lgd_code) statesByLgd.set(s.lgd_code, s); }
    const districts = new Map<string, any>(), districtsByLgd = new Map<string, any>();     // key: stateId|norm
    const loadDistricts = async () => {
      districts.clear(); districtsByLgd.clear();
      for (const d of (await client.query('SELECT id,state_id,name,lgd_code FROM districts')).rows) { districts.set(`${d.state_id}|${norm(d.name)}`, d); if (d.lgd_code) districtsByLgd.set(d.lgd_code, d); }
    };
    const cities = new Map<string, any>(), citiesByLgd = new Map<string, any>();            // key: districtId|norm
    const loadCities = async () => {
      cities.clear(); citiesByLgd.clear();
      for (const c of (await client.query('SELECT id,district_id,name,lgd_code,latitude,longitude FROM cities')).rows) { cities.set(`${c.district_id}|${norm(c.name)}`, c); if (c.lgd_code) citiesByLgd.set(c.lgd_code, c); }
    };
    await loadDistricts(); await loadCities();

    const resolveState = (r: Record<string, string>) =>
      r.state_lgd_code ? statesByLgd.get(r.state_lgd_code) : r.state_name ? states.get(stateKey(r.state_name)) : undefined;
    const resolveDistrict = (r: Record<string, string>) => {
      if (r.district_lgd_code) return districtsByLgd.get(r.district_lgd_code);
      const s = resolveState(r);
      return s && r.district_name ? districts.get(`${s.id}|${norm(r.district_name)}`) : undefined;
    };
    const resolveCity = (r: Record<string, string>) => {
      if (r.city_lgd_code) return citiesByLgd.get(r.city_lgd_code);
      const d = resolveDistrict(r);
      return d && r.city_name ? cities.get(`${d.id}|${norm(r.city_name)}`) : undefined;
    };

    // ---- states (match only: the 36 states/UTs are fixed) ----
    const st = readCsv(opt.dir, 'states.csv');
    if (st) {
      const e = (report.entities.states = emptyCounts()); report.checksums['states.csv'] = st.sum;
      for (const [i, r] of st.rows.entries()) {
        e.rows++; const row = i + 2;
        if (!r.name) { fail('states', row, 'name is required'); continue; }
        const s = states.get(stateKey(r.name));
        if (!s) { fail('states', row, `no matching state/UT for "${r.name}" (add an alias if it is a known alternate spelling)`); continue; }
        if (!r.lgd_code) { e.unchanged++; continue; }
        if (s.lgd_code && s.lgd_code !== r.lgd_code) { fail('states', row, `${s.name} already has lgd_code ${s.lgd_code}, file says ${r.lgd_code}`); continue; }
        if (statesByLgd.has(r.lgd_code) && statesByLgd.get(r.lgd_code).id !== s.id) { fail('states', row, `lgd_code ${r.lgd_code} belongs to another state`); continue; }
        if (s.lgd_code) { e.unchanged++; continue; }
        await client.query(`UPDATE states SET lgd_code=$2${pub ? ', is_published=true' : ''} WHERE id=$1`, [s.id, r.lgd_code]);
        s.lgd_code = r.lgd_code; statesByLgd.set(r.lgd_code, s); e.updated++;
      }
    }

    // ---- districts ----
    const di = readCsv(opt.dir, 'districts.csv');
    if (di) {
      const e = (report.entities.districts = emptyCounts()); report.checksums['districts.csv'] = di.sum;
      for (const [i, r] of di.rows.entries()) {
        e.rows++; const row = i + 2;
        if (!r.name) { fail('districts', row, 'name is required'); continue; }
        const s = resolveState(r);
        if (!s) { fail('districts', row, 'state not found (give state_lgd_code or state_name)'); continue; }
        const byCode = r.lgd_code ? districtsByLgd.get(r.lgd_code) : undefined;
        const byName = districts.get(`${s.id}|${norm(r.name)}`);
        if (byCode && byCode.state_id !== s.id) { fail('districts', row, `lgd_code ${r.lgd_code} already belongs to a district in another state`); continue; }
        const ex = byCode ?? byName;
        if (ex) {
          if (ex.lgd_code && r.lgd_code && ex.lgd_code !== r.lgd_code) { fail('districts', row, `${ex.name} already has lgd_code ${ex.lgd_code}`); continue; }
          if (!ex.lgd_code && r.lgd_code) {
            await client.query(`UPDATE districts SET lgd_code=$2${pub ? ', is_published=true' : ''} WHERE id=$1`, [ex.id, r.lgd_code]);
            ex.lgd_code = r.lgd_code; districtsByLgd.set(r.lgd_code, ex); e.updated++;
          } else if (pub) { await client.query('UPDATE districts SET is_published=true WHERE id=$1 AND NOT is_published', [ex.id]); e.unchanged++; } else e.unchanged++;
          continue;
        }
        const ins = (await client.query(`INSERT INTO districts(state_id,name,lgd_code,source,is_published) VALUES ($1,$2,$3,$4,$5) RETURNING id,state_id,name,lgd_code`,
          [s.id, r.name, r.lgd_code || null, opt.source, pub])).rows[0];
        districts.set(`${s.id}|${norm(r.name)}`, ins); if (ins.lgd_code) districtsByLgd.set(ins.lgd_code, ins); e.created++;
      }
    }

    // ---- cities ----
    const ci = readCsv(opt.dir, 'cities.csv');
    if (ci) {
      const e = (report.entities.cities = emptyCounts()); report.checksums['cities.csv'] = ci.sum;
      for (const [i, r] of ci.rows.entries()) {
        e.rows++; const row = i + 2;
        if (!r.name) { fail('cities', row, 'name is required'); continue; }
        const type = (r.type || 'city').toLowerCase();
        if (!TYPES.has(type)) { fail('cities', row, `type must be one of metro, city, town, village (got "${r.type}")`); continue; }
        const d = resolveDistrict(r);
        if (!d) { fail('cities', row, 'district not found (give district_lgd_code, or state_name + district_name)'); continue; }
        let lat: number | null = null, lng: number | null = null;
        if (r.latitude || r.longitude) {
          lat = Number(r.latitude); lng = Number(r.longitude);
          if (!r.latitude || !r.longitude || Number.isNaN(lat) || Number.isNaN(lng)) { fail('cities', row, 'latitude and longitude must both be numbers'); continue; }
          if (!inIndia(lat, lng)) { fail('cities', row, `coordinates (${lat}, ${lng}) are outside India - latitude/longitude swapped?`); continue; }
        }
        const byCode = r.lgd_code ? citiesByLgd.get(r.lgd_code) : undefined;
        const byName = cities.get(`${d.id}|${norm(r.name)}`);
        if (byCode && byCode.district_id !== d.id) { fail('cities', row, `lgd_code ${r.lgd_code} already belongs to a city in another district`); continue; }
        const ex = byCode ?? byName;
        if (ex) {
          if (ex.lgd_code && r.lgd_code && ex.lgd_code !== r.lgd_code) { fail('cities', row, `${ex.name} already has lgd_code ${ex.lgd_code}`); continue; }
          const needCode = !ex.lgd_code && r.lgd_code, needCoords = ex.latitude == null && lat != null;
          if (needCode || needCoords || pub) {
            await client.query(`UPDATE cities SET lgd_code=COALESCE(lgd_code,$2), latitude=COALESCE(latitude,$3), longitude=COALESCE(longitude,$4)${pub ? ', is_published=true' : ''} WHERE id=$1`,
              [ex.id, r.lgd_code || null, lat, lng]);
            if (needCode) { ex.lgd_code = r.lgd_code; citiesByLgd.set(r.lgd_code, ex); }
            if (needCoords) { ex.latitude = lat; ex.longitude = lng; }
          }
          needCode || needCoords ? e.updated++ : e.unchanged++;
          continue;
        }
        const ins = (await client.query(`INSERT INTO cities(district_id,name,type,lgd_code,latitude,longitude,source,is_published) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
                                         RETURNING id,district_id,name,lgd_code,latitude,longitude`, [d.id, r.name, type, r.lgd_code || null, lat, lng, opt.source, pub])).rows[0];
        cities.set(`${d.id}|${norm(r.name)}`, ins); if (ins.lgd_code) citiesByLgd.set(ins.lgd_code, ins); e.created++;
      }
    }

    // ---- localities (batched) ----
    const lo = readCsv(opt.dir, 'localities.csv');
    if (lo) {
      const e = (report.entities.localities = emptyCounts()); report.checksums['localities.csv'] = lo.sum;
      const existing = new Set<string>();
      for (const l of (await client.query('SELECT city_id,name FROM localities')).rows) existing.add(`${l.city_id}|${norm(l.name)}`);
      const batch: { city: string; name: string; lat: number | null; lng: number | null }[] = [];
      const seen = new Set<string>();
      const flush = async () => {
        if (!batch.length) return;
        await client.query(`INSERT INTO localities(city_id,name,latitude,longitude,source,is_published)
          SELECT c,n,la,lo,$5,$6 FROM unnest($1::uuid[],$2::text[],$3::numeric[],$4::numeric[]) AS t(c,n,la,lo) ON CONFLICT DO NOTHING`,
          [batch.map((b) => b.city), batch.map((b) => b.name), batch.map((b) => b.lat), batch.map((b) => b.lng), opt.source, pub]);
        batch.length = 0;
      };
      for (const [i, r] of lo.rows.entries()) {
        e.rows++; const row = i + 2;
        if (!r.name) { fail('localities', row, 'name is required'); continue; }
        const c = resolveCity(r);
        if (!c) { fail('localities', row, 'city not found (give city_lgd_code, or state_name + district_name + city_name)'); continue; }
        let lat: number | null = null, lng: number | null = null;
        if (r.latitude || r.longitude) {
          lat = Number(r.latitude); lng = Number(r.longitude);
          if (!r.latitude || !r.longitude || Number.isNaN(lat) || Number.isNaN(lng) || !inIndia(lat, lng)) { fail('localities', row, 'invalid or out-of-India coordinates'); continue; }
        }
        const key = `${c.id}|${norm(r.name)}`;
        if (existing.has(key) || seen.has(key)) { e.unchanged++; continue; }
        seen.add(key); batch.push({ city: c.id, name: r.name, lat, lng }); e.created++;
        if (batch.length >= 1000) await flush();
      }
      await flush();
    }

    // ---- pincodes (batched) ----
    const pc = readCsv(opt.dir, 'pincodes.csv');
    if (pc) {
      const e = (report.entities.pincodes = emptyCounts()); report.checksums['pincodes.csv'] = pc.sum;
      const have = new Set<string>();
      for (const p of (await client.query('SELECT code,district_id FROM pincodes')).rows) have.add(`${p.code}|${p.district_id}`);
      const batch: { code: string; d: string }[] = [];
      const flush = async () => {
        if (!batch.length) return;
        await client.query(`INSERT INTO pincodes(code,district_id,source) SELECT c,d,$3 FROM unnest($1::text[],$2::uuid[]) AS t(c,d) ON CONFLICT DO NOTHING`,
          [batch.map((b) => b.code), batch.map((b) => b.d), opt.source]);
        batch.length = 0;
      };
      for (const [i, r] of pc.rows.entries()) {
        e.rows++; const row = i + 2;
        if (!/^[1-9][0-9]{5}$/.test(r.pincode ?? '')) { fail('pincodes', row, `"${r.pincode}" is not a valid 6-digit PIN code`); continue; }
        const d = resolveDistrict(r);
        if (!d) { fail('pincodes', row, 'district not found (give district_lgd_code, or state_name + district_name)'); continue; }
        const key = `${r.pincode}|${d.id}`;
        if (have.has(key)) { e.unchanged++; continue; }
        have.add(key); batch.push({ code: r.pincode, d: d.id }); e.created++;
        if (batch.length >= 2000) await flush();
      }
      await flush();
    }

    if (!st && !di && !ci && !lo && !pc) throw new Error(`No CSV files found in ${opt.dir} (expected states.csv, districts.csv, cities.csv, localities.csv and/or pincodes.csv)`);

    // ---- safety gate ----
    const totals = Object.values(report.entities).reduce((a, c) => ({ rows: a.rows + c.rows, rej: a.rej + c.rejected }), { rows: 0, rej: 0 });
    const pct = totals.rows ? (totals.rej / totals.rows) * 100 : 0;
    if (opt.apply && pct > opt.maxRejectPercent) {
      report.aborted = true; report.abortReason = `${pct.toFixed(1)}% of rows were rejected (limit ${opt.maxRejectPercent}%). Nothing was written. Fix the data and run again.`;
      await client.query('ROLLBACK');
    } else {
      await client.query(opt.apply ? 'COMMIT' : 'ROLLBACK');
    }
    await pool.query(`UPDATE import_runs SET status='succeeded', finished_at=now(), summary=$2, checksums=$3 WHERE id=$1`, [run.id, JSON.stringify({ entities: report.entities, aborted: report.aborted, abortReason: report.abortReason }), JSON.stringify(report.checksums)]);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    await pool.query(`UPDATE import_runs SET status='failed', finished_at=now(), summary=$2 WHERE id=$1`, [run.id, JSON.stringify({ error: (err as Error).message })]);
    throw err;
  } finally { client.release(); }

  for (const er of report.errors.slice(0, 5000))
    await pool.query('INSERT INTO import_run_errors(run_id,entity,row_number,reason) VALUES ($1,$2,$3,$4)', [run.id, er.entity, er.row, er.reason]);
  return report;
}
