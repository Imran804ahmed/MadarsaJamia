// Period control and configuration maintenance (chart of accounts, funds, rules, mappings, settings, permissions).
import { FinError, audit, requirePerm, setSetting, getSettings } from './core.mjs';
import { ACTIONS } from './seedData.mjs';
import { normLabel, toMinor } from './money.mjs';

export async function listPeriods(db) {
  const [rows] = await db.query(
    "SELECT *, DATE_FORMAT(period_start,'%Y-%m-%d') period_start, DATE_FORMAT(period_end,'%Y-%m-%d') period_end FROM fin_period ORDER BY period_start DESC");
  return rows;
}

// month: 'YYYY-MM'
export async function setPeriodStatus(db, user, month, status, reason) {
  requirePerm(user, 'period');
  if (!/^\d{4}-\d{2}$/.test(month)) throw new FinError('Month must be YYYY-MM.');
  if (status === 'open' && !reason) throw new FinError('Reopening a closed period needs a reason.');
  const start = `${month}-01`;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[existing]] = await conn.query('SELECT * FROM fin_period WHERE period_start = ? FOR UPDATE', [start]);
    if (status === 'closed') {
      const [[pending]] = await conn.query(
        "SELECT COUNT(*) c FROM fin_voucher WHERE status IN ('draft','pending_approval') AND voucher_date BETWEEN ? AND LAST_DAY(?)", [start, start]);
      if (existing) await conn.query("UPDATE fin_period SET status = 'closed', closed_by = ?, closed_at = NOW() WHERE id = ?", [user.email, existing.id]);
      else await conn.query("INSERT INTO fin_period (period_start, period_end, status, closed_by, closed_at) VALUES (?, LAST_DAY(?), 'closed', ?, NOW())", [start, start, user.email]);
      await audit(conn, user, 'period', month, 'close', { reason: Number(pending.c) ? `${pending.c} unposted draft(s) left in the period` : null });
    } else {
      if (!existing || existing.status !== 'closed') throw new FinError('That period is not closed.');
      await conn.query("UPDATE fin_period SET status = 'open', reopened_by = ?, reopened_at = NOW(), reopen_reason = ? WHERE id = ?", [user.email, reason, existing.id]);
      await audit(conn, user, 'period', month, 'reopen', { reason });
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  return listPeriods(db);
}

const EDITABLE_SETTINGS = ['opening_balance_date', 'opening_balances_confirmed', 'ledger_live', 'legacy_autopost',
  'approval_threshold_minor', 'block_insufficient_fund', 'block_insufficient_account', 'segregate_approval'];

export async function updateSettings(db, user, changes) {
  requirePerm(user, 'setup');
  const before = await getSettings(db);
  for (const [k, v] of Object.entries(changes)) {
    if (!EDITABLE_SETTINGS.includes(k)) throw new FinError(`Setting ${k} cannot be changed here.`);
    let value = v;
    if (k === 'approval_threshold_minor' && v !== '' && v !== null) value = String(toMinor(v));
    if (k === 'opening_balance_date' && !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new FinError('Opening balance date must be YYYY-MM-DD.');
    if (k === 'ledger_live' && value === '1') {
      const merged = { ...before, ...changes };
      if (merged.opening_balances_confirmed !== '1') throw new FinError('Confirm opening balances before switching dashboards to the ledger.', 422);
      if (merged.legacy_autopost !== '1') throw new FinError('Turn on legacy auto-post first, so slips saved from the old form still reach the ledger.', 422);
    }
    if (k === 'legacy_autopost' && value === '0' && before.ledger_live === '1' && changes.ledger_live !== '0') {
      throw new FinError('Legacy auto-post must stay on while dashboards use the ledger.', 422);
    }
    await setSetting(db, k, value, user);
  }
  await audit(db, user, 'settings', '*', 'update', { before, after: changes });
  return getSettings(db);
}

export async function saveAccount(db, user, a) {
  requirePerm(user, 'setup');
  if (!/^\d{3,6}$/.test(String(a.code || ''))) throw new FinError('Account code must be 3-6 digits.');
  if (!a.name) throw new FinError('Account name is required.');
  if (!['asset', 'liability', 'net_assets', 'income', 'expense'].includes(a.type)) throw new FinError('Invalid account type.');
  const vals = [a.code, a.name, a.name_ur || null, a.type, a.subtype || null, a.parent_id || null, a.is_posting ? 1 : 0, a.currency || null, a.legacy_label || null, a.is_active === false || a.is_active === 0 ? 0 : 1];
  let id = a.id;
  if (id) {
    const [[before]] = await db.query('SELECT * FROM fin_account WHERE id = ?', [id]);
    const [[used]] = await db.query('SELECT COUNT(*) c FROM fin_journal_line WHERE account_id = ?', [id]);
    if (Number(used.c) && (before.type !== a.type || before.code !== a.code)) throw new FinError('Code and type cannot change once an account has postings.', 409);
    await db.query('UPDATE fin_account SET code=?, name=?, name_ur=?, type=?, subtype=?, parent_id=?, is_posting=?, currency=?, legacy_label=?, is_active=? WHERE id=?', [...vals, id]);
    await audit(db, user, 'account', id, 'update', { before, after: a });
  } else {
    const [r] = await db.query('INSERT INTO fin_account (code, name, name_ur, type, subtype, parent_id, is_posting, currency, legacy_label, is_active) VALUES (?,?,?,?,?,?,?,?,?,?)', vals);
    id = r.insertId;
    await audit(db, user, 'account', id, 'create', { after: a });
  }
  await db.query('DELETE FROM fin_account_idara WHERE account_id = ?', [id]);
  for (const i of a.idara_ids || []) await db.query('INSERT INTO fin_account_idara VALUES (?,?)', [id, i]);
  return { id };
}

export async function saveFund(db, user, f) {
  requirePerm(user, 'setup');
  if (!f.code || !f.name) throw new FinError('Fund code and name are required.');
  const vals = [f.code, f.name, f.idara_id || null, f.restriction === 'restricted' ? 'restricted' : 'general', f.legacy_label || null, f.is_active === false || f.is_active === 0 ? 0 : 1, f.description || null];
  let id = f.id;
  if (id) {
    const [[before]] = await db.query('SELECT * FROM fin_fund WHERE id = ?', [id]);
    await db.query('UPDATE fin_fund SET code=?, name=?, idara_id=?, restriction=?, legacy_label=?, is_active=?, description=? WHERE id=?', [...vals, id]);
    await audit(db, user, 'fund', id, 'update', { before, after: f });
  } else {
    const [r] = await db.query('INSERT INTO fin_fund (code, name, idara_id, restriction, legacy_label, is_active, description) VALUES (?,?,?,?,?,?,?)', vals);
    id = r.insertId;
    await audit(db, user, 'fund', id, 'create', { after: f });
  }
  if (Array.isArray(f.head_ids)) {
    await db.query('DELETE FROM fin_fund_head_rule WHERE fund_id = ?', [id]);
    for (const h of f.head_ids) await db.query('INSERT INTO fin_fund_head_rule VALUES (?,?)', [id, h]);
  }
  return { id };
}

export async function saveLegacyMap(db, user, m) {
  requirePerm(user, 'setup');
  if (!['proposed', 'confirmed', 'ambiguous'].includes(m.status)) throw new FinError('Invalid status.');
  const [[before]] = await db.query('SELECT * FROM fin_legacy_map WHERE id = ?', [m.id || 0]);
  if (before) {
    await db.query('UPDATE fin_legacy_map SET fund_id=?, account_id=?, donation_type_id=?, project_id=?, status=?, note=? WHERE id=?',
      [m.fund_id || null, m.account_id || null, m.donation_type_id || null, m.project_id || null, m.status, m.note || null, m.id]);
    await audit(db, user, 'legacy_map', m.id, 'update', { before, after: m });
    return { id: m.id };
  }
  const [r] = await db.query(
    `INSERT INTO fin_legacy_map (idara_id, pay_mode, field, raw_value, norm_value, fund_id, account_id, donation_type_id, project_id, status, note)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [m.idara_id, m.pay_mode, m.field, m.raw_value, normLabel(m.raw_value), m.fund_id || null, m.account_id || null, m.donation_type_id || null, m.project_id || null, m.status, m.note || null]);
  await audit(db, user, 'legacy_map', r.insertId, 'create', { after: m });
  return { id: r.insertId };
}

export async function setPermission(db, user, { role, action, idara_id = null, remove = false }) {
  requirePerm(user, 'setup');
  if (!role || !(action === '*' || ACTIONS.includes(action))) throw new FinError('Choose a role and a valid action.');
  if (remove) await db.query('DELETE FROM fin_role_permission WHERE role = ? AND action = ? AND idara_id <=> ?', [role, action, idara_id || null]);
  else await db.query('INSERT IGNORE INTO fin_role_permission (role, action, idara_id) VALUES (?,?,?)', [role, action, idara_id || null]);
  await audit(db, user, 'permission', `${role}:${action}:${idara_id || '*'}`, remove ? 'revoke' : 'grant', {});
  const [rows] = await db.query('SELECT * FROM fin_role_permission ORDER BY role, action');
  return rows;
}

export async function setSeriesBook(db, user, seriesId, book) {
  requirePerm(user, 'setup');
  await db.query('UPDATE fin_doc_series SET current_book = ? WHERE id = ?', [book, seriesId]);
  await audit(db, user, 'series', seriesId, 'set_book', { after: { book } });
}
