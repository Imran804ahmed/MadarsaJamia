// Bank reconciliation — kept separate from posting: it only marks ledger lines as cleared on a statement.
import { FinError, audit, requirePerm } from './core.mjs';
import { num, toMinor } from './money.mjs';

export async function listStatements(db, accountId) {
  const [rows] = await db.query(
    `SELECT s.*, DATE_FORMAT(s.statement_date,'%Y-%m-%d') statement_date, a.code, a.name FROM fin_bank_statement s
     JOIN fin_account a ON a.id = s.account_id ${accountId ? 'WHERE s.account_id = ?' : ''} ORDER BY s.statement_date DESC, s.id DESC`,
    accountId ? [accountId] : []);
  return rows.map((r) => ({ ...r, closing_balance_minor: num(r.closing_balance_minor) }));
}

export async function createStatement(db, user, { account_id, statement_date, closing_balance, currency }) {
  requirePerm(user, 'recon');
  const [[a]] = await db.query("SELECT * FROM fin_account WHERE id = ? AND subtype = 'bank'", [account_id]);
  if (!a) throw new FinError('Choose a bank account.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(statement_date || ''))) throw new FinError('Statement date is required.');
  const cur = a.currency || currency || 'PKR';
  const [r] = await db.query('INSERT INTO fin_bank_statement (account_id, currency, statement_date, closing_balance_minor, created_by) VALUES (?,?,?,?,?)',
    [a.id, cur, statement_date, toMinor(closing_balance), user.email]);
  await audit(db, user, 'bank_statement', r.insertId, 'create', { after: { account: a.code, statement_date, closing_balance } });
  return { id: r.insertId };
}

export async function getReconciliation(db, statementId) {
  const [[s]] = await db.query(
    `SELECT s.*, DATE_FORMAT(s.statement_date,'%Y-%m-%d') statement_date, a.code, a.name FROM fin_bank_statement s
     JOIN fin_account a ON a.id = s.account_id WHERE s.id = ?`, [statementId]);
  if (!s) throw new FinError('Statement not found.', 404);
  const [[book]] = await db.query(
    'SELECT COALESCE(SUM(debit_minor - credit_minor),0) bal FROM fin_journal_line WHERE account_id = ? AND currency = ? AND voucher_date <= ?',
    [s.account_id, s.currency, s.statement_date]);
  // All lines up to the statement date that are not cleared on an EARLIER statement.
  const [lines] = await db.query(
    `SELECT l.id line_id, DATE_FORMAT(l.voucher_date,'%Y-%m-%d') date, l.debit_minor, l.credit_minor, l.memo, i.code idara_code, f.code fund_code,
            v.id voucher_id, v.doc_no, v.voucher_type, v.party_name, v.legacy_purpose, m.statement_id
     FROM fin_journal_line l JOIN fin_voucher v ON v.id = l.voucher_id JOIN fin_idara i ON i.id = l.idara_id
     LEFT JOIN fin_fund f ON f.id = l.fund_id LEFT JOIN fin_recon_match m ON m.line_id = l.id
     WHERE l.account_id = ? AND l.currency = ? AND l.voucher_date <= ? AND (m.statement_id IS NULL OR m.statement_id = ?)
     ORDER BY l.voucher_date, l.id`, [s.account_id, s.currency, s.statement_date, s.id]);
  const [items] = await db.query("SELECT *, DATE_FORMAT(item_date,'%Y-%m-%d') item_date FROM fin_bank_statement_item WHERE statement_id = ? ORDER BY item_date, id", [s.id]);
  const [cheques] = await db.query(
    `SELECT c.*, v.doc_no, DATE_FORMAT(v.voucher_date,'%Y-%m-%d') voucher_date, v.party_name FROM fin_cheque c JOIN fin_voucher v ON v.id = c.voucher_id
     WHERE c.status = 'pending' AND (c.bank_account_id = ? OR (c.direction = 'in' AND c.bank_account_id IS NULL)) AND c.currency = ? AND v.voucher_date <= ?`,
    [s.account_id, s.currency, s.statement_date]);
  const L = lines.map((l) => ({ ...l, debit_minor: num(l.debit_minor), credit_minor: num(l.credit_minor), matched: Number(l.statement_id) === Number(s.id) }));
  const outstandingDeposits = L.filter((l) => !l.matched && l.debit_minor).reduce((t, l) => t + l.debit_minor, 0);
  const outstandingPayments = L.filter((l) => !l.matched && l.credit_minor).reduce((t, l) => t + l.credit_minor, 0);
  const unresolvedItems = items.filter((x) => !x.resolved_voucher_id).reduce((t, x) => t + num(x.amount_minor), 0);
  const bookBalance = num(book.bal);
  const statementBalance = num(s.closing_balance_minor);
  // statement = book - deposits not yet on statement + payments not yet on statement + bank-only items
  const expected = bookBalance - outstandingDeposits + outstandingPayments + unresolvedItems;
  return {
    statement: { ...s, closing_balance_minor: statementBalance },
    book_balance_minor: bookBalance,
    outstanding_deposits_minor: outstandingDeposits,
    outstanding_payments_minor: outstandingPayments,
    unresolved_items_minor: unresolvedItems,
    adjusted_balance_minor: expected,
    difference_minor: statementBalance - expected,
    lines: L,
    items: items.map((x) => ({ ...x, amount_minor: num(x.amount_minor) })),
    pending_cheques: cheques.map((c) => ({ ...c, amount_minor: num(c.amount_minor) })),
  };
}

async function draftStatement(db, id) {
  const [[s]] = await db.query('SELECT * FROM fin_bank_statement WHERE id = ?', [id]);
  if (!s) throw new FinError('Statement not found.', 404);
  if (s.status !== 'draft') throw new FinError('This statement is finalized.', 409);
  return s;
}

export async function setMatches(db, user, statementId, { match = [], unmatch = [] }) {
  requirePerm(user, 'recon');
  const s = await draftStatement(db, statementId);
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    for (const lineId of match) {
      const [[l]] = await conn.query('SELECT account_id, currency, voucher_date FROM fin_journal_line WHERE id = ?', [lineId]);
      if (!l || Number(l.account_id) !== Number(s.account_id) || l.currency !== s.currency) throw new FinError(`Line ${lineId} is not on this bank account.`);
      if (l.voucher_date > s.statement_date) throw new FinError(`Line ${lineId} is dated after the statement.`);
      const [[m]] = await conn.query('SELECT statement_id FROM fin_recon_match WHERE line_id = ? FOR UPDATE', [lineId]);
      if (m && Number(m.statement_id) !== Number(s.id)) throw new FinError(`Line ${lineId} is already cleared on another statement.`, 409);
      if (!m) await conn.query('INSERT INTO fin_recon_match (line_id, statement_id, matched_by) VALUES (?,?,?)', [lineId, s.id, user.email]);
    }
    if (unmatch.length) await conn.query(`DELETE FROM fin_recon_match WHERE statement_id = ? AND line_id IN (${unmatch.map(() => '?').join(',')})`, [s.id, ...unmatch]);
    await audit(conn, user, 'bank_statement', s.id, 'match', { after: { match, unmatch } });
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  return getReconciliation(db, statementId);
}

export async function addItem(db, user, statementId, { item_date, description, amount }) {
  requirePerm(user, 'recon');
  const s = await draftStatement(db, statementId);
  if (!description) throw new FinError('Describe the statement item.');
  await db.query('INSERT INTO fin_bank_statement_item (statement_id, item_date, description, amount_minor) VALUES (?,?,?,?)',
    [s.id, item_date || s.statement_date, description, toMinor(amount)]);
  await audit(db, user, 'bank_statement', s.id, 'add_item', { after: { item_date, description, amount } });
  return getReconciliation(db, statementId);
}

export async function resolveItem(db, user, statementId, itemId, { voucher_id = null, remove = false }) {
  requirePerm(user, 'recon');
  await draftStatement(db, statementId);
  if (remove) await db.query('DELETE FROM fin_bank_statement_item WHERE id = ? AND statement_id = ?', [itemId, statementId]);
  else await db.query('UPDATE fin_bank_statement_item SET resolved_voucher_id = ? WHERE id = ? AND statement_id = ?', [voucher_id, itemId, statementId]);
  await audit(db, user, 'bank_statement', statementId, remove ? 'remove_item' : 'resolve_item', { after: { itemId, voucher_id } });
  return getReconciliation(db, statementId);
}

export async function finalizeStatement(db, user, statementId) {
  requirePerm(user, 'recon');
  await draftStatement(db, statementId);
  const r = await getReconciliation(db, statementId);
  if (r.difference_minor !== 0) throw new FinError(`Cannot finalize: unexplained difference of ${r.difference_minor / 100}.`, 422);
  await db.query("UPDATE fin_bank_statement SET status = 'finalized', finalized_by = ?, finalized_at = NOW() WHERE id = ?", [user.email, statementId]);
  await audit(db, user, 'bank_statement', statementId, 'finalize', {});
  return getReconciliation(db, statementId);
}
