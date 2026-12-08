// Reports. Every figure comes from fin_journal_line (posted vouchers only — lines exist only once posted),
// with one shared filter builder so screens, totals, exports and print views agree.
import { FinError } from './core.mjs';
import { num, BASE_CURRENCY } from './money.mjs';

const LIQUID = "('cash','bank','cheque_in','cheque_out')";

// filters: { from, to, idara_id, fund_id, account_id, currency, donation_type_id, project_id }, allowed: null | [idaraIds]
export function lineWhere(filters = {}, allowed = null, { dates = 'range', alias = 'l' } = {}) {
  const w = []; const p = [];
  const f = filters;
  if (allowed) { if (!allowed.length) w.push('1=0'); else { w.push(`${alias}.idara_id IN (${allowed.map(() => '?').join(',')})`); p.push(...allowed); } }
  for (const k of ['idara_id', 'fund_id', 'account_id', 'donation_type_id', 'project_id']) {
    if (f[k]) { w.push(`${alias}.${k} = ?`); p.push(Number(f[k])); }
  }
  if (f.currency) { w.push(`${alias}.currency = ?`); p.push(f.currency); }
  if (dates === 'range') {
    if (f.from) { w.push(`${alias}.voucher_date >= ?`); p.push(f.from); }
    if (f.to) { w.push(`${alias}.voucher_date <= ?`); p.push(f.to); }
  } else if (dates === 'before') {
    if (!f.from) w.push('1=0'); else { w.push(`${alias}.voucher_date < ?`); p.push(f.from); }
  } else if (dates === 'asof') {
    if (f.to) { w.push(`${alias}.voucher_date <= ?`); p.push(f.to); }
  }
  return { sql: w.length ? `AND ${w.join(' AND ')}` : '', params: p };
}

const n = (r, k) => num(r[k]);

// Account balances (cash/bank/cheques) by currency, with each idara's allocation of shared accounts.
export async function balances(db, filters, allowed) {
  const w = lineWhere(filters, allowed, { dates: 'asof' });
  const [byAcc] = await db.query(
    `SELECT a.id account_id, a.code, a.name, a.subtype, l.currency, l.idara_id, SUM(l.debit_minor - l.credit_minor) bal
     FROM fin_journal_line l JOIN fin_account a ON a.id = l.account_id
     WHERE a.subtype IN ${LIQUID} ${w.sql} GROUP BY a.id, l.currency, l.idara_id ORDER BY a.code`, w.params);
  const [funds] = await db.query(
    `SELECT l.idara_id, l.fund_id, f.code fund_code, f.name fund_name, f.restriction, l.currency,
            SUM(CASE WHEN a.subtype IN ${LIQUID} THEN l.debit_minor - l.credit_minor ELSE 0 END) available,
            SUM(CASE WHEN a.type IN ('asset') THEN l.debit_minor - l.credit_minor WHEN a.type = 'liability' THEN l.debit_minor - l.credit_minor ELSE 0 END) net_assets
     FROM fin_journal_line l JOIN fin_account a ON a.id = l.account_id JOIN fin_fund f ON f.id = l.fund_id
     WHERE 1=1 ${w.sql} GROUP BY l.idara_id, l.fund_id, l.currency ORDER BY l.idara_id, f.code`, w.params);
  const [cheques] = await db.query(
    `SELECT c.*, DATE_FORMAT(c.cheque_date,'%Y-%m-%d') cheque_date, v.doc_no, DATE_FORMAT(v.voucher_date,'%Y-%m-%d') voucher_date, v.party_name
     FROM fin_cheque c JOIN fin_voucher v ON v.id = c.voucher_id
     WHERE c.status = 'pending' ${allowed ? (allowed.length ? `AND c.idara_id IN (${allowed.join(',')})` : 'AND 1=0') : ''}
       ${filters.idara_id ? `AND c.idara_id = ${Number(filters.idara_id)}` : ''} ORDER BY v.voucher_date`);
  const accounts = new Map();
  for (const r of byAcc) {
    const k = `${r.account_id}|${r.currency}`;
    const a = accounts.get(k) || { account_id: r.account_id, code: r.code, name: r.name, subtype: r.subtype, currency: r.currency, balance_minor: 0, by_idara: {} };
    a.balance_minor += n(r, 'bal'); a.by_idara[r.idara_id] = (a.by_idara[r.idara_id] || 0) + n(r, 'bal');
    accounts.set(k, a);
  }
  return {
    accounts: [...accounts.values()],
    funds: funds.map((r) => ({ ...r, available_minor: n(r, 'available'), net_assets_minor: n(r, 'net_assets') })),
    pending_cheques: cheques.map((c) => ({ ...c, amount_minor: num(c.amount_minor) })),
  };
}

export async function trialBalance(db, filters, allowed) {
  const wOpen = lineWhere(filters, allowed, { dates: 'before' });
  const wPer = lineWhere(filters, allowed, { dates: 'range' });
  const [rows] = await db.query(
    `SELECT a.id account_id, a.code, a.name, a.type, x.currency,
            SUM(x.o) opening, SUM(x.dr) dr, SUM(x.cr) cr
     FROM (
       SELECT l.account_id, l.currency, SUM(l.debit_minor - l.credit_minor) o, 0 dr, 0 cr FROM fin_journal_line l WHERE 1=1 ${wOpen.sql} GROUP BY l.account_id, l.currency
       UNION ALL
       SELECT l.account_id, l.currency, 0, SUM(l.debit_minor), SUM(l.credit_minor) FROM fin_journal_line l WHERE 1=1 ${wPer.sql} GROUP BY l.account_id, l.currency
     ) x JOIN fin_account a ON a.id = x.account_id
     GROUP BY a.id, x.currency ORDER BY x.currency, a.code`, [...wOpen.params, ...wPer.params]);
  const out = rows.map((r) => {
    const opening = n(r, 'opening'); const dr = n(r, 'dr'); const cr = n(r, 'cr');
    return { account_id: r.account_id, code: r.code, name: r.name, type: r.type, currency: r.currency, opening_minor: opening, debit_minor: dr, credit_minor: cr, closing_minor: opening + dr - cr };
  }).filter((r) => r.opening_minor || r.debit_minor || r.credit_minor);
  const totals = {};
  for (const r of out) {
    const t = totals[r.currency] = totals[r.currency] || { debit_minor: 0, credit_minor: 0, closing_dr_minor: 0, closing_cr_minor: 0 };
    t.debit_minor += r.debit_minor; t.credit_minor += r.credit_minor;
    if (r.closing_minor > 0) t.closing_dr_minor += r.closing_minor; else t.closing_cr_minor -= r.closing_minor;
  }
  return { rows: out, totals };
}

// General ledger (also used for Cash Book / Bank Book via subtype).
export async function generalLedger(db, filters, allowed, { subtypes = null } = {}) {
  const sub = subtypes ? `AND a.subtype IN (${subtypes.map((s) => `'${s}'`).join(',')})` : '';
  const wOpen = lineWhere(filters, allowed, { dates: 'before' });
  const wPer = lineWhere(filters, allowed, { dates: 'range' });
  const [open] = await db.query(
    `SELECT l.account_id, l.currency, SUM(l.debit_minor - l.credit_minor) bal FROM fin_journal_line l JOIN fin_account a ON a.id = l.account_id
     WHERE 1=1 ${sub} ${wOpen.sql} GROUP BY l.account_id, l.currency`, wOpen.params);
  const [lines] = await db.query(
    `SELECT l.id line_id, l.account_id, a.code, a.name account_name, l.currency, DATE_FORMAT(l.voucher_date,'%Y-%m-%d') date,
            l.debit_minor, l.credit_minor, l.memo, l.idara_id, i.code idara_code, f.code fund_code,
            v.id voucher_id, v.voucher_type, v.doc_no, v.party_name, v.narration, v.legacy_purpose, v.is_reversed, v.reverses_id,
            (SELECT 1 FROM fin_recon_match m WHERE m.line_id = l.id) cleared
     FROM fin_journal_line l JOIN fin_account a ON a.id = l.account_id JOIN fin_voucher v ON v.id = l.voucher_id
     JOIN fin_idara i ON i.id = l.idara_id LEFT JOIN fin_fund f ON f.id = l.fund_id
     WHERE 1=1 ${sub} ${wPer.sql} ORDER BY a.code, l.currency, l.voucher_date, v.id, l.line_no`, wPer.params);
  const groups = new Map();
  const [accs] = await db.query('SELECT id, code, name FROM fin_account');
  const accById = new Map(accs.map((a) => [a.id, a]));
  for (const o of open) {
    const a = accById.get(o.account_id);
    groups.set(`${o.account_id}|${o.currency}`, { account_id: o.account_id, code: a.code, name: a.name, currency: o.currency, opening_minor: num(o.bal), lines: [] });
  }
  for (const l of lines) {
    const k = `${l.account_id}|${l.currency}`;
    if (!groups.has(k)) groups.set(k, { account_id: l.account_id, code: l.code, name: l.account_name, currency: l.currency, opening_minor: 0, lines: [] });
    groups.get(k).lines.push({ ...l, debit_minor: num(l.debit_minor), credit_minor: num(l.credit_minor) });
  }
  const accounts = [...groups.values()].sort((a, b) => (a.code + a.currency).localeCompare(b.code + b.currency)).map((g) => {
    let run = g.opening_minor; let dr = 0; let cr = 0;
    for (const l of g.lines) { run += l.debit_minor - l.credit_minor; l.balance_minor = run; dr += l.debit_minor; cr += l.credit_minor; }
    return { ...g, debit_minor: dr, credit_minor: cr, closing_minor: run };
  }).filter((g) => g.opening_minor || g.lines.length);
  return { accounts };
}

export async function incomeExpense(db, filters, allowed) {
  const w = lineWhere(filters, allowed, { dates: 'range' });
  const [rows] = await db.query(
    `SELECT a.id account_id, a.code, a.name, a.type, l.currency, l.idara_id, SUM(l.credit_minor - l.debit_minor) net
     FROM fin_journal_line l JOIN fin_account a ON a.id = l.account_id
     WHERE a.type IN ('income','expense') ${w.sql} GROUP BY a.id, l.currency, l.idara_id ORDER BY l.currency, a.code`, w.params);
  const map = new Map();
  for (const r of rows) {
    const k = `${r.account_id}|${r.currency}`;
    const x = map.get(k) || { account_id: r.account_id, code: r.code, name: r.name, type: r.type, currency: r.currency, by_idara: {}, total_minor: 0 };
    const amt = r.type === 'income' ? n(r, 'net') : -n(r, 'net');
    x.by_idara[r.idara_id] = (x.by_idara[r.idara_id] || 0) + amt; x.total_minor += amt;
    map.set(k, x);
  }
  const lines = [...map.values()];
  const summary = {};
  for (const l of lines) {
    const s = summary[l.currency] = summary[l.currency] || { income_minor: 0, expense_minor: 0, by_idara: {} };
    if (l.type === 'income') s.income_minor += l.total_minor; else s.expense_minor += l.total_minor;
    for (const [i, v] of Object.entries(l.by_idara)) s.by_idara[i] = (s.by_idara[i] || 0) + (l.type === 'income' ? v : -v);
  }
  for (const s of Object.values(summary)) s.surplus_minor = s.income_minor - s.expense_minor;
  return { income: lines.filter((l) => l.type === 'income'), expense: lines.filter((l) => l.type === 'expense'), summary };
}

export async function financialPosition(db, filters, allowed) {
  const w = lineWhere(filters, allowed, { dates: 'asof' });
  const [rows] = await db.query(
    `SELECT a.id account_id, a.code, a.name, a.type, l.currency, SUM(l.debit_minor - l.credit_minor) bal
     FROM fin_journal_line l JOIN fin_account a ON a.id = l.account_id
     WHERE 1=1 ${w.sql} GROUP BY a.id, l.currency ORDER BY l.currency, a.code`, w.params);
  const [funds] = await db.query(
    `SELECT f.id fund_id, f.code, f.name, f.restriction, l.idara_id, l.currency,
            SUM(CASE WHEN a.type IN ('asset','liability') THEN l.debit_minor - l.credit_minor ELSE 0 END) net_assets
     FROM fin_journal_line l JOIN fin_account a ON a.id = l.account_id JOIN fin_fund f ON f.id = l.fund_id
     WHERE 1=1 ${w.sql} GROUP BY f.id, l.idara_id, l.currency ORDER BY l.currency, f.code`, w.params);
  const by = {};
  for (const r of rows) {
    const c = by[r.currency] = by[r.currency] || { assets: [], liabilities: [], net_assets: [], surplus_minor: 0 };
    const bal = n(r, 'bal');
    if (r.type === 'asset') c.assets.push({ ...r, balance_minor: bal });
    else if (r.type === 'liability') c.liabilities.push({ ...r, balance_minor: -bal });
    else if (r.type === 'net_assets') c.net_assets.push({ ...r, balance_minor: -bal });
    else c.surplus_minor += -bal; // cumulative income - expense
  }
  for (const c of Object.values(by)) {
    c.total_assets_minor = c.assets.reduce((s, x) => s + x.balance_minor, 0);
    c.total_liabilities_minor = c.liabilities.reduce((s, x) => s + x.balance_minor, 0);
    c.total_net_assets_minor = c.net_assets.reduce((s, x) => s + x.balance_minor, 0) + c.surplus_minor;
    c.balanced = c.total_assets_minor === c.total_liabilities_minor + c.total_net_assets_minor;
  }
  return { by_currency: by, funds: funds.map((f) => ({ ...f, net_assets_minor: n(f, 'net_assets') })) };
}

export async function fundMovement(db, filters, allowed) {
  const wOpen = lineWhere(filters, allowed, { dates: 'before' });
  const wPer = lineWhere(filters, allowed, { dates: 'range' });
  const sel = (dateSql) => `
    SELECT l.idara_id, l.fund_id, l.currency,
      SUM(CASE WHEN a.subtype IN ${LIQUID} THEN l.debit_minor - l.credit_minor ELSE 0 END) liquid,
      SUM(CASE WHEN a.type IN ('asset','liability') THEN l.debit_minor - l.credit_minor ELSE 0 END) net_assets,
      SUM(CASE WHEN a.type = 'income' THEN l.credit_minor - l.debit_minor ELSE 0 END) receipts,
      SUM(CASE WHEN a.type = 'expense' THEN l.debit_minor - l.credit_minor ELSE 0 END) expense,
      SUM(CASE WHEN a.subtype IN ('fixed_asset','cwip') THEN l.debit_minor - l.credit_minor ELSE 0 END) capital,
      SUM(CASE WHEN a.subtype IN ('fund_transfer','inter_idara') THEN l.credit_minor - l.debit_minor ELSE 0 END) transfers
    FROM fin_journal_line l JOIN fin_account a ON a.id = l.account_id WHERE 1=1 ${dateSql}
    GROUP BY l.idara_id, l.fund_id, l.currency`;
  const [open] = await db.query(sel(wOpen.sql), wOpen.params);
  const [per] = await db.query(sel(wPer.sql), wPer.params);
  const [fundRows] = await db.query('SELECT f.id, f.code, f.name, f.restriction FROM fin_fund f');
  const fundById = new Map(fundRows.map((f) => [f.id, f]));
  const map = new Map();
  const get = (r) => {
    const k = `${r.idara_id}|${r.fund_id}|${r.currency}`;
    if (!map.has(k)) {
      const f = fundById.get(r.fund_id) || {};
      map.set(k, { idara_id: r.idara_id, fund_id: r.fund_id, fund_code: f.code, fund_name: f.name, restriction: f.restriction, currency: r.currency,
        opening_available_minor: 0, opening_net_assets_minor: 0, receipts_minor: 0, expense_minor: 0, capital_minor: 0, transfers_minor: 0, other_minor: 0,
        closing_available_minor: 0, closing_net_assets_minor: 0 });
    }
    return map.get(k);
  };
  for (const r of open) { const x = get(r); x.opening_available_minor = n(r, 'liquid'); x.opening_net_assets_minor = n(r, 'net_assets'); }
  for (const r of per) {
    const x = get(r);
    x.receipts_minor = n(r, 'receipts'); x.expense_minor = n(r, 'expense'); x.capital_minor = n(r, 'capital'); x.transfers_minor = n(r, 'transfers');
    x.period_liquid = n(r, 'liquid'); x.period_net_assets = n(r, 'net_assets');
  }
  const rows = [...map.values()].map((x) => {
    x.closing_available_minor = x.opening_available_minor + (x.period_liquid || 0);
    x.closing_net_assets_minor = x.opening_net_assets_minor + (x.period_net_assets || 0);
    // residual keeps the movement columns summing exactly to the change in available balance
    x.other_minor = (x.period_liquid || 0) - (x.receipts_minor - x.expense_minor - x.capital_minor + x.transfers_minor);
    delete x.period_liquid; delete x.period_net_assets;
    return x;
  }).filter((x) => x.opening_available_minor || x.closing_available_minor || x.receipts_minor || x.expense_minor || x.capital_minor || x.transfers_minor || x.other_minor || x.closing_net_assets_minor);
  return { rows: rows.sort((a, b) => (a.idara_id - b.idara_id) || String(a.fund_code).localeCompare(String(b.fund_code))) };
}

export async function register(db, filters, allowed, { types = null, statuses = ['posted'] } = {}) {
  const w = []; const p = [];
  if (allowed) { if (!allowed.length) w.push('1=0'); else { w.push(`v.idara_id IN (${allowed.map(() => '?').join(',')})`); p.push(...allowed); } }
  if (filters.idara_id) { w.push('v.idara_id = ?'); p.push(Number(filters.idara_id)); }
  if (filters.fund_id) { w.push('(v.fund_id = ? OR v.to_fund_id = ?)'); p.push(Number(filters.fund_id), Number(filters.fund_id)); }
  if (filters.account_id) { w.push('(v.head_account_id = ? OR v.money_account_id = ? OR v.to_money_account_id = ? OR EXISTS (SELECT 1 FROM fin_journal_line jl WHERE jl.voucher_id = v.id AND jl.account_id = ?))'); p.push(...Array(4).fill(Number(filters.account_id))); }
  if (filters.currency) { w.push('v.currency = ?'); p.push(filters.currency); }
  if (filters.donation_type_id) { w.push('v.donation_type_id = ?'); p.push(Number(filters.donation_type_id)); }
  if (filters.project_id) { w.push('v.project_id = ?'); p.push(Number(filters.project_id)); }
  if (filters.from) { w.push('v.voucher_date >= ?'); p.push(filters.from); }
  if (filters.to) { w.push('v.voucher_date <= ?'); p.push(filters.to); }
  if (filters.q) { w.push('(v.doc_no LIKE ? OR v.party_name LIKE ? OR v.legacy_purpose LIKE ? OR v.narration LIKE ? OR v.legacy_term LIKE ?)'); p.push(...Array(5).fill(`%${filters.q}%`)); }
  // actionable flags only (routine "currency assumed" / "mapping unconfirmed" are reviewed on the mapping screen)
  if (filters.review) { w.push("REPLACE(REPLACE(REPLACE(COALESCE(v.review_flags,''),'currency_assumed_PKR',''),'mapping_unconfirmed',''),',','') <> ''"); }
  if (types?.length) { w.push(`v.voucher_type IN (${types.map(() => '?').join(',')})`); p.push(...types); }
  if (statuses?.length) { w.push(`v.status IN (${statuses.map(() => '?').join(',')})`); p.push(...statuses); }
  const [rows] = await db.query(
    `SELECT v.id, v.voucher_type, v.status, v.is_reversed, v.reverses_id, v.reversed_by_id, v.replaces_id, v.doc_no, v.dup_seq, v.book_no,
            DATE_FORMAT(v.voucher_date,'%Y-%m-%d') voucher_date, v.idara_id, i.code idara_code, v.party_name, v.narration,
            v.currency, v.amount_minor, v.base_amount_minor, f.code fund_code, f.name fund_name, h.code head_code, h.name head_name,
            m.code money_code, m.name money_name, v.legacy_purpose, v.legacy_term, v.legacy_method, v.legacy_slip_id, v.review_flags,
            v.approval_reasons, v.created_by, v.posted_by
     FROM fin_voucher v JOIN fin_idara i ON i.id = v.idara_id LEFT JOIN fin_fund f ON f.id = v.fund_id
     LEFT JOIN fin_account h ON h.id = v.head_account_id LEFT JOIN fin_account m ON m.id = v.money_account_id
     ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY v.voucher_date DESC, v.id DESC LIMIT 5000`, p);
  const out = rows.map((r) => ({ ...r, amount_minor: num(r.amount_minor), base_amount_minor: r.base_amount_minor === null ? null : num(r.base_amount_minor) }));
  const totals = {};
  for (const r of out) {
    if (r.status !== 'posted') continue;
    const t = totals[`${r.voucher_type}|${r.currency}`] = totals[`${r.voucher_type}|${r.currency}`] || { voucher_type: r.voucher_type, currency: r.currency, count: 0, amount_minor: 0 };
    t.count++; t.amount_minor += r.amount_minor;
  }
  return { rows: out, totals: Object.values(totals), truncated: out.length === 5000 };
}

// Base-currency conversion is shown only when every contributing line has a known base value.
export async function baseTotals(db, filters, allowed) {
  const w = lineWhere(filters, allowed, { dates: 'asof' });
  const [[r]] = await db.query(
    `SELECT SUM(CASE WHEN l.currency <> ? AND ((l.debit_minor > 0 AND l.base_debit_minor IS NULL) OR (l.credit_minor > 0 AND l.base_credit_minor IS NULL)) THEN 1 ELSE 0 END) unknown
     FROM fin_journal_line l JOIN fin_account a ON a.id = l.account_id WHERE a.subtype IN ${LIQUID} ${w.sql}`, [BASE_CURRENCY, ...w.params]);
  return { conversion_complete: num(r.unknown) === 0 };
}

export async function voucherDetail(db, id, allowed) {
  const [[v]] = await db.query(
    `SELECT v.*, DATE_FORMAT(v.voucher_date,'%Y-%m-%d') voucher_date, DATE_FORMAT(v.cheque_date,'%Y-%m-%d') cheque_date,
            DATE_FORMAT(v.fx_rate_date,'%Y-%m-%d') fx_rate_date, i.name idara_name, i.code idara_code
     FROM fin_voucher v JOIN fin_idara i ON i.id = v.idara_id WHERE v.id = ?`, [id]);
  if (!v) throw new FinError('Voucher not found.', 404);
  if (allowed && !allowed.includes(Number(v.idara_id)) && !(v.to_idara_id && allowed.includes(Number(v.to_idara_id)))) throw new FinError('You do not have access to this idara.', 403);
  const [lines] = await db.query(
    `SELECT l.*, a.code account_code, a.name account_name, i.code idara_code, f.code fund_code, f.name fund_name, d.name donation_type, p.name project
     FROM fin_journal_line l JOIN fin_account a ON a.id = l.account_id JOIN fin_idara i ON i.id = l.idara_id
     LEFT JOIN fin_fund f ON f.id = l.fund_id LEFT JOIN fin_donation_type d ON d.id = l.donation_type_id LEFT JOIN fin_project p ON p.id = l.project_id
     WHERE l.voucher_id = ? ORDER BY l.line_no`, [id]);
  const [auditRows] = await db.query("SELECT * FROM fin_audit WHERE entity = 'voucher' AND entity_id = ? ORDER BY id", [String(id)]);
  const [cheque] = await db.query('SELECT *, DATE_FORMAT(cleared_date,\'%Y-%m-%d\') cleared_date FROM fin_cheque WHERE voucher_id = ? OR clearing_voucher_id = ?', [id, id]);
  const related = [];
  for (const [label, rid] of [['Reverses', v.reverses_id], ['Reversed by', v.reversed_by_id], ['Replaces', v.replaces_id]]) {
    if (rid) { const [[r]] = await db.query('SELECT id, doc_no, voucher_type, status FROM fin_voucher WHERE id = ?', [rid]); if (r) related.push({ label, ...r }); }
  }
  const [replacedBy] = await db.query('SELECT id, doc_no, voucher_type, status FROM fin_voucher WHERE replaces_id = ?', [id]);
  for (const r of replacedBy) related.push({ label: 'Replaced by', ...r });
  let legacy = null;
  if (v.legacy_slip_id) { const [[s]] = await db.query('SELECT * FROM finances_slip WHERE id = ?', [v.legacy_slip_id]); legacy = s || null; }
  for (const k of ['amount_minor', 'base_amount_minor']) if (v[k] !== null) v[k] = num(v[k]);
  return {
    voucher: v,
    lines: lines.map((l) => ({ ...l, debit_minor: num(l.debit_minor), credit_minor: num(l.credit_minor), base_debit_minor: l.base_debit_minor === null ? null : num(l.base_debit_minor), base_credit_minor: l.base_credit_minor === null ? null : num(l.base_credit_minor) })),
    audit: auditRows, cheque: cheque[0] || null, related, legacy,
  };
}
