#!/usr/bin/env node
// Finance ledger migration CLI.
//   node scripts/finance/migrate.mjs <command> [--db NAME] [--out FILE] [--yes]
// Commands:
//   status            show schema / batch / settings state
//   apply             create fin_* tables (additive), add finances_slip.currency and .sub_head, seed starter config
//   dryrun            legacy-slip -> journal mapping report, no writes (use --out report.json)
//   backfill          import every unlinked slip as one atomic batch (needs --yes)
//   compare           legacy vs ledger totals by idara / C-D / payment option
//   rollback-batch N  remove an active (pre-cutover) import batch (needs --yes)
//   lock              lock all active batches at cutover (needs --yes)
//   rollback          drop all fin_* tables (needs --yes); add --drop-currency-column to also drop finances_slip.currency
// Connection: DATABASE_HOST / DATABASE_USER / DATABASE_PASSWORD / DATABASE_NAME from env or .env.local.
import fs from 'node:fs';
import { addSubHeadColumn } from '../../lib/finance/slipSubHead.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import { seedAll } from '../../lib/finance/seed.mjs';
import { dryRun, backfill, compareTotals, rollbackBatch, lockBatches } from '../../lib/finance/legacy.mjs';
import { fmtMinor } from '../../lib/finance/money.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const cmd = args[0];
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const flag = (name) => args.includes(`--${name}`);
const CLI_USER = { email: 'cli-migration', name: 'CLI migration', roles: ['admin'], perms: [{ action: '*', idara_id: null }] };

function loadEnv() {
  const env = { ...process.env };
  const f = path.join(root, '.env.local');
  if (fs.existsSync(f)) {
    for (const line of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^([A-Z_]+)=(.*)$/);
      if (m && env[m[1]] === undefined) env[m[1]] = m[2].replace(/^"|"$/g, '');
    }
  }
  return env;
}

export async function connect(dbName) {
  const env = loadEnv();
  return mysql.createPool({
    host: env.DATABASE_HOST, user: env.DATABASE_USER,
    password: env.DATABASE_PASSWORD ?? env.DATABASE_PASWORD,
    database: dbName || env.DATABASE_NAME, waitForConnections: true, connectionLimit: 5,
  });
}

export async function applySchema(db) {
  const sql = fs.readFileSync(path.join(root, 'db/finance/001_ledger_schema.sql'), 'utf8')
    .split('\n').filter((l) => !l.trim().startsWith('--')).join('\n');
  for (const stmt of sql.split(/;\s*\n/).map((s) => s.trim()).filter(Boolean)) await db.query(stmt);
  const [col] = await db.query("SHOW COLUMNS FROM finances_slip LIKE 'currency'");
  if (!col.length) await db.query('ALTER TABLE finances_slip ADD COLUMN currency CHAR(3) NULL DEFAULT NULL');
  await addSubHeadColumn(db); // slip-only sub head (see lib/finance/slipSubHead.mjs)
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await seedAll(conn);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function dropSchema(db, { dropCurrencyColumn = false } = {}) {
  const tables = ['fin_recon_match', 'fin_bank_statement_item', 'fin_bank_statement', 'fin_cheque', 'fin_journal_line', 'fin_voucher',
    'fin_import_batch', 'fin_doc_series', 'fin_legacy_map', 'fin_fund_head_rule', 'fin_account_idara', 'fin_donation_type',
    'fin_project', 'fin_fund', 'fin_account', 'fin_idara', 'fin_period', 'fin_role_permission', 'fin_audit', 'fin_setting', 'fin_schema_version'];
  for (const t of tables) await db.query(`DROP TABLE IF EXISTS ${t}`);
  if (dropCurrencyColumn) {
    const [col] = await db.query("SHOW COLUMNS FROM finances_slip LIKE 'currency'");
    if (col.length) await db.query('ALTER TABLE finances_slip DROP COLUMN currency');
  }
}

function table(rows, cols) {
  if (!rows.length) { console.log('  (none)'); return; }
  const w = cols.map((c) => Math.max(c.length, ...rows.map((r) => String(r[c] ?? '').length)));
  console.log('  ' + cols.map((c, i) => c.padEnd(w[i])).join(' | '));
  for (const r of rows) console.log('  ' + cols.map((c, i) => String(r[c] ?? '').padEnd(w[i])).join(' | '));
}

async function main() {
  const db = await connect(opt('db'));
  const [[{ name }]] = await db.query('SELECT DATABASE() name');
  console.log(`Database: ${name}`);
  try {
    if (cmd === 'apply') {
      await applySchema(db);
      console.log('Schema applied and starter configuration seeded (existing rows untouched).');
    } else if (cmd === 'status') {
      const [[v]] = await db.query('SELECT MAX(version) v FROM fin_schema_version').catch(() => [[{ v: null }]]);
      console.log('Schema version:', v?.v ?? 'not installed');
      if (v?.v) {
        const [b] = await db.query('SELECT id, status, created_at, summary_json FROM fin_import_batch ORDER BY id');
        table(b.map((x) => ({ ...x, summary_json: (x.summary_json || '').slice(0, 80) })), ['id', 'status', 'created_at', 'summary_json']);
        const [s] = await db.query('SELECT setting_key, setting_value FROM fin_setting ORDER BY setting_key');
        table(s, ['setting_key', 'setting_value']);
        const [c] = await db.query('SELECT status, voucher_type, COUNT(*) n FROM fin_voucher GROUP BY status, voucher_type');
        table(c, ['status', 'voucher_type', 'n']);
      }
    } else if (cmd === 'dryrun') {
      const r = await dryRun(db);
      if (opt('out')) fs.writeFileSync(opt('out'), JSON.stringify(r, null, 2));
      console.log(`Slips: ${r.total_slips} total, ${r.already_linked} already linked, ${r.slip_count} to import`);
      console.log('Planned:', r.planned);
      console.log('Flags:', r.flag_counts);
      console.log('Legacy totals:');
      table(r.legacy_totals.map((x) => ({ ...x, total: fmtMinor(x.total_minor) })), ['idara', 'mode', 'method', 'count', 'total']);
      console.log('Duplicates:', r.duplicates.length);
    } else if (cmd === 'backfill') {
      if (!flag('yes')) throw new Error('Refusing to write without --yes. Run dryrun first.');
      console.log(await backfill(db, CLI_USER));
    } else if (cmd === 'compare') {
      const r = await compareTotals(db);
      table(r.rows.map((x) => ({ ...x, legacy_total: fmtMinor(x.legacy_total_minor), posted_total: fmtMinor(x.posted_total_minor), draft_total: fmtMinor(x.draft_total_minor), difference: fmtMinor(x.difference_minor) })),
        ['idara', 'mode', 'method', 'legacy_count', 'linked_count', 'posted_count', 'cancelled_count', 'draft_count', 'legacy_total', 'posted_total', 'draft_total', 'difference']);
      console.log(`Ledger debits ${fmtMinor(r.ledger_debits_minor)} = credits ${fmtMinor(r.ledger_credits_minor)}: ${r.ledger_debits_minor === r.ledger_credits_minor}`);
    } else if (cmd === 'rollback-batch') {
      if (!flag('yes')) throw new Error('Refusing to write without --yes.');
      console.log(await rollbackBatch(db, CLI_USER, Number(args[1])));
    } else if (cmd === 'lock') {
      if (!flag('yes')) throw new Error('Refusing to write without --yes.');
      console.log(await lockBatches(db, CLI_USER));
    } else if (cmd === 'rollback') {
      if (!flag('yes')) throw new Error('Refusing to drop tables without --yes.');
      await dropSchema(db, { dropCurrencyColumn: flag('drop-currency-column') });
      console.log('fin_* tables dropped. finances_slip data untouched.');
    } else {
      console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 15).join('\n'));
    }
  } finally {
    await db.end();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
}
