import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from './db.js';

// 28 states + 8 union territories (ISO 3166-2:IN codes)
const STATES: [string, string][] = [
  ['Andhra Pradesh','AP'],['Arunachal Pradesh','AR'],['Assam','AS'],['Bihar','BR'],['Chhattisgarh','CG'],
  ['Goa','GA'],['Gujarat','GJ'],['Haryana','HR'],['Himachal Pradesh','HP'],['Jharkhand','JH'],
  ['Karnataka','KA'],['Kerala','KL'],['Madhya Pradesh','MP'],['Maharashtra','MH'],['Manipur','MN'],
  ['Meghalaya','ML'],['Mizoram','MZ'],['Nagaland','NL'],['Odisha','OD'],['Punjab','PB'],
  ['Rajasthan','RJ'],['Sikkim','SK'],['Tamil Nadu','TN'],['Telangana','TG'],['Tripura','TR'],
  ['Uttar Pradesh','UP'],['Uttarakhand','UT'],['West Bengal','WB'],
];
const UTS: [string, string][] = [
  ['Andaman and Nicobar Islands','AN'],['Chandigarh','CH'],['Dadra and Nagar Haveli and Daman and Diu','DH'],
  ['Delhi','DL'],['Jammu and Kashmir','JK'],['Ladakh','LA'],['Lakshadweep','LD'],['Puducherry','PY'],
];
const CATEGORIES: [string, string][] = [
  ['food-restaurants','Food & Restaurants'],['groceries','Groceries & Daily Needs'],
  ['clothing-fashion','Clothing & Fashion'],['handicrafts','Handicrafts & Artisans'],
  ['services','Local Services'],['health-wellness','Health & Wellness'],
  ['electronics-repair','Electronics & Repair'],['tourism-hotspots','Tourism & Hotspots'],
  ['education','Education & Coaching'],['other','Other'],
];
// Small DEV-ONLY geography sample. Real data comes from the LGD import pipeline; no coordinates are invented.
const DEV_GEO = [
  { state: 'KA', district: 'Bengaluru Urban', city: 'Bengaluru', type: 'metro', localities: ['Indiranagar','Koramangala'] },
  { state: 'KA', district: 'Mysuru', city: 'Mysuru', type: 'city', localities: [] },
  { state: 'KA', district: 'Dakshina Kannada', city: 'Mangaluru', type: 'city', localities: [] },
];

export async function seed(log = console.log) {
  for (const [name, code] of STATES)
    await pool.query(`INSERT INTO states(name,code,type,source) VALUES ($1,$2,'state','seed') ON CONFLICT DO NOTHING`, [name, code]);
  for (const [name, code] of UTS)
    await pool.query(`INSERT INTO states(name,code,type,source) VALUES ($1,$2,'union_territory','seed') ON CONFLICT DO NOTHING`, [name, code]);
  let i = 0;
  for (const [slug, name] of CATEGORIES)
    await pool.query(`INSERT INTO categories(slug,name,sort_order) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`, [slug, name, i++]);
  for (const g of DEV_GEO) {
    const s = (await pool.query('SELECT id FROM states WHERE code=$1', [g.state])).rows[0].id;
    await pool.query(`INSERT INTO districts(state_id,name,source) VALUES ($1,$2,'dev-sample') ON CONFLICT DO NOTHING`, [s, g.district]);
    const d = (await pool.query('SELECT id FROM districts WHERE state_id=$1 AND name=$2', [s, g.district])).rows[0].id;
    await pool.query(`INSERT INTO cities(district_id,name,type,source) VALUES ($1,$2,$3,'dev-sample') ON CONFLICT DO NOTHING`, [d, g.city, g.type]);
    const c = (await pool.query('SELECT id FROM cities WHERE district_id=$1 AND name=$2', [d, g.city])).rows[0].id;
    for (const l of g.localities)
      await pool.query(`INSERT INTO localities(city_id,name,source) VALUES ($1,$2,'dev-sample') ON CONFLICT DO NOTHING`, [c, l]);
  }
  const n = (await pool.query('SELECT count(*)::int AS n FROM states')).rows[0].n;
  log(`seeded: ${n} states/UTs, ${CATEGORIES.length} categories, dev geography sample`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  seed().then(() => pool.end()).catch((e) => { console.error(e); process.exit(1); });
}
