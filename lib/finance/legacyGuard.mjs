// Server-side rules for the legacy /api/finance/slips endpoints once the ledger is installed.
import { getFinanceUser, requirePerm, allowedIdaras, getSettings, audit, FinError } from './core.mjs';
import { allocateNumber, isNumberUsed } from './posting.mjs';
import { syncLegacySlip, unlinkLegacySlip } from './legacy.mjs';
import { currencyFromLabel } from './money.mjs';

export async function ledgerInstalled(db) {
  try { await db.query('SELECT 1 FROM fin_schema_version LIMIT 1'); return true; } catch { return false; }
}

export async function legacyUser(db, request, action) {
  const user = await getFinanceUser(db, request);
  requirePerm(user, action);
  return user;
}

export async function idaraIdFor(db, legacyName) {
  const [[i]] = await db.query('SELECT * FROM fin_idara WHERE legacy_name = ?', [legacyName]);
  return i || null;
}

export async function allowedLegacyNames(db, user) {
  const allowed = allowedIdaras(user, 'view');
  if (!allowed) return null;
  if (!allowed.length) return [];
  const [rows] = await db.query(`SELECT legacy_name FROM fin_idara WHERE id IN (${allowed.join(',')})`);
  return rows.map((r) => r.legacy_name);
}

export const ACCOUNTING_FIELDS = ['slip_method', 'Pay_mode', 'receipt_no', 'book_no', 'slip_date', 'sliper_amount', 'amount_purpose', 'amount_term', 'transac_method', 'currency'];

// Creates a legacy slip safely: per-idara lock, duplicate-number check, currency stored, optional ledger auto-post.
export async function createLegacySlip(db, user, body) {
  const idara = await idaraIdFor(db, body.slip_method);
  if (!idara) throw new FinError(`Unknown idara "${body.slip_method}".`);
  requirePerm(user, 'create', idara.id);
  const mode = body.Pay_Mode === 'OUT' ? 'OUT' : 'IN';
  const settings = await getSettings(db);
  const currency = currencyFromLabel(body.currency) || 'PKR';
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    // Serialise with ledger postings by locking the same number series row.
    await conn.query('SELECT id FROM fin_doc_series WHERE idara_id = ? AND doc_type = ? FOR UPDATE', [idara.id, mode]);
    let receiptNo = body.receipt_no == null ? '' : String(body.receipt_no).trim();
    let bookNo = body.book_no == null ? null : String(body.book_no).trim();
    if (receiptNo) {
      if (await isNumberUsed(conn, idara, mode, receiptNo)) {
        throw new FinError(`Receipt/voucher number ${receiptNo} is already used for ${body.slip_method} ${mode} (possibly inside a receipt-book range). Check the receipt book.`, 409);
      }
      // Keep the shared series ahead of manually typed numbers.
      const n = mode === 'IN' ? (/^\d+$/.test(receiptNo) ? Number(receiptNo) : null) : Number((receiptNo.match(/^[A-Z]-(\d+)/) || [])[1]);
      if (n) await conn.query('UPDATE fin_doc_series SET next_number = GREATEST(next_number, ?), current_book = IF(? IS NULL OR ? = \'\', current_book, ?) WHERE idara_id = ? AND doc_type = ?',
        [n + 1, mode === 'IN' ? bookNo : null, mode === 'IN' ? bookNo : null, mode === 'IN' ? bookNo : null, idara.id, mode]);
    } else {
      const a = await allocateNumber(conn, idara, mode, bookNo);
      receiptNo = a.doc_no; bookNo = a.book_no;
    }
    const [r] = await conn.query(
      `INSERT INTO finances_slip (slip_method, receipt_no, book_no, Pay_mode, slip_date, sliper_name, sliper_phone, sliper_amount,
        amount_purpose, amount_term, transac_method, signature, Feedback, currency)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [body.slip_method, receiptNo, bookNo, mode, body.slip_date || null, body.sliper_name, body.sliper_phone ?? null, body.sliper_amount,
        body.amount_purpose ?? null, body.amount_term ?? null, body.transac_method ?? null, body.signature ?? user.name, body.Feedback ?? null, currency]);
    let ledger = null;
    if (settings.legacy_autopost === '1') ledger = await syncLegacySlip(conn, db, user, r.insertId, { autopost: true });
    await audit(conn, user, 'legacy_slip', r.insertId, 'create', { after: { receipt_no: receiptNo, ledger } });
    await conn.commit();
    return { id: r.insertId, receipt_no: receiptNo, book_no: bookNo, ledger };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

// Validates a legacy edit. Accounting changes re-sync an unlocked import, otherwise they are refused.
export async function beforeLegacyUpdate(conn, db, user, id, changes) {
  const [[slip]] = await conn.query('SELECT * FROM finances_slip WHERE id = ? FOR UPDATE', [id]);
  if (!slip) return { notFound: true };
  const idara = await idaraIdFor(conn, slip.slip_method);
  if (idara) requirePerm(user, 'create', idara.id);
  if (changes.slip_method && changes.slip_method !== slip.slip_method) {
    const to = await idaraIdFor(conn, changes.slip_method);
    if (to) requirePerm(user, 'create', to.id);
  }
  const fmtDate = (d) => (d instanceof Date ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : String(d || '').slice(0, 10));
  const changed = ACCOUNTING_FIELDS.filter((f) => {
    if (changes[f] === undefined || changes[f] === null || changes[f] === '') return false;
    if (f === 'slip_date') return fmtDate(changes[f]) !== fmtDate(slip.slip_date);
    if (f === 'currency') return (currencyFromLabel(changes[f]) || 'PKR') !== (slip.currency || 'PKR');
    return String(changes[f]).trim() !== String(slip[f] ?? '').trim();
  });
  const [[v]] = await conn.query(
    'SELECT v.id, v.status, v.import_batch_id, v.created_by, b.status batch_status FROM fin_voucher v LEFT JOIN fin_import_batch b ON b.id = v.import_batch_id WHERE v.legacy_slip_id = ?', [id]);
  if (v && changed.length) {
    const replaceable = v.import_batch_id ? v.batch_status === 'active' : (v.status !== 'posted' && v.created_by === 'legacy-sync');
    if (!replaceable) {
      throw new FinError(`This ${slip.Pay_mode === 'OUT' ? 'voucher' : 'receipt'} is posted in the ledger, so ${changed.join(', ')} can no longer be edited. Open it in Finance Ledger and use Reverse & Replace.`, 409, { changed, voucher_id: v.id });
    }
  }
  return { slip, changed, voucher: v };
}

export async function afterLegacyUpdate(conn, db, user, id, check, changes) {
  const settings = await getSettings(conn);
  if (check.voucher && check.changed.length) await syncLegacySlip(conn, db, user, id, { autopost: settings.legacy_autopost === '1' });
  else if (check.voucher && (changes.sliper_name || changes.sliper_phone)) {
    await conn.query('UPDATE fin_voucher SET party_name = COALESCE(?, party_name), party_phone = COALESCE(?, party_phone) WHERE id = ?',
      [changes.sliper_name || null, changes.sliper_phone || null, check.voucher.id]);
  }
  await audit(conn, user, 'legacy_slip', id, 'update', { before: check.slip, after: changes });
}

export async function beforeLegacyDelete(conn, db, user, id) {
  requirePerm(user, 'delete_legacy');
  const [[slip]] = await conn.query('SELECT * FROM finances_slip WHERE id = ? FOR UPDATE', [id]);
  if (!slip) return { notFound: true };
  const [[v]] = await conn.query(
    'SELECT v.id, v.status, v.import_batch_id, v.created_by, b.status batch_status FROM fin_voucher v LEFT JOIN fin_import_batch b ON b.id = v.import_batch_id WHERE v.legacy_slip_id = ?', [id]);
  if (v) {
    const replaceable = v.import_batch_id ? v.batch_status === 'active' : (v.status !== 'posted' && v.created_by === 'legacy-sync');
    if (!replaceable) throw new FinError('This document is posted in the ledger and cannot be deleted. Reverse it in Finance Ledger instead; the original stays on record.', 409);
    await unlinkLegacySlip(conn, id); // removes the unposted / pre-cutover voucher first
  }
  await audit(conn, user, 'legacy_slip', id, 'delete', { before: slip });
  return { slip };
}
