// Idempotent seeding of starter configuration (safe to re-run; never overwrites edits).
import {
  IDARAS, ACCOUNTS, ACCOUNT_IDARA, DONATION_TYPES, PROJECTS, FUNDS, PURPOSE_MAP, TERM_MAP, METHOD_MAP, PERMISSIONS, SETTINGS,
} from './seedData.mjs';
import { normLabel, num } from './money.mjs';
import { numberRanges } from './posting.mjs';

export async function seedAll(conn) {
  for (const i of IDARAS) {
    await conn.query('INSERT IGNORE INTO fin_idara (code, name, legacy_name, doc_prefix) VALUES (?,?,?,?)', [i.code, i.name, i.legacy_name, i.doc_prefix]);
  }
  const idaraId = async (code) => (await conn.query('SELECT id FROM fin_idara WHERE code = ?', [code]))[0][0]?.id ?? null;
  const accountId = async (code) => (code ? (await conn.query('SELECT id FROM fin_account WHERE code = ?', [code]))[0][0]?.id ?? null : null);
  const fundId = async (code) => (code ? (await conn.query('SELECT id FROM fin_fund WHERE code = ?', [code]))[0][0]?.id ?? null : null);

  let sort = 0;
  for (const [code, name, type, subtype, parent, isPosting, currency = null, legacyLabel = null, nameUr = null] of ACCOUNTS) {
    await conn.query(
      `INSERT IGNORE INTO fin_account (code, name, name_ur, type, subtype, parent_id, is_posting, currency, legacy_label, sort_order)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [code, name, nameUr, type, subtype, await accountId(parent), isPosting, currency, legacyLabel, sort += 10]);
  }
  for (const [code, idaras] of Object.entries(ACCOUNT_IDARA)) {
    for (const i of idaras) await conn.query('INSERT IGNORE INTO fin_account_idara VALUES (?,?)', [await accountId(code), await idaraId(i)]);
  }
  for (const d of DONATION_TYPES) {
    await conn.query('INSERT IGNORE INTO fin_donation_type (code, name, legacy_label, default_income_account_id) VALUES (?,?,?,?)',
      [d.code, d.name, d.legacy_label, await accountId(d.income)]);
  }
  for (const p of PROJECTS) {
    await conn.query('INSERT IGNORE INTO fin_project (code, name, kind, idara_id) VALUES (?,?,?,?)', [p.code, p.name, p.kind, p.idara ? await idaraId(p.idara) : null]);
  }
  for (const [code, name, idara, restriction, legacyLabel, heads] of FUNDS) {
    const [r] = await conn.query('INSERT IGNORE INTO fin_fund (code, name, idara_id, restriction, legacy_label) VALUES (?,?,?,?,?)',
      [code, name, await idaraId(idara), restriction, legacyLabel]);
    if (r.affectedRows) for (const h of heads) await conn.query('INSERT IGNORE INTO fin_fund_head_rule VALUES (?,?)', [r.insertId, await accountId(h)]);
  }
  for (const [idara, mode, raw, fund, head, project, status, note = null] of PURPOSE_MAP) {
    const projectId = project ? (await conn.query('SELECT id FROM fin_project WHERE code = ?', [project]))[0][0]?.id : null;
    await conn.query(
      `INSERT IGNORE INTO fin_legacy_map (idara_id, pay_mode, field, raw_value, norm_value, fund_id, account_id, project_id, status, note)
       VALUES (?,?,'purpose',?,?,?,?,?,?,?)`,
      [await idaraId(idara), mode, raw, normLabel(raw), await fundId(fund), await accountId(head), projectId, status, note]);
  }
  for (const i of IDARAS) {
    const iid = await idaraId(i.code);
    for (const [raw, dt] of TERM_MAP) {
      const dtId = (await conn.query('SELECT id FROM fin_donation_type WHERE code = ?', [dt]))[0][0]?.id;
      await conn.query(
        `INSERT IGNORE INTO fin_legacy_map (idara_id, pay_mode, field, raw_value, norm_value, donation_type_id, status)
         VALUES (?, '*', 'term', ?, ?, ?, 'proposed')`, [iid, raw, normLabel(raw), dtId]);
    }
    for (const [raw, accCode, status, note = null] of METHOD_MAP) {
      await conn.query(
        `INSERT IGNORE INTO fin_legacy_map (idara_id, pay_mode, field, raw_value, norm_value, account_id, status, note)
         VALUES (?, '*', 'method', ?, ?, ?, ?, ?)`, [iid, raw, normLabel(raw), await accountId(accCode), status, note]);
    }
  }
  await seedSeries(conn);
  for (const [role, action] of PERMISSIONS) {
    await conn.query('INSERT IGNORE INTO fin_role_permission (role, action, idara_id) VALUES (?,?,NULL)', [role, action]);
  }
  for (const [k, v] of Object.entries(SETTINGS)) {
    await conn.query('INSERT IGNORE INTO fin_setting (setting_key, setting_value, updated_by) VALUES (?,?,?)', [k, v, 'seed']);
  }
}

// Number series continue from the highest historical number per idara.
export async function seedSeries(conn) {
  const [idaras] = await conn.query('SELECT * FROM fin_idara');
  for (const i of idaras) {
    // auto-numbering starts above every used number, including whole-book ranges ("3451 to 3473")
    const [inRows] = await conn.query("SELECT receipt_no FROM finances_slip WHERE slip_method = ? AND Pay_mode='IN'", [i.legacy_name]);
    const inMax = { m: Math.max(0, ...inRows.flatMap((r) => numberRanges(r.receipt_no).map(([, b]) => b))) };
    // the book in use is the one on the most recent receipt, not the highest-numbered one
    const [[book]] = await conn.query(
      "SELECT book_no FROM finances_slip WHERE slip_method = ? AND Pay_mode='IN' AND receipt_no REGEXP '^[0-9]+$' ORDER BY slip_date DESC, id DESC LIMIT 1", [i.legacy_name]);
    const [[outMax]] = await conn.query(
      "SELECT MAX(CAST(SUBSTRING(REGEXP_SUBSTR(receipt_no, '^[A-Z]-[0-9]+'), 3) AS UNSIGNED)) m FROM finances_slip WHERE slip_method = ? AND Pay_mode='OUT'", [i.legacy_name]);
    const p = i.doc_prefix;
    const series = [
      ['IN', '{n}', num(inMax.m) + 1, book?.book_no || null],
      ['OUT', `${p}-{n:2}/01`, num(outMax.m) + 1, '1'],
      ['TRF', `TRF-${p}-{n}`, 1, null], ['JV', `JV-${p}-{n}`, 1, null], ['REV', `REV-${p}-{n}`, 1, null],
      ['OB', `OB-${p}-{n}`, 1, null], ['CLR', `CLR-${p}-{n}`, 1, null],
    ];
    for (const [type, format, next, curBook] of series) {
      await conn.query('INSERT IGNORE INTO fin_doc_series (idara_id, doc_type, format, next_number, current_book) VALUES (?,?,?,?,?)',
        [i.id, type, format, next, curBook]);
    }
  }
}
