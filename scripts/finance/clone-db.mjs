#!/usr/bin/env node
// Creates an isolated copy of the finance-related tables for dry runs and verification:
//   node scripts/finance/clone-db.mjs <target_db> [--source NAME]
// Copies finances_slip, login and sessions only. Refuses to overwrite the source database.
import { connect } from './migrate.mjs';

const target = process.argv[2];
const si = process.argv.indexOf('--source');
if (!target || !/^[A-Za-z0-9_]+$/.test(target)) { console.error('Usage: clone-db.mjs <target_db>'); process.exit(1); }
const db = await connect(si > 0 ? process.argv[si + 1] : undefined);
const [[{ source }]] = await db.query('SELECT DATABASE() source');
if (source === target) { console.error('Target must differ from the source database.'); process.exit(1); }
await db.query(`DROP DATABASE IF EXISTS \`${target}\``);
await db.query(`CREATE DATABASE \`${target}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci`);
for (const t of ['finances_slip', 'login', 'sessions']) {
  await db.query(`CREATE TABLE \`${target}\`.\`${t}\` LIKE \`${source}\`.\`${t}\``);
  await db.query(`INSERT INTO \`${target}\`.\`${t}\` SELECT * FROM \`${source}\`.\`${t}\``);
}
const [[c]] = await db.query(`SELECT COUNT(*) n FROM \`${target}\`.finances_slip`);
console.log(`Cloned ${source} -> ${target} (${c.n} slips)`);
await db.end();
