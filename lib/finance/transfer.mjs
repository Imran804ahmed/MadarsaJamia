// Cash ⇄ bank transfers inside one idara, entered from the legacy slip form.
//
// A transfer is saved as two linked legacy slips that share one number (e.g. "C-T7", book "TRF"):
//   OUT from the source (Cash / Faysal / Meezan) and IN to the destination.
// The old dashboard therefore shows the money leaving one card and arriving on the other, while the
// idara's grand total stays the same. The OUT leg carries the purpose the money leaves (e.g. Construction)
// and the IN leg the purpose it goes to (same by default, or e.g. Land). The ledger uses each purpose only
// to pick the fund and posts both legs through 3900 Inter-Fund Transfers — never income or expense.
// Works before and after the ledger is installed.
import { FinError, requirePerm, getSettings, audit } from './core.mjs';
import { tryMinor, currencyFromLabel } from './money.mjs';
import { idaraIdFor } from './legacyGuard.mjs';
import { syncLegacySlip } from './legacy.mjs';
import { TRANSFER_PURPOSE } from './seedData.mjs';
import { superHeadOf, newSlipPurposeError } from './heads.mjs';

export { TRANSFER_PURPOSE };
export const TRANSFER_BOOK = 'TRF';
export const TRANSFER_METHODS = {
  Cash: 'Cash',
  'FK Faysal Account (1482)': 'Faysal',
  'Meezan Account (4157)': 'Meezan',
};
const PREFIX = { 'Complex Jamia Ali': 'C', 'Madarsa Jamia Ali': 'M', 'Fikreakhirat Welfare': 'F' };
const TRANSFER_NO = /^[A-Z]-T\d+$/;

// A transfer leg is recognised by its number and book, not its purpose: both legs carry the idara's
// own Amount Purpose (e.g. Construction) and Amount Term so the money stays with the right fund.
export const isTransferSlip = (s) => !!s && String(s.book_no ?? '').trim() === TRANSFER_BOOK && TRANSFER_NO.test(String(s.receipt_no || '').trim());

// The other leg of a transfer (same idara and number, opposite direction).
export async function transferPartner(conn, slip, { lock = false } = {}) {
  if (!isTransferSlip(slip)) return null;
  const [[p]] = await conn.query(
    `SELECT * FROM finances_slip WHERE slip_method = ? AND receipt_no = ? AND book_no = ? AND Pay_mode <> ? AND id <> ? LIMIT 1${lock ? ' FOR UPDATE' : ''}`,
    [slip.slip_method, slip.receipt_no, TRANSFER_BOOK, slip.Pay_mode, slip.id]);
  return p || null;
}

function validDate(d) {
  const s = String(d || '').slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) ? s : null;
}

export async function createTransfer(db, { installed, user, body }) {
  const idaraName = body.slip_method;
  const prefix = PREFIX[idaraName];
  if (!prefix) throw new FinError(`Unknown idara "${idaraName}".`);
  const from = body.from_method;
  const to = body.to_method;
  if (!TRANSFER_METHODS[from] || !TRANSFER_METHODS[to]) throw new FinError('Choose where the money comes from and where it goes (Cash, Faysal or Meezan).');
  const amount = tryMinor(body.sliper_amount);
  if (amount === null || amount <= 0) throw new FinError('Enter an amount greater than zero.');
  const date = validDate(body.slip_date) || validDate(new Date().toISOString());
  const name = String(body.sliper_name || '').trim().slice(0, 100) || 'Internal transfer';
  const note = `Transfer ${TRANSFER_METHODS[from]} → ${TRANSFER_METHODS[to]}${body.note ? ` · ${String(body.note).trim()}` : ''}`.slice(0, 100);
  const currency = currencyFromLabel(body.currency) || 'PKR';
  const amountText = String(body.sliper_amount).trim();
  const purpose = String(body.amount_purpose || '').trim().slice(0, 100) || TRANSFER_PURPOSE;
  const toPurpose = String(body.to_purpose || '').trim().slice(0, 100) || purpose;
  // Transfers move money between super heads, never into or out of a sub head (Complex: Construction only).
  for (const pp of [purpose, toPurpose]) { const e = newSlipPurposeError(body.slip_method, 'TRANSFER', pp); if (e) throw new FinError(e); }
  // Same account is allowed only when the money changes purpose (fund), e.g. Madarsa Cash: General → Food.
  if (from === to && superHeadOf(body.slip_method, toPurpose) === superHeadOf(body.slip_method, purpose)) throw new FinError('"From" and "To" must be different, unless the IN purpose is different.');
  const term = String(body.amount_term || '').trim().slice(0, 100) || null;

  let idara = null;
  if (installed) {
    idara = await idaraIdFor(db, idaraName);
    if (!idara) throw new FinError(`Unknown idara "${idaraName}".`);
    requirePerm(user, 'create', idara.id);
  }

  const conn = await db.getConnection();
  const lockName = `fin_transfer_${prefix}`;
  let locked = false;
  try {
    const [[l]] = await conn.query('SELECT GET_LOCK(?, 10) ok', [lockName]);
    if (!l || Number(l.ok) !== 1) throw new FinError('Another transfer is being saved. Please try again.', 409);
    locked = true;
    await conn.beginTransaction();
    const [[mx]] = await conn.query(
      `SELECT MAX(CAST(SUBSTRING(receipt_no, 4) AS UNSIGNED)) n FROM finances_slip
       WHERE slip_method = ? AND receipt_no REGEXP '^[A-Z]-T[0-9]+$'`, [idaraName]);
    const number = `${prefix}-T${Number(mx?.n || 0) + 1}`;
    const signature = String(body.signature || user?.name || '').slice(0, 50) || null;

    const legs = [['OUT', from], ['IN', to]];
    const ids = [];
    for (const [mode, method] of legs) {
      const legPurpose = mode === 'OUT' ? purpose : toPurpose;
      const cols = ['slip_method', 'receipt_no', 'book_no', 'Pay_mode', 'slip_date', 'sliper_name', 'sliper_phone', 'sliper_amount',
        'amount_purpose', 'amount_term', 'transac_method', 'signature', 'Feedback'];
      const vals = [idaraName, number, TRANSFER_BOOK, mode, date, name, body.sliper_phone || null, amountText,
        legPurpose, term, method, signature, note];
      if (installed) { cols.push('currency'); vals.push(currency); }
      const [r] = await conn.query(`INSERT INTO finances_slip (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(',')})`, vals);
      ids.push(r.insertId);
    }

    const ledger = [];
    if (installed) {
      const settings = await getSettings(conn);
      for (const id of ids) {
        if (settings.legacy_autopost === '1') ledger.push(await syncLegacySlip(conn, db, user, id, { autopost: true }));
        await audit(conn, user, 'legacy_slip', id, 'create', { after: { receipt_no: number, transfer: { from, to, amount: amountText } } });
      }
    }
    await conn.commit();
    return { number, out_id: ids[0], in_id: ids[1], from, to, amount: amountText, date, purpose, to_purpose: toPurpose, term, ledger };
  } catch (e) {
    await conn.rollback().catch(() => {});
    throw e;
  } finally {
    if (locked) await conn.query('SELECT RELEASE_LOCK(?)', [lockName]).catch(() => {});
    conn.release();
  }
}
