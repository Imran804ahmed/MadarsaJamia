#!/usr/bin/env node
// Adds finances_slip.sub_head (slip-only sub head of an IN slip; printed on the receipt, never counted).
//   node scripts/finance/add-sub-head-column.mjs [--db NAME]
// Additive and idempotent: an empty nullable column; running it again does nothing. Works with or
// without the ledger installed.
import { connect } from './migrate.mjs';
import { addSubHeadColumn } from '../../lib/finance/slipSubHead.mjs';

const di = process.argv.indexOf('--db');
const db = await connect(di > 0 ? process.argv[di + 1] : undefined);
try {
  const [[{ name }]] = await db.query('SELECT DATABASE() name');
  console.log(await addSubHeadColumn(db) ? `Added finances_slip.sub_head to ${name}` : `${name}: finances_slip.sub_head already exists`);
} finally {
  await db.end();
}
