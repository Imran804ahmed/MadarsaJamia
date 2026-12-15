// finances_slip.sub_head: the slip-only sub head of an IN slip (e.g. Construction → Cement).
// It is printed on the receipt and nothing else: no total, filter, summary or ledger posting reads it.
// The column is optional, so the slip pages keep working on a database that does not have it yet.
// Add it with: node scripts/finance/add-sub-head-column.mjs   (or migrate.mjs apply)

let present = false; // only a positive answer is cached, so the column is picked up once it is added

export async function hasSubHeadColumn(db) {
  if (present) return true;
  const [cols] = await db.query("SHOW COLUMNS FROM finances_slip LIKE 'sub_head'");
  present = cols.length > 0;
  return present;
}

// Idempotent and additive: an empty, nullable column; existing rows are not touched.
export async function addSubHeadColumn(db) {
  if (await hasSubHeadColumn(db)) return false;
  await db.query('ALTER TABLE finances_slip ADD COLUMN sub_head VARCHAR(100) NULL DEFAULT NULL');
  present = true;
  return true;
}
