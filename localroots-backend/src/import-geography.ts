// Usage: npm run import:geo -- --dir ./data/geo [--apply] [--publish] [--source lgd-2026-01] [--max-reject-percent 5]
// Default is a DRY RUN: it reports exactly what would happen and writes nothing.
import { runImport } from './geo/importer.js';
import { pool } from './db.js';
import fs from 'node:fs';

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const val = (n: string, d?: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : d; };
const dir = val('dir');
if (!dir) { console.error('Usage: npm run import:geo -- --dir ./data/geo [--apply] [--publish] [--source NAME] [--max-reject-percent 5]'); process.exit(1); }

const report = await runImport({
  dir, apply: flag('apply'), publish: flag('publish'), source: val('source', 'lgd-import')!, maxRejectPercent: Number(val('max-reject-percent', '5')),
});
console.log(`\nImport ${report.mode === 'apply' ? 'APPLY' : 'DRY RUN (nothing written)'}  run=${report.runId}`);
console.table(report.entities);
if (report.errors.length) {
  console.log(`\n${report.errors.length} rejected row(s). First 20:`);
  for (const e of report.errors.slice(0, 20)) console.log(`  ${e.entity} row ${e.row}: ${e.reason}`);
}
const out = `import-report-${report.runId}.json`;
fs.writeFileSync(out, JSON.stringify(report, null, 2));
console.log(`\nFull report: ${out}`);
if (report.aborted) { console.error(`\nABORTED: ${report.abortReason}`); process.exitCode = 2; }
else if (report.mode === 'dry_run') console.log('\nLooks right? Re-run the same command with --apply to write it. Add --publish to make imported places visible to users.');
else console.log(`\nDone. ${flag('publish') ? 'Imported places are published.' : 'Imported places are UNPUBLISHED (re-run with --apply --publish to show them to users).'}`);
await pool.end();
