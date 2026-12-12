// Posting engine: turns a voucher into balanced journal lines and posts it atomically.
import {
  FinError, audit, loadRefs, getSettings, can, requirePerm,
  accountAllowedForIdara, fundAllowedForIdara, MONEY_SUBTYPES, LIQUID_SUBTYPES,
} from './core.mjs';
import { toMinor, convertMinor, CURRENCIES, BASE_CURRENCY, legacyAmountString, num, ymd } from './money.mjs';

export const VOUCHER_TYPES = {
  IN: 'Official Receipt', OUT: 'Payment Voucher', TRF: 'Transfer', JV: 'Journal Voucher',
  OB: 'Opening Balance', REV: 'Reversal', CLR: 'Cheque Clearing',
};

const HEADER_FIELDS = [
  'voucher_type', 'idara_id', 'voucher_date', 'book_no', 'party_title', 'party_name', 'party_phone',
  'narration', 'feedback', 'signature', 'currency', 'amount_minor', 'fx_rate', 'fx_rate_date',
  'fund_id', 'donation_type_id', 'head_account_id', 'money_account_id', 'to_money_account_id',
  'to_idara_id', 'to_fund_id', 'project_id', 'cheque_no', 'cheque_bank', 'cheque_date',
  'lines_json', 'override_reason', 'legacy_purpose', 'legacy_term', 'requested_no',
];

const intOrNull = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
const strOrNull = (v) => (v === '' || v === null || v === undefined ? null : String(v).trim());

// API body -> voucher header (amount strings become minor units).
export function normalizeInput(body) {
  const v = {};
  v.voucher_type = String(body.voucher_type || '').toUpperCase();
  if (!['IN', 'OUT', 'TRF', 'JV', 'OB'].includes(v.voucher_type)) throw new FinError('Choose a transaction type (IN, OUT, TRF, JV or OB).');
  v.idara_id = intOrNull(body.idara_id);
  v.voucher_date = strOrNull(body.voucher_date);
  if (!v.voucher_date || !/^\d{4}-\d{2}-\d{2}$/.test(v.voucher_date)) throw new FinError('A valid date is required.');
  for (const f of ['book_no', 'party_title', 'party_name', 'party_phone', 'narration', 'feedback', 'signature',
    'cheque_no', 'cheque_bank', 'override_reason', 'legacy_purpose', 'legacy_term']) v[f] = strOrNull(body[f]);
  for (const f of ['fund_id', 'donation_type_id', 'head_account_id', 'money_account_id', 'to_money_account_id',
    'to_idara_id', 'to_fund_id', 'project_id']) v[f] = intOrNull(body[f]);
  v.cheque_date = strOrNull(body.cheque_date);
  v.requested_no = ['IN', 'OUT'].includes(v.voucher_type) ? strOrNull(body.requested_no) : null;
  v.fx_rate_date = strOrNull(body.fx_rate_date);
  v.currency = String(body.currency || 'PKR').toUpperCase();
  if (!CURRENCIES.includes(v.currency)) throw new FinError(`Unsupported currency ${v.currency}.`);
  v.fx_rate = strOrNull(body.fx_rate);
  if (v.fx_rate !== null && !/^\d+(\.\d{1,8})?$/.test(v.fx_rate)) throw new FinError('Exchange rate must be a positive number (up to 8 decimals).');
  if (['JV', 'OB'].includes(v.voucher_type)) {
    const lines = Array.isArray(body.lines) ? body.lines : [];
    v.lines_json = JSON.stringify(lines.map((l) => ({
      account_id: intOrNull(l.account_id), idara_id: intOrNull(l.idara_id) ?? v.idara_id, fund_id: intOrNull(l.fund_id),
      donation_type_id: intOrNull(l.donation_type_id), project_id: intOrNull(l.project_id),
      currency: String(l.currency || v.currency).toUpperCase(),
      debit_minor: l.debit ? toMinor(l.debit) : 0, credit_minor: l.credit ? toMinor(l.credit) : 0, memo: strOrNull(l.memo),
    })));
    v.amount_minor = 0;
  } else {
    v.lines_json = null;
    v.amount_minor = toMinor(body.amount);
    if (v.amount_minor <= 0) throw new FinError('Amount must be greater than zero.');
  }
  return v;
}

function acc(refs, id, label) {
  const a = refs.accountById.get(Number(id));
  if (!a) throw new FinError(`${label} is required.`);
  if (!a.is_posting || !a.is_active) throw new FinError(`${a.code} ${a.name} is not an active posting account.`);
  return a;
}

function fundOf(refs, id, idaraId, label = 'Fund') {
  const f = refs.fundById.get(Number(id));
  if (!f) throw new FinError(`${label} is required.`);
  if (!f.is_active) throw new FinError(`Fund ${f.name} is inactive.`);
  if (!fundAllowedForIdara(refs, f.id, idaraId)) throw new FinError(`Fund ${f.name} does not belong to this idara.`);
  return f;
}

function baseFor(amount, lineCur, docCur, fxRate) {
  if (lineCur === BASE_CURRENCY) return amount;
  if (lineCur === docCur && fxRate) return convertMinor(amount, fxRate);
  return null;
}

function mkLine(o) {
  const debit = o.debit || 0;
  const credit = o.credit || 0;
  return {
    account_id: Number(o.account.id), idara_id: Number(o.idara_id), fund_id: o.fund_id ? Number(o.fund_id) : null,
    donation_type_id: o.donation_type_id || null, project_id: o.project_id || null, currency: o.currency,
    debit_minor: debit, credit_minor: credit,
    base_debit_minor: debit ? o.base ?? null : 0, base_credit_minor: credit ? o.base ?? null : 0,
    memo: o.memo || null,
  };
}

// Builds journal lines from a voucher. Returns { lines, approvalReasons, notes }.
export function buildLines(refs, v) {
  const approvalReasons = [];
  const idara = refs.idaraById.get(Number(v.idara_id));
  if (!idara) throw new FinError('Select an idara.');
  const dims = { donation_type_id: v.donation_type_id, project_id: v.project_id };
  const lines = [];

  if (v.voucher_type === 'IN' || v.voucher_type === 'OUT') {
    const fund = fundOf(refs, v.fund_id, idara.id);
    const money = acc(refs, v.money_account_id, v.voucher_type === 'IN' ? 'Received into (cash / bank / cheque)' : 'Paid from (cash / bank)');
    const head = acc(refs, v.head_account_id, v.voucher_type === 'IN' ? 'Income head' : 'Expense / payment head');
    if (!accountAllowedForIdara(refs, head.id, idara.id)) throw new FinError(`${head.name} is not available for ${idara.name}.`);
    if (MONEY_SUBTYPES.includes(head.subtype) || head.subtype === 'cheque_out') throw new FinError('The head cannot be a cash/bank account. Use a Transfer instead.');
    const lineCur = money.currency || v.currency;
    let amt = v.amount_minor;
    if (lineCur !== v.currency) {
      if (lineCur !== BASE_CURRENCY) throw new FinError(`${money.name} holds ${lineCur}; a ${v.currency} amount cannot be booked to it.`);
      if (!v.fx_rate) throw new FinError(`${money.name} is a ${lineCur} account. Enter the exchange rate used to convert ${v.currency}.`);
      amt = convertMinor(v.amount_minor, v.fx_rate);
    }
    const base = baseFor(amt, lineCur, v.currency, v.fx_rate);
    const common = { idara_id: idara.id, fund_id: fund.id, currency: lineCur, base, ...dims };

    const legacySuspense = !!v.legacy_slip_id && money.subtype === 'suspense'; // unmapped legacy payment option
    if (v.voucher_type === 'IN') {
      if (!MONEY_SUBTYPES.includes(money.subtype) && !legacySuspense) throw new FinError('Received into must be a cash, bank or cheque account.');
      if (!['income', 'liability', 'net_assets'].includes(head.type)) throw new FinError('An Official Receipt must credit an income, liability or fund account.');
      lines.push(mkLine({ ...common, account: money, debit: amt, memo: money.subtype === 'cheque_in' ? `Cheque ${v.cheque_no || ''}`.trim() : null }));
      lines.push(mkLine({ ...common, account: head, credit: amt }));
    } else {
      if (!['cash', 'bank'].includes(money.subtype) && !legacySuspense) throw new FinError('Paid from must be a cash or bank account.');
      if (head.type === 'income') throw new FinError('A Payment Voucher cannot debit an income head.');
      const payingByCheque = money.subtype === 'bank' && !!v.cheque_no;
      const creditAcc = payingByCheque ? refs.accounts.find((a) => a.subtype === 'cheque_out' && a.is_active) : money;
      if (!creditAcc) throw new FinError('No active "Cheques Issued" account is configured.');
      lines.push(mkLine({ ...common, account: head, debit: amt }));
      lines.push(mkLine({ ...common, account: creditAcc, credit: amt, memo: payingByCheque ? `Cheque ${v.cheque_no} on ${money.name}` : null }));
      // A transfer leg (3900) moves money rather than spending it, so fund head rules do not apply.
      if (fund.restriction === 'restricted' && head.subtype !== 'fund_transfer') {
        const allowed = refs.fundRules.get(Number(fund.id));
        if (!allowed || !allowed.has(Number(head.id))) {
          approvalReasons.push(`Restricted fund "${fund.name}" is not configured for head "${head.name}" (override)`);
          if (!v.override_reason) throw new FinError(`"${head.name}" is not an eligible head for restricted fund "${fund.name}". Enter an override reason to send it for approval, or choose an eligible head.`, 422);
        }
      }
    }
  } else if (v.voucher_type === 'TRF') {
    const toIdara = refs.idaraById.get(Number(v.to_idara_id || v.idara_id));
    if (!toIdara) throw new FinError('Select the destination idara.');
    const src = acc(refs, v.money_account_id, 'From account');
    const dst = acc(refs, v.to_money_account_id, 'To account');
    if (!LIQUID_SUBTYPES.includes(src.subtype) || !MONEY_SUBTYPES.includes(dst.subtype)) throw new FinError('Transfers move money between cash, bank and cheque accounts only.');
    const fromFund = fundOf(refs, v.fund_id, idara.id, 'From fund');
    const toFund = fundOf(refs, v.to_fund_id || v.fund_id, toIdara.id, 'To fund');
    const sameIdara = Number(toIdara.id) === Number(idara.id);
    const sameFund = Number(toFund.id) === Number(fromFund.id);
    if (sameIdara && sameFund && Number(src.id) === Number(dst.id)) throw new FinError('From and To are identical.');
    const srcCur = src.currency || v.currency;
    const dstCur = dst.currency || v.currency;
    const amt = v.amount_minor;
    if (srcCur !== v.currency) throw new FinError(`Enter the amount in ${srcCur}, the currency of ${src.name}.`);

    if (srcCur !== dstCur) {
      if (!sameIdara || !sameFund) throw new FinError('A currency exchange must stay within one idara and fund. Exchange first, then transfer.');
      if (!v.fx_rate) throw new FinError(`Enter the exchange rate (${dstCur} per 1 ${srcCur}).`);
      const fx = refs.accounts.find((a) => a.subtype === 'fx' && a.is_active);
      const dstAmt = convertMinor(amt, v.fx_rate);
      const srcBase = srcCur === BASE_CURRENCY ? amt : dstCur === BASE_CURRENCY ? dstAmt : null;
      const dstBase = dstCur === BASE_CURRENCY ? dstAmt : srcCur === BASE_CURRENCY ? amt : null;
      const c = { idara_id: idara.id, fund_id: fromFund.id, ...dims };
      lines.push(mkLine({ ...c, account: dst, currency: dstCur, debit: dstAmt, base: dstBase }));
      lines.push(mkLine({ ...c, account: fx, currency: dstCur, credit: dstAmt, base: dstBase }));
      lines.push(mkLine({ ...c, account: fx, currency: srcCur, debit: amt, base: srcBase }));
      lines.push(mkLine({ ...c, account: src, currency: srcCur, credit: amt, base: srcBase }));
    } else {
      const base = baseFor(amt, srcCur, v.currency, v.fx_rate);
      if (sameIdara && sameFund) {
        lines.push(mkLine({ idara_id: idara.id, fund_id: fromFund.id, currency: srcCur, base, account: dst, debit: amt }));
        lines.push(mkLine({ idara_id: idara.id, fund_id: fromFund.id, currency: srcCur, base, account: src, credit: amt }));
      } else {
        const bridge = sameIdara
          ? refs.accounts.find((a) => a.subtype === 'fund_transfer' && a.is_active)
          : refs.accounts.find((a) => a.subtype === 'inter_idara' && a.is_active);
        if (!bridge) throw new FinError('Inter-idara / inter-fund transfer account is not configured.');
        lines.push(mkLine({ idara_id: toIdara.id, fund_id: toFund.id, currency: srcCur, base, account: dst, debit: amt }));
        lines.push(mkLine({ idara_id: toIdara.id, fund_id: toFund.id, currency: srcCur, base, account: bridge, credit: amt, memo: sameIdara ? `From fund ${fromFund.code}` : `From ${idara.code}` }));
        lines.push(mkLine({ idara_id: idara.id, fund_id: fromFund.id, currency: srcCur, base, account: bridge, debit: amt, memo: sameIdara ? `To fund ${toFund.code}` : `To ${toIdara.code}` }));
        lines.push(mkLine({ idara_id: idara.id, fund_id: fromFund.id, currency: srcCur, base, account: src, credit: amt }));
        if (!sameFund && fromFund.restriction === 'restricted') {
          approvalReasons.push(`Moves money out of restricted fund "${fromFund.name}"`);
          if (!v.override_reason) throw new FinError(`Moving money out of restricted fund "${fromFund.name}" needs a reason and approval.`, 422);
        }
      }
    }
  } else if (v.voucher_type === 'JV' || v.voucher_type === 'OB') {
    const raw = JSON.parse(v.lines_json || '[]');
    if (!raw.length) throw new FinError('Add at least one line.');
    for (const l of raw) {
      const a = acc(refs, l.account_id, 'Account');
      const lIdara = refs.idaraById.get(Number(l.idara_id || v.idara_id));
      if (!lIdara) throw new FinError('Each line needs an idara.');
      const f = fundOf(refs, l.fund_id, lIdara.id);
      if (!CURRENCIES.includes(l.currency)) throw new FinError(`Unsupported currency ${l.currency}.`);
      if ((l.debit_minor > 0) === (l.credit_minor > 0)) throw new FinError('Each line needs either a debit or a credit amount.');
      if (v.voucher_type === 'OB' && ['income', 'expense'].includes(a.type)) throw new FinError('Opening balances cannot use income or expense heads.');
      const base = baseFor(l.debit_minor || l.credit_minor, l.currency, v.currency, v.fx_rate);
      lines.push(mkLine({ account: a, idara_id: lIdara.id, fund_id: f.id, currency: l.currency, debit: l.debit_minor, credit: l.credit_minor, base, donation_type_id: l.donation_type_id, project_id: l.project_id, memo: l.memo }));
    }
    if (v.voucher_type === 'OB') {
      const plug = refs.accounts.find((a) => a.subtype === 'opening' && a.is_active);
      const groups = new Map();
      for (const l of lines) {
        const k = `${l.idara_id}|${l.fund_id}|${l.currency}`;
        groups.set(k, (groups.get(k) || 0) + l.debit_minor - l.credit_minor);
      }
      for (const [k, diff] of groups) {
        if (!diff) continue;
        const [i, f, cur] = k.split('|');
        const base = baseFor(Math.abs(diff), cur, v.currency, v.fx_rate);
        lines.push(mkLine({ account: plug, idara_id: Number(i), fund_id: Number(f), currency: cur, base, debit: diff < 0 ? -diff : 0, credit: diff > 0 ? diff : 0, memo: 'Opening fund balance' }));
      }
    }
    approvalReasons.push(v.voucher_type === 'OB' ? 'Opening balances always need approval' : 'Journal vouchers always need approval');
  } else {
    throw new FinError(`Unsupported voucher type ${v.voucher_type}.`);
  }

  assertBalanced(lines);
  return { lines, approvalReasons };
}

// Every voucher must balance per idara + fund + currency, and in base currency where known.
export function assertBalanced(lines) {
  if (lines.length < 2) throw new FinError('A journal needs at least two lines.');
  const g = new Map();
  const b = new Map();
  for (const l of lines) {
    if (!Number.isSafeInteger(l.debit_minor) || !Number.isSafeInteger(l.credit_minor) || l.debit_minor < 0 || l.credit_minor < 0) throw new FinError('Invalid line amount.');
    if ((l.debit_minor > 0) === (l.credit_minor > 0)) throw new FinError('Each line must be either a debit or a credit.');
    const k = `${l.idara_id}|${l.fund_id}|${l.currency}`;
    g.set(k, (g.get(k) || 0) + l.debit_minor - l.credit_minor);
    const bk = `${l.idara_id}|${l.fund_id}`;
    const cur = b.get(bk) || { sum: 0, complete: true };
    const bd = l.debit_minor ? l.base_debit_minor : 0;
    const bc = l.credit_minor ? l.base_credit_minor : 0;
    if (bd === null || bc === null) cur.complete = false; else cur.sum += bd - bc;
    b.set(bk, cur);
  }
  for (const [k, diff] of g) if (diff !== 0) throw new FinError(`Unbalanced entry (idara|fund|currency ${k} differs by ${diff / 100}).`, 422);
  for (const [k, v] of b) if (v.complete && v.sum !== 0) throw new FinError(`Unbalanced in base currency for ${k}.`, 422);
}

// ---------- balances used by controls ----------

export async function availableFundBalance(conn, idaraId, fundId, currency) {
  const [[r]] = await conn.query(
    `SELECT COALESCE(SUM(l.debit_minor - l.credit_minor),0) bal FROM fin_journal_line l
     JOIN fin_account a ON a.id = l.account_id
     WHERE l.idara_id = ? AND l.fund_id = ? AND l.currency = ? AND a.subtype IN ('cash','bank','cheque_in','cheque_out')`,
    [idaraId, fundId, currency]);
  return num(r.bal);
}

export async function accountBalance(conn, accountId, currency) {
  const [[r]] = await conn.query(
    'SELECT COALESCE(SUM(debit_minor - credit_minor),0) bal FROM fin_journal_line WHERE account_id = ? AND currency = ?',
    [accountId, currency]);
  return num(r.bal);
}

async function periodIsClosed(conn, date) {
  const [rows] = await conn.query("SELECT id FROM fin_period WHERE status = 'closed' AND ? BETWEEN period_start AND period_end LIMIT 1", [date]);
  return rows.length > 0;
}

// Evaluates approval / warning / blocking controls for a voucher about to be posted.
export async function evaluateControls(conn, refs, v, lines, settings, { skipBalanceChecks = false } = {}) {
  const warnings = [];
  const blocks = [];
  const approvalReasons = [];
  if (await periodIsClosed(conn, v.voucher_date)) blocks.push(`The period containing ${v.voucher_date} is closed.`);
  const obDate = settings.opening_balance_date;
  if (obDate && v.voucher_type !== 'OB' && !v.legacy_slip_id && v.voucher_date <= obDate) {
    blocks.push(`Date must be after the opening-balance date ${obDate}.`);
  }
  const threshold = settings.approval_threshold_minor ? Number(settings.approval_threshold_minor) : null;
  const baseAmt = v.base_amount_minor ?? (v.currency === BASE_CURRENCY ? v.amount_minor : null);
  if (threshold && ['OUT', 'TRF'].includes(v.voucher_type) && baseAmt !== null && baseAmt >= threshold) {
    approvalReasons.push(`Amount is at or above the approval threshold (${threshold / 100} ${BASE_CURRENCY})`);
  }
  if (!skipBalanceChecks && ['OUT', 'TRF'].includes(v.voucher_type)) {
    // money leaving: the credit line(s) on liquid accounts in the source idara/fund
    for (const l of lines) {
      const a = refs.accountById.get(l.account_id);
      if (!l.credit_minor || !LIQUID_SUBTYPES.includes(a.subtype)) continue;
      if (Number(l.idara_id) !== Number(v.idara_id)) continue;
      const fundBal = await availableFundBalance(conn, l.idara_id, l.fund_id, l.currency);
      if (fundBal < l.credit_minor) {
        const fund = refs.fundById.get(l.fund_id);
        const msg = `Available balance in fund "${fund?.name}" is ${fundBal / 100} ${l.currency}; this needs ${l.credit_minor / 100}.`;
        (settings.block_insufficient_fund === '1' ? blocks : warnings).push(msg);
      }
      if (['cash', 'bank'].includes(a.subtype)) {
        const accBal = await accountBalance(conn, a.id, l.currency);
        if (accBal < l.credit_minor) {
          const msg = `${a.name} balance is ${accBal / 100} ${l.currency}; this needs ${l.credit_minor / 100}.`;
          (settings.block_insufficient_account === '1' ? blocks : warnings).push(msg);
        }
      }
    }
  }
  return { warnings, blocks, approvalReasons };
}

// ---------- numbering ----------

function formatDocNo(format, n) {
  return format.replace(/\{n(?::(\d+))?\}/, (_, pad) => String(n).padStart(pad ? Number(pad) : 0, '0'));
}

// Historical IN numbers include ranges for whole paper books ("2401 to 2413", "2760 & 2768 to 2770").
// Returns [[from, to], ...] covered by one receipt_no string, or [] when it is not a numeric form.
export function numberRanges(receiptNo) {
  const s = String(receiptNo ?? '').trim();
  if (!/^\d+(\s*(to|&|-|,)\s*\d+)*$/i.test(s)) return [];
  const out = [];
  for (const part of s.split(/\s*[&,]\s*/)) {
    const m = part.match(/^(\d+)(?:\s*(?:to|-)\s*(\d+))?$/i);
    if (!m) continue;
    const a = Number(m[1]); const b = m[2] ? Number(m[2]) : a;
    out.push([Math.min(a, b), Math.max(a, b)]);
  }
  return out;
}

// Highest number already used for an IN / OUT series, counting legacy ranges.
async function legacyMaxNumber(conn, idara, docType) {
  if (docType === 'IN') {
    const [rows] = await conn.query("SELECT receipt_no FROM finances_slip WHERE slip_method = ? AND Pay_mode = 'IN'", [idara.legacy_name]);
    let max = 0;
    for (const r of rows) for (const [, b] of numberRanges(r.receipt_no)) if (b > max) max = b;
    return max;
  }
  if (docType === 'OUT') {
    const [[r]] = await conn.query(
      "SELECT MAX(CAST(SUBSTRING(REGEXP_SUBSTR(receipt_no, '^[A-Z]-[0-9]+'), 3) AS UNSIGNED)) m FROM finances_slip WHERE slip_method = ? AND Pay_mode = 'OUT'",
      [idara.legacy_name]);
    return num(r.m);
  }
  return 0;
}

// Is this document number already used in the series (ledger or legacy, including legacy ranges)?
export async function isNumberUsed(conn, idara, docType, docNo, seriesId = null) {
  const [[exact]] = await conn.query(
    `SELECT (SELECT COUNT(*) FROM fin_voucher WHERE idara_id = ? AND voucher_type = ? AND doc_no = ? AND status <> 'draft') +
            (SELECT COUNT(*) FROM finances_slip WHERE slip_method = ? AND Pay_mode = ? AND TRIM(receipt_no) = CONVERT(? USING armscii8)) c`,
    [idara.id, docType, docNo, idara.legacy_name, docType, docNo]);
  if (num(exact.c)) return true;
  if (docType === 'IN' && /^\d+$/.test(docNo)) {
    const n = Number(docNo);
    const [rows] = await conn.query(
      "SELECT receipt_no FROM finances_slip WHERE slip_method = ? AND Pay_mode = 'IN' AND receipt_no NOT REGEXP '^[0-9]+$'", [idara.legacy_name]);
    for (const r of rows) for (const [a, b] of numberRanges(r.receipt_no)) if (n >= a && n <= b) return true;
  }
  return false;
}

// Allocates a document number under a row lock on the series (shared with the legacy slip form).
// requestedNo: a pre-printed receipt-book number typed by the clerk; accepted only if unused.
export async function allocateNumber(conn, idara, docType, requestedBook = null, requestedNo = null) {
  const [[series]] = await conn.query('SELECT * FROM fin_doc_series WHERE idara_id = ? AND doc_type = ? FOR UPDATE', [idara.id, docType]);
  if (!series) throw new FinError(`No ${docType} number series configured for ${idara.name}.`, 500);
  const book = docType === 'IN' ? (requestedBook || series.current_book) : docType === 'OUT' ? '1' : null;
  if (requestedNo) {
    const docNo = String(requestedNo).trim();
    if (await isNumberUsed(conn, idara, docType, docNo, series.id)) {
      throw new FinError(`Number ${docNo} is already used for ${idara.name} ${docType} (possibly inside a receipt-book range). Check the receipt book.`, 409);
    }
    const n = docType === 'IN' ? (/^\d+$/.test(docNo) ? Number(docNo) : null) : Number((docNo.match(/^[A-Z]-(\d+)/) || [])[1]) || null;
    await conn.query('UPDATE fin_doc_series SET next_number = GREATEST(next_number, ?), current_book = COALESCE(?, current_book) WHERE id = ?',
      [n ? n + 1 : 0, docType === 'IN' ? requestedBook : null, series.id]);
    return { series_id: series.id, doc_no: docNo, book_no: book, number: n };
  }
  let n = Math.max(num(series.next_number), (await legacyMaxNumber(conn, idara, docType)) + 1);
  let docNo;
  // Skip any number already taken (e.g. typed manually on the legacy form).
  for (let i = 0; ; i++, n++) {
    if (i >= 1000) throw new FinError('Could not allocate a free document number.', 500);
    docNo = formatDocNo(series.format, n);
    if (!(await isNumberUsed(conn, idara, docType, docNo, series.id))) break;
  }
  await conn.query('UPDATE fin_doc_series SET next_number = ?, current_book = COALESCE(?, current_book) WHERE id = ?',
    [n + 1, docType === 'IN' ? book : null, series.id]);
  return { series_id: series.id, doc_no: docNo, book_no: book, number: n };
}

// ---------- persistence ----------

async function insertLines(conn, voucherId, date, lines) {
  let i = 1;
  for (const l of lines) {
    await conn.query(
      `INSERT INTO fin_journal_line (voucher_id, line_no, voucher_date, account_id, idara_id, fund_id, donation_type_id, project_id,
        currency, debit_minor, credit_minor, base_debit_minor, base_credit_minor, memo)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [voucherId, i++, date, l.account_id, l.idara_id, l.fund_id, l.donation_type_id, l.project_id,
        l.currency, l.debit_minor, l.credit_minor, l.base_debit_minor, l.base_credit_minor, l.memo]);
  }
}

export async function getVoucherRow(conn, id, forUpdate = false) {
  const [[v]] = await conn.query(
    `SELECT *, DATE_FORMAT(voucher_date,'%Y-%m-%d') voucher_date, DATE_FORMAT(cheque_date,'%Y-%m-%d') cheque_date,
            DATE_FORMAT(fx_rate_date,'%Y-%m-%d') fx_rate_date
     FROM fin_voucher WHERE id = ? ${forUpdate ? 'FOR UPDATE' : ''}`, [id]);
  if (!v) throw new FinError('Voucher not found.', 404);
  for (const k of ['amount_minor', 'base_amount_minor']) if (v[k] !== null) v[k] = num(v[k]);
  if (v.fx_rate !== null) v.fx_rate = String(Number(v.fx_rate));
  return v;
}

function computeBase(v) {
  if (v.currency === BASE_CURRENCY) return v.amount_minor;
  return v.fx_rate ? convertMinor(v.amount_minor, v.fx_rate) : null;
}

// Creates or updates a draft. Idempotent on idempotency_key.
export async function saveDraft(db, user, body, { id = null, idempotencyKey = null } = {}) {
  const refs = await loadRefs(db);
  const v = normalizeInput(body);
  requirePerm(user, 'create', v.idara_id);
  if (v.to_idara_id) requirePerm(user, 'create', v.to_idara_id);
  if (['JV', 'OB'].includes(v.voucher_type)) requirePerm(user, 'approve', v.idara_id);
  buildLines(refs, v); // validate early: a draft must be postable
  v.base_amount_minor = computeBase(v);
  if (v.voucher_type === 'OUT' && !v.signature) v.signature = user.name;
  if (v.voucher_type === 'IN' && !v.signature) v.signature = user.name;

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    let voucherId = id;
    if (!id) {
      if (idempotencyKey) {
        const [[existing]] = await conn.query('SELECT id FROM fin_voucher WHERE idempotency_key = ?', [idempotencyKey]);
        if (existing) { await conn.rollback(); return { id: existing.id, duplicate: true }; }
      }
      const cols = [...HEADER_FIELDS, 'base_amount_minor', 'status', 'idempotency_key', 'created_by'];
      const vals = [...HEADER_FIELDS.map((f) => v[f] ?? null), v.base_amount_minor, 'draft', idempotencyKey, user.email];
      try {
        const [r] = await conn.query(`INSERT INTO fin_voucher (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`, vals);
        voucherId = r.insertId;
      } catch (e) {
        if (e.code === 'ER_DUP_ENTRY' && idempotencyKey) {
          await conn.rollback();
          const [[existing]] = await db.query('SELECT id FROM fin_voucher WHERE idempotency_key = ?', [idempotencyKey]);
          return { id: existing.id, duplicate: true };
        }
        throw e;
      }
      await audit(conn, user, 'voucher', voucherId, 'create_draft', { after: v });
    } else {
      const before = await getVoucherRow(conn, id, true);
      if (!['draft', 'pending_approval'].includes(before.status)) throw new FinError('Only drafts can be edited. Posted documents are frozen — reverse and replace instead.', 409);
      requirePerm(user, 'create', before.idara_id);
      const sets = [...HEADER_FIELDS, 'base_amount_minor'].map((f) => `${f} = ?`).join(', ');
      await conn.query(
        `UPDATE fin_voucher SET ${sets}, status = 'draft', approved_by = NULL, approved_at = NULL, approval_required = 0,
          approval_reasons = NULL, updated_by = ?, updated_at = NOW() WHERE id = ?`,
        [...HEADER_FIELDS.map((f) => v[f] ?? null), v.base_amount_minor, user.email, id]);
      await audit(conn, user, 'voucher', id, 'edit_draft', { before, after: v });
    }
    await conn.commit();
    return { id: voucherId };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

// Builds lines + controls without saving (for the entry form preview).
export async function previewVoucher(db, body) {
  const refs = await loadRefs(db);
  const settings = await getSettings(db);
  const v = normalizeInput(body);
  v.base_amount_minor = computeBase(v);
  const { lines, approvalReasons } = buildLines(refs, v);
  const controls = await evaluateControls(db, refs, v, lines, settings);
  return {
    lines: lines.map((l) => ({ ...l, account: refs.accountById.get(l.account_id), fund: refs.fundById.get(l.fund_id), idara: refs.idaraById.get(l.idara_id) })),
    approvalReasons: [...approvalReasons, ...controls.approvalReasons], warnings: controls.warnings, blocks: controls.blocks,
  };
}

// Posts (or sends for approval) a draft. Atomic: number, lines, cheque, legacy mirror, audit.
export async function postVoucher(db, user, id, { approve = false, mirrorLegacy = true, skipBalanceChecks = false, refs: givenRefs = null, settings: givenSettings = null, conn: outerConn = null } = {}) {
  const refs = givenRefs || await loadRefs(db);
  const settings = givenSettings || await getSettings(db);
  const conn = outerConn || await db.getConnection();
  try {
    if (!outerConn) await conn.beginTransaction();
    const v = await getVoucherRow(conn, id, true);
    if (v.status === 'posted') { if (!outerConn) await conn.commit(); return { id, status: 'posted', doc_no: v.doc_no, already: true }; }
    if (!['draft', 'pending_approval'].includes(v.status)) throw new FinError(`A ${v.status} voucher cannot be posted.`, 409);
    requirePerm(user, approve ? 'approve' : 'post', v.idara_id);
    if (v.to_idara_id && Number(v.to_idara_id) !== Number(v.idara_id)) requirePerm(user, approve ? 'approve' : 'post', v.to_idara_id);

    const { lines, approvalReasons: structural } = buildLines(refs, v);
    const controls = await evaluateControls(conn, refs, v, lines, settings, { skipBalanceChecks });
    if (controls.blocks.length) throw new FinError(controls.blocks.join(' '), 422, { blocks: controls.blocks });
    const approvalReasons = [...structural, ...controls.approvalReasons];
    const alreadyApproved = !!v.approved_by;

    if (approve) {
      if (settings.segregate_approval === '1' && [v.created_by, v.submitted_by].includes(user.email) && !(user.roles.includes('admin') && settings.segregate_approval_admin_exempt === '1')) {
        throw new FinError('Approval must be given by a different user than the one who prepared the voucher.', 403);
      }
      await conn.query('UPDATE fin_voucher SET approved_by = ?, approved_at = NOW() WHERE id = ?', [user.email, id]);
      await audit(conn, user, 'voucher', id, 'approve', { reason: approvalReasons.join('; ') || null });
    } else if (approvalReasons.length && !alreadyApproved) {
      await conn.query(
        `UPDATE fin_voucher SET status = 'pending_approval', approval_required = 1, approval_reasons = ?, submitted_by = ?, submitted_at = NOW() WHERE id = ?`,
        [approvalReasons.join('; ').slice(0, 500), user.email, id]);
      await audit(conn, user, 'voucher', id, 'submit_for_approval', { reason: approvalReasons.join('; ') });
      if (!outerConn) await conn.commit();
      return { id, status: 'pending_approval', approvalReasons, warnings: controls.warnings };
    }

    const idara = refs.idaraById.get(Number(v.idara_id));
    let numbering = { series_id: v.series_id, doc_no: v.doc_no, book_no: v.book_no };
    if (!v.doc_no) numbering = await allocateNumber(conn, idara, v.voucher_type, v.book_no, v.requested_no);

    await insertLines(conn, id, v.voucher_date, lines);

    const money = refs.accountById.get(Number(v.money_account_id));
    if (v.voucher_type === 'IN' && money?.subtype === 'cheque_in') {
      await conn.query(
        `INSERT INTO fin_cheque (voucher_id, direction, cheque_no, cheque_bank, cheque_date, idara_id, fund_id, currency, amount_minor, bank_account_id)
         VALUES (?, 'in', ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, v.cheque_no, v.cheque_bank, v.cheque_date, v.idara_id, v.fund_id, lines[0].currency, lines[0].debit_minor, v.to_money_account_id]);
    } else if (v.voucher_type === 'OUT' && money?.subtype === 'bank' && v.cheque_no) {
      await conn.query(
        `INSERT INTO fin_cheque (voucher_id, direction, cheque_no, cheque_bank, cheque_date, idara_id, fund_id, currency, amount_minor, bank_account_id)
         VALUES (?, 'out', ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, v.cheque_no, money.name, v.cheque_date, v.idara_id, v.fund_id, lines[1].currency, lines[1].credit_minor, money.id]);
    }

    let legacySlipId = v.legacy_slip_id;
    if (mirrorLegacy && !legacySlipId && ['IN', 'OUT'].includes(v.voucher_type)) {
      legacySlipId = await mirrorToLegacy(conn, refs, { ...v, ...numbering });
    }

    await conn.query(
      `UPDATE fin_voucher SET status = 'posted', series_id = ?, doc_no = ?, book_no = ?, legacy_slip_id = ?,
        posted_by = ?, posted_at = NOW(), approval_required = ?, approval_reasons = ? WHERE id = ?`,
      [numbering.series_id, numbering.doc_no, numbering.book_no, legacySlipId, user.email,
        approvalReasons.length ? 1 : 0, approvalReasons.join('; ').slice(0, 500) || null, id]);
    await audit(conn, user, 'voucher', id, 'post', { after: { doc_no: numbering.doc_no, lines: lines.length }, reason: controls.warnings.join(' ') || null });
    if (!outerConn) await conn.commit();
    return { id, status: 'posted', doc_no: numbering.doc_no, warnings: controls.warnings };
  } catch (e) {
    if (!outerConn) await conn.rollback();
    throw e;
  } finally {
    if (!outerConn) conn.release();
  }
}

// Writes the legacy finances_slip row so existing lists, print, PDF/JPG and summary keep working.
export async function mirrorToLegacy(conn, refs, v) {
  const idara = refs.idaraById.get(Number(v.idara_id));
  const fund = refs.fundById.get(Number(v.fund_id));
  const head = refs.accountById.get(Number(v.head_account_id));
  const money = refs.accountById.get(Number(v.money_account_id));
  const dt = refs.donationTypeById.get(Number(v.donation_type_id));
  const purpose = v.legacy_purpose || (v.voucher_type === 'IN' ? (fund?.legacy_label || fund?.name) : (head?.legacy_label || head?.name));
  const method = v.voucher_type === 'OUT' && v.cheque_no ? 'Cheque' : (money?.legacy_label || money?.name);
  const [r] = await conn.query(
    `INSERT INTO finances_slip (slip_method, receipt_no, book_no, Pay_mode, slip_date, sliper_name, sliper_phone, sliper_amount,
      amount_purpose, amount_term, transac_method, signature, Feedback, currency)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [idara.legacy_name, v.doc_no, v.book_no, v.voucher_type, v.voucher_date, v.party_name, v.party_phone,
      legacyAmountString(v.amount_minor), purpose, v.legacy_term || dt?.legacy_label || null, method,
      v.signature, v.feedback, v.currency]);
  return r.insertId;
}

// Reverses a posted voucher with a linked REV document. Optionally creates a replacement draft.
export async function reverseVoucher(db, user, id, { date, reason, replace = false, conn: outerConn = null, chequeStatus = 'cancelled' } = {}) {
  if (!reason || !String(reason).trim()) throw new FinError('A reversal reason is required.');
  const refs = await loadRefs(db);
  const settings = await getSettings(db);
  const conn = outerConn || await db.getConnection();
  try {
    if (!outerConn) await conn.beginTransaction();
    const v = await getVoucherRow(conn, id, true);
    requirePerm(user, 'reverse', v.idara_id);
    if (v.status !== 'posted') throw new FinError('Only posted vouchers can be reversed.', 409);
    if (v.is_reversed) throw new FinError('This voucher has already been reversed.', 409);
    if (v.voucher_type === 'REV') throw new FinError('A reversal cannot itself be reversed; post a new voucher instead.', 409);
    const revDate = date || ymd(new Date());
    if (revDate < v.voucher_date) throw new FinError('The reversal date cannot be before the original date.');
    if (await periodIsClosed(conn, revDate)) throw new FinError(`The period containing ${revDate} is closed.`, 422);
    const [[cheque]] = await conn.query("SELECT * FROM fin_cheque WHERE voucher_id = ? OR clearing_voucher_id = ? LIMIT 1", [id, id]);
    if (cheque && cheque.status === 'cleared' && Number(cheque.voucher_id) === Number(id)) {
      throw new FinError('This cheque has already cleared. Reverse the clearing entry first.', 409);
    }

    const [orig] = await conn.query('SELECT * FROM fin_journal_line WHERE voucher_id = ? ORDER BY line_no', [id]);
    const lines = orig.map((l) => ({
      account_id: l.account_id, idara_id: l.idara_id, fund_id: l.fund_id, donation_type_id: l.donation_type_id, project_id: l.project_id,
      currency: l.currency, debit_minor: num(l.credit_minor), credit_minor: num(l.debit_minor),
      base_debit_minor: l.base_credit_minor === null ? null : num(l.base_credit_minor),
      base_credit_minor: l.base_debit_minor === null ? null : num(l.base_debit_minor),
      memo: `Reversal of ${v.doc_no}`,
    }));
    assertBalanced(lines);
    const idara = refs.idaraById.get(Number(v.idara_id));
    const numbering = await allocateNumber(conn, idara, 'REV');
    const [r] = await conn.query(
      `INSERT INTO fin_voucher (voucher_type, status, reverses_id, idara_id, series_id, doc_no, voucher_date, party_name, narration,
        currency, amount_minor, fx_rate, base_amount_minor, fund_id, head_account_id, money_account_id, to_money_account_id, to_idara_id, to_fund_id,
        created_by, posted_by, posted_at)
       VALUES ('REV','posted',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW())`,
      [id, v.idara_id, numbering.series_id, numbering.doc_no, revDate, v.party_name, `Reversal of ${v.doc_no}: ${reason}`.slice(0, 500),
        v.currency, v.amount_minor, v.fx_rate, v.base_amount_minor, v.fund_id, v.head_account_id, v.money_account_id, v.to_money_account_id, v.to_idara_id, v.to_fund_id,
        user.email, user.email]);
    const revId = r.insertId;
    await insertLines(conn, revId, revDate, lines);
    await conn.query(
      'UPDATE fin_voucher SET is_reversed = 1, reversed_by_id = ?, reversed_by_user = ?, reversed_at = NOW(), reversal_reason = ? WHERE id = ?',
      [revId, user.email, String(reason).slice(0, 500), id]);

    if (cheque) {
      if (Number(cheque.voucher_id) === Number(id)) {
        await conn.query('UPDATE fin_cheque SET status = ?, notes = ? WHERE id = ?', [chequeStatus, String(reason).slice(0, 255), cheque.id]);
      } else if (Number(cheque.clearing_voucher_id) === Number(id)) {
        await conn.query("UPDATE fin_cheque SET status = 'pending', clearing_voucher_id = NULL, cleared_date = NULL WHERE id = ?", [cheque.id]);
      }
    }
    await audit(conn, user, 'voucher', id, 'reverse', { reason, after: { reversal_id: revId, reversal_no: numbering.doc_no } });

    let replacementId = null;
    if (replace && ['IN', 'OUT', 'TRF', 'JV', 'OB'].includes(v.voucher_type)) {
      const cols = HEADER_FIELDS.filter((f) => f !== 'book_no' && f !== 'requested_no');
      const [rr] = await conn.query(
        `INSERT INTO fin_voucher (${cols.join(',')}, base_amount_minor, status, replaces_id, created_by)
         SELECT ${cols.join(',')}, base_amount_minor, 'draft', id, ? FROM fin_voucher WHERE id = ?`, [user.email, id]);
      replacementId = rr.insertId;
      await audit(conn, user, 'voucher', replacementId, 'create_replacement', { reason: `Replaces ${v.doc_no}` });
    }
    if (!outerConn) await conn.commit();
    return { id, reversal_id: revId, reversal_no: numbering.doc_no, replacement_id: replacementId };
  } catch (e) {
    if (!outerConn) await conn.rollback();
    throw e;
  } finally {
    if (!outerConn) conn.release();
  }
}

// Cheque received cleared into a bank / issued cheque presented: explicit clearing journal.
export async function clearCheque(db, user, chequeId, { date, bank_account_id }) {
  const refs = await loadRefs(db);
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[c]] = await conn.query('SELECT * FROM fin_cheque WHERE id = ? FOR UPDATE', [chequeId]);
    if (!c) throw new FinError('Cheque not found.', 404);
    requirePerm(user, 'cheque', c.idara_id);
    if (c.status !== 'pending') throw new FinError(`Cheque is already ${c.status}.`, 409);
    const clrDate = date || ymd(new Date());
    if (await periodIsClosed(conn, clrDate)) throw new FinError(`The period containing ${clrDate} is closed.`, 422);
    const bank = acc(refs, bank_account_id || c.bank_account_id, 'Bank account');
    if (bank.subtype !== 'bank') throw new FinError('Choose the bank account the cheque cleared through.');
    if (bank.currency && bank.currency !== c.currency) throw new FinError(`${bank.name} is a ${bank.currency} account; the cheque is ${c.currency}.`);
    const holding = refs.accounts.find((a) => a.subtype === (c.direction === 'in' ? 'cheque_in' : 'cheque_out') && a.is_active);
    const amt = num(c.amount_minor);
    const base = c.currency === BASE_CURRENCY ? amt : null;
    const common = { idara_id: c.idara_id, fund_id: c.fund_id, currency: c.currency, base };
    const lines = c.direction === 'in'
      ? [mkLine({ ...common, account: bank, debit: amt, memo: `Cheque ${c.cheque_no || ''} cleared` }), mkLine({ ...common, account: holding, credit: amt })]
      : [mkLine({ ...common, account: holding, debit: amt }), mkLine({ ...common, account: bank, credit: amt, memo: `Cheque ${c.cheque_no || ''} presented` })];
    assertBalanced(lines);
    const idara = refs.idaraById.get(Number(c.idara_id));
    const numbering = await allocateNumber(conn, idara, 'CLR');
    const [r] = await conn.query(
      `INSERT INTO fin_voucher (voucher_type, status, idara_id, series_id, doc_no, voucher_date, narration, currency, amount_minor, base_amount_minor,
        fund_id, money_account_id, to_money_account_id, cheque_no, created_by, posted_by, posted_at)
       VALUES ('CLR','posted',?,?,?,?,?,?,?,?,?,?,?,?,?,?,NOW())`,
      [c.idara_id, numbering.series_id, numbering.doc_no, clrDate, `Cheque ${c.cheque_no || ''} ${c.direction === 'in' ? 'cleared' : 'presented'}`.trim(),
        c.currency, amt, base, c.fund_id, holding.id, bank.id, c.cheque_no, user.email, user.email]);
    await insertLines(conn, r.insertId, clrDate, lines);
    await conn.query("UPDATE fin_cheque SET status = 'cleared', clearing_voucher_id = ?, cleared_date = ?, bank_account_id = ? WHERE id = ?",
      [r.insertId, clrDate, bank.id, c.id]);
    await audit(conn, user, 'cheque', c.id, 'clear', { after: { clearing_voucher: numbering.doc_no, bank: bank.code } });
    await conn.commit();
    return { id: r.insertId, doc_no: numbering.doc_no };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

// A received cheque bounced / an issued cheque was cancelled: reverse the original document.
export async function bounceCheque(db, user, chequeId, { date, reason }) {
  const [[c]] = await db.query('SELECT * FROM fin_cheque WHERE id = ?', [chequeId]);
  if (!c) throw new FinError('Cheque not found.', 404);
  requirePerm(user, 'cheque', c.idara_id);
  if (c.status !== 'pending') throw new FinError(`Cheque is already ${c.status}.`, 409);
  return reverseVoucher(db, { ...user, perms: can(user, 'reverse', c.idara_id) ? user.perms : [...user.perms, { action: 'reverse', idara_id: c.idara_id }] },
    c.voucher_id, { date, reason: `${c.direction === 'in' ? 'Cheque bounced' : 'Cheque cancelled'}: ${reason || ''}`.trim(), chequeStatus: c.direction === 'in' ? 'bounced' : 'cancelled' });
}

export async function cancelDraft(db, user, id, reason) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const v = await getVoucherRow(conn, id, true);
    requirePerm(user, 'create', v.idara_id);
    if (!['draft', 'pending_approval'].includes(v.status)) throw new FinError('Only drafts can be discarded. Reverse posted vouchers instead.', 409);
    await conn.query("UPDATE fin_voucher SET status = 'cancelled', updated_by = ?, updated_at = NOW() WHERE id = ?", [user.email, id]);
    await audit(conn, user, 'voucher', id, 'cancel_draft', { reason });
    await conn.commit();
    return { id, status: 'cancelled' };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}
