// Legacy finances_slip -> ledger: mapping, dry run, repeatable backfill, comparison.
import { FinError, loadRefs, getSettings, audit } from './core.mjs';
import { postVoucher } from './posting.mjs';
import { normLabel, tryMinor, num, currencyFromLabel, BASE_CURRENCY } from './money.mjs';

export const IMPORT_USER = { email: 'legacy-import', name: 'Legacy import', roles: ['admin'], perms: [{ action: '*', idara_id: null }] };

export async function loadMaps(db) {
  const [rows] = await db.query('SELECT * FROM fin_legacy_map');
  const m = new Map();
  for (const r of rows) m.set(`${r.idara_id}|${r.pay_mode}|${r.field}|${r.norm_value}`, r);
  return m;
}

export async function fetchSlips(db, where = '', params = []) {
  const [cols] = await db.query("SHOW COLUMNS FROM finances_slip LIKE 'currency'");
  const [rows] = await db.query(
    `SELECT f.id, f.slip_method, f.receipt_no, f.book_no, f.Pay_mode, DATE_FORMAT(f.slip_date,'%Y-%m-%d') slip_date,
            f.sliper_name, f.sliper_phone, f.sliper_amount, f.amount_purpose, f.amount_term, f.transac_method,
            f.signature, f.Feedback, ${cols.length ? 'f.currency' : 'NULL'} AS currency
     FROM finances_slip f ${where} ORDER BY f.id`, params);
  return rows;
}

const suspense = (refs, subtype, type) => refs.accounts.find((a) => a.subtype === subtype && a.type === type && a.is_active);

// Maps one legacy slip to a voucher spec. Never guesses: unmapped/ambiguous values go to suspense with a flag.
export function mapSlip(refs, maps, slip) {
  const flags = [];
  const idara = refs.idaraByLegacy.get(slip.slip_method);
  if (!idara) return { error: `Unknown idara "${slip.slip_method}"`, flags: ['unknown_idara'] };
  const mode = slip.Pay_mode;
  if (!['IN', 'OUT'].includes(mode)) return { error: `Unknown C/D "${mode}"`, flags: ['unknown_mode'] };
  const amount = tryMinor(slip.sliper_amount);
  if (amount === null) return { error: `Unparseable amount "${slip.sliper_amount}"`, flags: ['bad_amount'] };
  const get = (mm, field, value) => maps.get(`${idara.id}|${mm}|${field}|${normLabel(value)}`);

  let currency = currencyFromLabel(slip.currency);
  if (!currency) { currency = BASE_CURRENCY; flags.push('currency_assumed_PKR'); }

  const methodMap = get('*', 'method', slip.transac_method);
  let moneyAcc = methodMap && methodMap.status !== 'ambiguous' ? refs.accountById.get(Number(methodMap.account_id)) : null;
  if (!moneyAcc) { moneyAcc = suspense(refs, 'suspense', 'asset'); flags.push('method_unmapped'); }
  if (moneyAcc.subtype === 'cheque_in') flags.push(mode === 'IN' ? 'cheque_bank_unknown' : 'out_cheque_unmapped');
  if (mode === 'OUT' && moneyAcc.subtype === 'cheque_in') { moneyAcc = suspense(refs, 'suspense', 'asset'); }

  const termMap = get('*', 'term', slip.amount_term);
  const donationTypeId = termMap?.donation_type_id ?? null;
  if (slip.amount_term && !termMap) flags.push('term_unmapped');

  // Cash ⇄ bank transfer legs (lib/finance/transfer.mjs): the purpose only says which fund the money
  // belongs to. Both legs go through 3900 Inter-Fund Transfers, never income or expense: with the same
  // purpose on both legs 3900 nets to zero inside the fund; with different purposes (e.g. Construction
  // OUT, Land IN) the money moves from one fund to the other, as an inter-fund transfer should.
  const isTransfer = String(slip.book_no ?? '').trim() === 'TRF' && /^[A-Z]-T\d+$/.test(String(slip.receipt_no ?? '').trim());
  const pMap = isTransfer
    ? (get('IN', 'purpose', slip.amount_purpose) || get('OUT', 'purpose', slip.amount_purpose))
    : get(mode, 'purpose', slip.amount_purpose);
  const usable = pMap && pMap.status !== 'ambiguous' && pMap.fund_id;
  const unalloc = refs.fundByCode.get(`${idara.code}-UNALLOC`);
  let fundId = usable ? Number(pMap.fund_id) : Number(unalloc.id);
  let headId;
  if (isTransfer) {
    const via = refs.accounts.find((a) => a.subtype === 'fund_transfer' && a.is_active);
    if (!via) return { error: 'No active Inter-Fund Transfers account (3900) is configured.', flags: ['fund_transfer_missing'] };
    headId = Number(via.id);
  } else if (mode === 'IN') {
    const dt = refs.donationTypeById.get(Number(donationTypeId));
    headId = (usable && pMap.account_id) ? Number(pMap.account_id) : dt?.default_income_account_id ? Number(dt.default_income_account_id) : null;
    if (!headId) { headId = Number(suspense(refs, 'suspense', 'income').id); flags.push('income_head_unmapped'); }
  } else {
    headId = usable && pMap.account_id ? Number(pMap.account_id) : null;
    if (!headId) { headId = Number(suspense(refs, 'suspense', 'expense').id); }
  }
  if (!usable) flags.push(pMap ? 'purpose_ambiguous' : 'purpose_unmapped');
  if (pMap && pMap.status === 'proposed') flags.push('mapping_unconfirmed');

  let docNo = String(slip.receipt_no ?? '').trim();
  if (!docNo || docNo === 'null' || docNo === 'NaN') { flags.push('missing_number'); docNo = `LEGACY-${slip.id}`; }
  if (!/^\d+$/.test(docNo) && mode === 'IN' && !docNo.startsWith('LEGACY-') && !/^[A-Z]-T\d+$/.test(docNo)) flags.push('nonstandard_number');

  let status = 'post';
  if (amount === 0) { status = 'cancel'; flags.push('zero_amount'); }
  else if (moneyAcc.currency && moneyAcc.currency !== currency) { status = 'draft'; flags.push('fx_rate_missing'); }

  return {
    status, flags, idara, mode, amount, currency, moneyAcc,
    voucher: {
      voucher_type: mode, idara_id: idara.id, voucher_date: slip.slip_date, book_no: slip.book_no ? String(slip.book_no).trim() : null,
      party_name: slip.sliper_name, party_phone: slip.sliper_phone, signature: slip.signature, feedback: slip.Feedback,
      currency, amount_minor: amount, base_amount_minor: currency === BASE_CURRENCY ? amount : null,
      fund_id: fundId, donation_type_id: donationTypeId, head_account_id: headId, money_account_id: moneyAcc.id,
      project_id: usable && !isTransfer ? pMap.project_id : null, legacy_slip_id: slip.id, legacy_purpose: slip.amount_purpose,
      legacy_term: slip.amount_term, legacy_method: slip.transac_method, doc_no: docNo,
      override_reason: 'Legacy import', review_flags: flags.join(',') || null,
    },
  };
}

function summarize(refs, slips, mapped) {
  const byKey = (o, k, amt) => { o[k] = o[k] || { count: 0, total_minor: 0 }; o[k].count++; o[k].total_minor += amt; };
  const legacy = {}; const toLedger = {}; const flags = {}; const flagRows = {}; const mappingUse = {};
  for (let i = 0; i < slips.length; i++) {
    const s = slips[i]; const m = mapped[i];
    const amt = tryMinor(s.sliper_amount) ?? 0;
    byKey(legacy, `${s.slip_method}|${s.Pay_mode}|${s.transac_method}`, amt);
    if (m.error) { (flagRows.error = flagRows.error || []).push({ id: s.id, error: m.error }); continue; }
    if (m.status === 'post') byKey(toLedger, `${s.slip_method}|${s.Pay_mode}|${m.moneyAcc.code} ${m.moneyAcc.name}`, amt);
    for (const f of m.flags) {
      flags[f] = (flags[f] || 0) + 1;
      if (f !== 'mapping_unconfirmed' && f !== 'currency_assumed_PKR') {
        (flagRows[f] = flagRows[f] || []).push({ id: s.id, idara: s.slip_method, mode: s.Pay_mode, receipt_no: s.receipt_no, date: s.slip_date, amount: s.sliper_amount, purpose: s.amount_purpose, method: s.transac_method });
      }
    }
    const fund = refs.fundById.get(m.voucher.fund_id); const head = refs.accountById.get(m.voucher.head_account_id);
    const mk = `${s.slip_method}|${s.Pay_mode}|${s.amount_purpose}`;
    mappingUse[mk] = mappingUse[mk] || { idara: s.slip_method, mode: s.Pay_mode, purpose: s.amount_purpose, fund: fund ? `${fund.code} ${fund.name}` : '', head: head ? `${head.code} ${head.name}` : '', flags: m.flags.filter((f) => f.startsWith('purpose') || f === 'mapping_unconfirmed').join(','), count: 0, total_minor: 0 };
    mappingUse[mk].count++; mappingUse[mk].total_minor += amt;
  }
  // duplicate numbers within idara + mode
  const seen = new Map(); const dups = [];
  for (const s of slips) {
    const k = `${s.slip_method}|${s.Pay_mode}|${String(s.receipt_no ?? '').trim()}`;
    if (seen.has(k)) dups.push({ id: s.id, duplicate_of: seen.get(k), idara: s.slip_method, mode: s.Pay_mode, receipt_no: s.receipt_no }); else seen.set(k, s.id);
  }
  return {
    slip_count: slips.length,
    legacy_totals: Object.entries(legacy).map(([k, v]) => { const [idara, mode, method] = k.split('|'); return { idara, mode, method, ...v }; }),
    ledger_totals: Object.entries(toLedger).map(([k, v]) => { const [idara, mode, account] = k.split('|'); return { idara, mode, account, ...v }; }),
    flag_counts: flags, flag_rows: flagRows, duplicates: dups,
    mapping_use: Object.values(mappingUse).sort((a, b) => (a.idara + a.mode + a.purpose).localeCompare(b.idara + b.mode + b.purpose)),
    planned: {
      post: mapped.filter((m) => m.status === 'post').length,
      cancel: mapped.filter((m) => m.status === 'cancel').length,
      draft: mapped.filter((m) => m.status === 'draft').length,
      errors: mapped.filter((m) => m.error).length,
    },
  };
}

export async function dryRun(db) {
  const refs = await loadRefs(db);
  const maps = await loadMaps(db);
  const all = await fetchSlips(db);
  const [linked] = await db.query('SELECT legacy_slip_id FROM fin_voucher WHERE legacy_slip_id IS NOT NULL');
  const linkedSet = new Set(linked.map((r) => Number(r.legacy_slip_id)));
  const slips = all.filter((s) => !linkedSet.has(Number(s.id)));
  const mapped = slips.map((s) => mapSlip(refs, maps, s));
  return { ...summarize(refs, slips, mapped), already_linked: linkedSet.size, total_slips: all.length };
}

async function importOne(conn, db, refs, settings, maps, slip, batchId, usedNumbers, { draftUnlessConfirmed = false, createdBy = IMPORT_USER.email } = {}) {
  const m = mapSlip(refs, maps, slip);
  if (m.error) return { id: slip.id, error: m.error };
  if (draftUnlessConfirmed && m.status === 'post' && m.flags.some((f) => f !== 'currency_assumed_PKR')) m.status = 'draft';
  const v = m.voucher;
  const [[series]] = await conn.query('SELECT id FROM fin_doc_series WHERE idara_id = ? AND doc_type = ?', [v.idara_id, v.voucher_type]);
  const nk = `${series.id}|${v.doc_no}`;
  let dupSeq = 0;
  if (usedNumbers) {
    if (!usedNumbers.has(nk)) {
      const [[mx]] = await conn.query('SELECT MAX(dup_seq) d, COUNT(*) c FROM fin_voucher WHERE series_id = ? AND doc_no = ?', [series.id, v.doc_no]);
      usedNumbers.set(nk, num(mx.c) ? num(mx.d) + 1 : 0);
    }
    dupSeq = usedNumbers.get(nk);
    usedNumbers.set(nk, dupSeq + 1);
  }
  if (dupSeq > 0) v.review_flags = [v.review_flags, 'duplicate_number'].filter(Boolean).join(',');
  const status = m.status === 'cancel' ? 'cancelled' : 'draft';
  const [r] = await conn.query(
    `INSERT INTO fin_voucher (voucher_type, status, idara_id, series_id, doc_no, dup_seq, book_no, voucher_date, party_name, party_phone,
      signature, feedback, currency, amount_minor, base_amount_minor, fund_id, donation_type_id, head_account_id, money_account_id, project_id,
      legacy_slip_id, legacy_purpose, legacy_term, legacy_method, import_batch_id, review_flags, override_reason,
      created_by, approved_by, approved_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,IF(? IS NULL, NULL, NOW()))`,
    [v.voucher_type, status, v.idara_id, series.id, v.doc_no, dupSeq, v.book_no, v.voucher_date, v.party_name, v.party_phone,
      v.signature, v.feedback, v.currency, v.amount_minor, v.base_amount_minor, v.fund_id, v.donation_type_id, v.head_account_id, v.money_account_id, v.project_id,
      v.legacy_slip_id, v.legacy_purpose, v.legacy_term, v.legacy_method, batchId, v.review_flags, v.override_reason,
      createdBy, ...Array(2).fill(m.status === 'post' ? IMPORT_USER.email : null)]);
  if (m.status === 'post') {
    await postVoucher(db, IMPORT_USER, r.insertId, { conn, refs, settings, mirrorLegacy: false, skipBalanceChecks: true });
  }
  return { id: slip.id, voucher_id: r.insertId, status: m.status };
}

// Imports every slip not yet linked to a voucher, as one atomic batch. Re-running only picks up new slips.
export async function backfill(db, user) {
  const refs = await loadRefs(db);
  const settings = await getSettings(db);
  const maps = await loadMaps(db);
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const slips = await fetchSlips(conn, 'WHERE NOT EXISTS (SELECT 1 FROM fin_voucher v WHERE v.legacy_slip_id = f.id)');
    const [b] = await conn.query("INSERT INTO fin_import_batch (kind, status, created_by) VALUES ('legacy_backfill','active',?)", [user.email]);
    const batchId = b.insertId;
    const used = new Map();
    const results = [];
    for (const s of slips) results.push(await importOne(conn, db, refs, settings, maps, s, batchId, used));
    const summary = {
      slips: slips.length,
      posted: results.filter((r) => r.status === 'post').length,
      cancelled: results.filter((r) => r.status === 'cancel').length,
      drafts: results.filter((r) => r.status === 'draft').length,
      errors: results.filter((r) => r.error),
    };
    await conn.query('UPDATE fin_import_batch SET summary_json = ? WHERE id = ?', [JSON.stringify(summary), batchId]);
    await audit(conn, user, 'import_batch', batchId, 'backfill', { after: summary });
    await conn.commit();
    return { batch_id: batchId, ...summary };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

async function deleteImportedVouchers(conn, where, params) {
  const [vs] = await conn.query(`SELECT id FROM fin_voucher WHERE ${where}`, params);
  if (!vs.length) return 0;
  const ids = vs.map((v) => v.id);
  const ph = ids.map(() => '?').join(',');
  const [[matched]] = await conn.query(`SELECT COUNT(*) c FROM fin_recon_match m JOIN fin_journal_line l ON l.id = m.line_id WHERE l.voucher_id IN (${ph})`, ids);
  if (num(matched.c)) throw new FinError('Some imported lines are already matched in a bank reconciliation; unmatch them first.', 409);
  const [[reversed]] = await conn.query(`SELECT COUNT(*) c FROM fin_voucher WHERE reverses_id IN (${ph}) OR id IN (SELECT voucher_id FROM fin_cheque WHERE clearing_voucher_id IS NOT NULL AND voucher_id IN (${ph}))`, [...ids, ...ids]);
  if (num(reversed.c)) throw new FinError('Some imported vouchers have since been reversed or cleared; the batch can no longer be rolled back.', 409);
  await conn.query(`DELETE FROM fin_cheque WHERE voucher_id IN (${ph})`, ids);
  await conn.query(`DELETE FROM fin_journal_line WHERE voucher_id IN (${ph})`, ids);
  await conn.query(`DELETE FROM fin_voucher WHERE id IN (${ph})`, ids);
  return ids.length;
}

export async function rollbackBatch(db, user, batchId) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[b]] = await conn.query('SELECT * FROM fin_import_batch WHERE id = ? FOR UPDATE', [batchId]);
    if (!b) throw new FinError('Batch not found.', 404);
    if (b.status !== 'active') throw new FinError(`Batch is ${b.status}; only active (pre-cutover) batches can be rolled back.`, 409);
    const n = await deleteImportedVouchers(conn, 'import_batch_id = ?', [batchId]);
    await conn.query("UPDATE fin_import_batch SET status = 'rolled_back' WHERE id = ?", [batchId]);
    await audit(conn, user, 'import_batch', batchId, 'rollback', { after: { vouchers_removed: n } });
    await conn.commit();
    return { batch_id: batchId, vouchers_removed: n };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

export async function lockBatches(db, user) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [r] = await conn.query("UPDATE fin_import_batch SET status = 'locked', locked_by = ?, locked_at = NOW() WHERE status = 'active'", [user.email]);
    await audit(conn, user, 'import_batch', '*', 'lock', { reason: 'Cutover: legacy backfill locked' });
    await conn.commit();
    return { locked: r.affectedRows };
  } finally {
    conn.release();
  }
}

// Legacy vs ledger totals by idara / C-D / payment option, plus count check.
export async function compareTotals(db) {
  const slips = await fetchSlips(db);
  const legacy = new Map();
  for (const s of slips) {
    const k = `${s.slip_method}|${s.Pay_mode}|${s.transac_method}`;
    const r = legacy.get(k) || { count: 0, total_minor: 0 };
    r.count++; r.total_minor += tryMinor(s.sliper_amount) ?? 0; legacy.set(k, r);
  }
  // ledger side: the original (non-reversal) voucher linked to each slip, measured on its posted money line
  const [rows] = await db.query(
    `SELECT f.slip_method, f.Pay_mode, f.transac_method, COUNT(DISTINCT v.id) cnt,
            SUM(CASE WHEN v.status = 'posted' THEN v.amount_minor ELSE 0 END) posted_minor,
            SUM(CASE WHEN v.status = 'posted' THEN 1 ELSE 0 END) posted_cnt,
            SUM(CASE WHEN v.status = 'cancelled' THEN 1 ELSE 0 END) cancelled_cnt,
            SUM(CASE WHEN v.status IN ('draft','pending_approval') THEN 1 ELSE 0 END) draft_cnt,
            SUM(CASE WHEN v.status IN ('draft','pending_approval') THEN v.amount_minor ELSE 0 END) draft_minor
     FROM fin_voucher v JOIN finances_slip f ON f.id = v.legacy_slip_id
     GROUP BY f.slip_method, f.Pay_mode, f.transac_method`);
  const [[lineCheck]] = await db.query(
    `SELECT COALESCE(SUM(l.debit_minor),0) dr, COALESCE(SUM(l.credit_minor),0) cr FROM fin_journal_line l
     JOIN fin_voucher v ON v.id = l.voucher_id WHERE v.legacy_slip_id IS NOT NULL`);
  const out = [];
  for (const [k, lg] of legacy) {
    const [idara, mode, method] = k.split('|');
    const r = rows.find((x) => x.slip_method === idara && x.Pay_mode === mode && x.transac_method === method) || {};
    const posted = num(r.posted_minor); const drafts = num(r.draft_minor);
    out.push({
      idara, mode, method, legacy_count: lg.count, legacy_total_minor: lg.total_minor,
      linked_count: num(r.cnt), posted_count: num(r.posted_cnt), cancelled_count: num(r.cancelled_cnt), draft_count: num(r.draft_cnt),
      posted_total_minor: posted, draft_total_minor: drafts, difference_minor: lg.total_minor - posted - drafts,
    });
  }
  return { rows: out.sort((a, b) => (a.idara + a.mode + a.method).localeCompare(b.idara + b.mode + b.method)), ledger_debits_minor: num(lineCheck.dr), ledger_credits_minor: num(lineCheck.cr) };
}

// Removes the (pre-cutover / unposted) voucher linked to a slip that is about to be deleted.
export async function unlinkLegacySlip(conn, slipId) {
  return deleteImportedVouchers(conn, 'legacy_slip_id = ?', [slipId]);
}

// Called after a legacy slip is created/edited. Imports (or re-imports) it so the ledger stays in step.
// Returns { blocked: reason } when the slip is linked to a locked / ledger-originated posting.
export async function syncLegacySlip(conn, db, user, slipId, { autopost }) {
  const [[v]] = await conn.query('SELECT v.*, b.status batch_status FROM fin_voucher v LEFT JOIN fin_import_batch b ON b.id = v.import_batch_id WHERE v.legacy_slip_id = ? FOR UPDATE', [slipId]);
  if (v) {
    const replaceable = v.import_batch_id ? v.batch_status === 'active' : (v.status !== 'posted' && v.created_by === 'legacy-sync');
    if (!replaceable) return { blocked: true, voucher_id: v.id };
    await deleteImportedVouchers(conn, 'id = ?', [v.id]);
    if (!v.import_batch_id && !autopost) return { removed: v.id };
  } else if (!autopost) {
    return { skipped: true };
  }
  const refs = await loadRefs(conn);
  const settings = await getSettings(conn);
  const maps = await loadMaps(conn);
  const [slip] = await fetchSlips(conn, 'WHERE f.id = ?', [slipId]);
  if (!slip) return { removed: true };
  const m = mapSlip(refs, maps, slip);
  if (m.error) return { error: m.error };
  if (v?.import_batch_id) return importOne(conn, db, refs, settings, maps, slip, v.import_batch_id, new Map());
  // Live auto-post from the legacy form: posts only when every mapping is confirmed; otherwise a draft for Finance review.
  return importOne(conn, db, refs, settings, maps, slip, null, new Map(), { draftUnlessConfirmed: true, createdBy: 'legacy-sync' });
}
