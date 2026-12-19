import { createConnection } from "../../../../../lib/db.js"
import { NextResponse } from "next/server"
import { verifyAdminSession } from "../../../../../lib/verifyAdminSession.js"
import { ShowFinPageTo } from "../../../utils/constants";
import { FinError } from "../../../../../lib/finance/core.mjs"
import {
  ledgerInstalled, legacyUser, allowedLegacyNames, createLegacySlip,
  beforeLegacyUpdate, afterLegacyUpdate, beforeLegacyDelete,
} from "../../../../../lib/finance/legacyGuard.mjs"
import { createTransfer, isTransferSlip, transferPartner, TRANSFER_METHODS } from "../../../../../lib/finance/transfer.mjs"
import { purposesUnder, superHeadOf, newSlipPurposeError, slipSubHead } from "../../../../../lib/finance/heads.mjs"
import { hasSubHeadColumn } from "../../../../../lib/finance/slipSubHead.mjs"

// Legacy finance slip endpoints (used by the existing Finances pages).
// Before the ledger is installed they behave exactly as before. Once the fin_* tables exist they also
// enforce finance permissions server-side, allocate numbers safely, store the currency, and keep the
// ledger in step (posted documents cannot be silently edited or deleted).

function finErrorResponse(err, shape = 'status') {
  const status = err instanceof FinError ? err.status : 500;
  if (status === 500) console.error("Error:", err);
  const message = err?.message || "Server error";
  return shape === 'success'
    ? NextResponse.json({ success: false, error: message }, { status })
    : NextResponse.json({ status: false, message }, { status });
}

export async function GET(request) {
  const db = await createConnection();
  let allowedNames = null;
  try {
    if (await ledgerInstalled(db)) {
      const user = await legacyUser(db, request, 'view');
      allowedNames = await allowedLegacyNames(db, user);
    } else if (!await verifyAdminSession(request, ShowFinPageTo)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
  } catch (err) {
    return finErrorResponse(err);
  }
  try {
    const url = new URL(request.url);
    const deptFilter = url.searchParams.get('dept');
    const payModeFilter = url.searchParams.get('payMode');
    const paytermFilter = url.searchParams.get('payterm');
    const yearFilter = url.searchParams.get('year');
    const bankFilter = url.searchParams.get('bank');
    const purposeFilter = url.searchParams.get('purpose');
    const fromDateFilter = url.searchParams.get('fromDate');
    const toDateFilter = url.searchParams.get('toDate');

    let sql = `SELECT * FROM finances_slip f WHERE 1=1`;
    const queryParams = [];

    if (allowedNames) {
      if (!allowedNames.length) sql += " AND 1=0";
      else { sql += ` AND f.slip_method IN (${allowedNames.map(() => '?').join(',')})`; queryParams.push(...allowedNames); }
    }
    if (deptFilter) { sql += " AND f.slip_method = ?"; queryParams.push(deptFilter); }
    if (paytermFilter) { sql += " AND f.amount_term = ?"; queryParams.push(paytermFilter); }
    if (payModeFilter) { sql += " AND f.Pay_mode = ?"; queryParams.push(payModeFilter); }
    if (bankFilter) { sql += " AND f.transac_method = ?"; queryParams.push(bankFilter); }
    // A super head also brings its sub heads (Construction = Construction + Cement + Labour + ...).
    if (purposeFilter) {
      const purposes = purposesUnder(deptFilter, purposeFilter);
      sql += ` AND f.amount_purpose IN (${purposes.map(() => '?').join(',')})`; queryParams.push(...purposes);
    }
    if (yearFilter) {
      sql += " AND f.slip_date BETWEEN ? AND ?";
      queryParams.push(`${yearFilter}-01-01`, `${parseInt(yearFilter) + 1}-01-01`);
    }
    if (fromDateFilter) { sql += " AND f.slip_date >= ?"; queryParams.push(fromDateFilter); }
    if (toDateFilter) {
      // exclusive upper bound so records on the "to" day itself are included
      sql += " AND f.slip_date < DATE_ADD(?, INTERVAL 1 DAY)";
      queryParams.push(toDateFilter);
    }

    const [posts] = await db.query(sql, queryParams);
    return NextResponse.json({ status: true, data: posts }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ status: false, message: err?.message || "Server error" }, { status: 500 });
  }
}

export async function POST(request) {
  const db = await createConnection();
  try {
    const body = await request.json();
    const {
      slip_method = null, receipt_no = null, book_no = null, Pay_Mode = null, slip_date = null,
      sliper_name = null, sliper_phone = null, sliper_amount = null, amount_purpose = null, amount_term = null,
      transac_method = null, signature = null, Feedback = null, currency = null,
    } = body;

    // Cash ⇄ bank transfer: two linked slips (OUT from the source, IN to the destination) in one go.
    if (Pay_Mode === 'TRANSFER') {
      const installed = await ledgerInstalled(db);
      let user = null;
      if (installed) user = await legacyUser(db, request, 'create');
      else if (!await verifyAdminSession(request, ShowFinPageTo)) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
      }
      const t = await createTransfer(db, { installed, user, body });
      return NextResponse.json({ status: true, message: `Transfer ${t.number} saved`, data: t }, { status: 201 });
    }

    if (!Pay_Mode || !slip_method || !sliper_name || !sliper_amount) {
      return NextResponse.json(
        { status: false, message: "Pay_Mode, slip_method, sliper_name, and sliper_amount are required." },
        { status: 400 }
      );
    }

    // Super head rules (Complex: IN to Construction only, OUT names a Sub Head).
    const purposeError = newSlipPurposeError(slip_method, Pay_Mode, amount_purpose);
    if (purposeError) return NextResponse.json({ status: false, message: purposeError }, { status: 400 });
    // Slip-only sub head of an IN slip: stored for the receipt, never counted (lib/finance/slipSubHead.mjs).
    const subHead = slipSubHead(slip_method, Pay_Mode, amount_purpose, body.sub_head);

    if (await ledgerInstalled(db)) {
      const user = await legacyUser(db, request, 'create');
      const created = await createLegacySlip(db, user, {
        slip_method, receipt_no, book_no, Pay_Mode, slip_date, sliper_name, sliper_phone, sliper_amount,
        amount_purpose, amount_term, transac_method, signature, Feedback, currency,
      });
      if (subHead && await hasSubHeadColumn(db)) await db.query('UPDATE finances_slip SET sub_head = ? WHERE id = ?', [subHead, created.id]);
      return NextResponse.json(
        { status: true, message: "Slip created successfully", data: { id: created.id, receipt_no: created.receipt_no, book_no: created.book_no, ledger: created.ledger } },
        { status: 201 }
      );
    }

    if (!await verifyAdminSession(request, ShowFinPageTo)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    const [result] = await db.execute(
      `INSERT INTO finances_slip
        (slip_method, receipt_no, book_no, Pay_Mode, slip_date, sliper_name, sliper_phone, sliper_amount, amount_purpose, amount_term, transac_method, signature, Feedback)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [slip_method, receipt_no, book_no, Pay_Mode, slip_date, sliper_name, sliper_phone, sliper_amount, amount_purpose, amount_term, transac_method, signature, Feedback]
    );
    if (subHead && await hasSubHeadColumn(db)) await db.query('UPDATE finances_slip SET sub_head = ? WHERE id = ?', [subHead, result.insertId]);
    return NextResponse.json(
      { status: true, message: "Slip created successfully", data: { id: result.insertId } },
      { status: 201 }
    );
  } catch (err) {
    return finErrorResponse(err);
  }
}

export async function PUT(request) {
  const db = await createConnection();
  let conn = null;
  try {
    const body = await request.json();
    const {
      id, slip_method = null, receipt_no = null, book_no = null, slip_date = null, sliper_name = null,
      sliper_phone = null, sliper_amount = null, amount_purpose = null, amount_term = null,
      transac_method = null, signature = null, Feedback = null, currency = null,
    } = body;

    if (!id || !slip_method || !sliper_name || !sliper_amount) {
      return NextResponse.json(
        { status: false, message: "id, slip_method, sliper_name, and sliper_amount are required." },
        { status: 400 }
      );
    }

    const installed = await ledgerInstalled(db);
    let user = null;
    if (installed) user = await legacyUser(db, request, 'create');
    else if (!await verifyAdminSession(request, ShowFinPageTo)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // Only non-empty values are updated (unchanged legacy behaviour).
    const fields = { slip_method, receipt_no, book_no, slip_date, sliper_name, sliper_phone, sliper_amount, amount_purpose, amount_term, transac_method, signature, Feedback };
    if (installed && currency) fields.currency = String(currency).toUpperCase().replace(/\.$/, '') === 'RS' ? 'PKR' : String(currency).toUpperCase().replace(/\.$/, '');
    const entries = Object.entries(fields).filter(([, v]) => v);
    if (!entries.length) {
      return NextResponse.json({ status: false, message: "No fields to update." }, { status: 400 });
    }

    conn = await db.getConnection();
    await conn.beginTransaction();

    // A transfer leg keeps its pair intact: shared values are copied to the other leg (each leg keeps its own purpose).
    const [[current]] = await conn.query('SELECT * FROM finances_slip WHERE id = ? FOR UPDATE', [id]);
    let partner = null;
    if (isTransferSlip(current)) {
      for (const k of ['slip_method', 'receipt_no', 'book_no']) delete fields[k];
      partner = await transferPartner(conn, current, { lock: true });
      if (fields.transac_method && !TRANSFER_METHODS[fields.transac_method]) {
        await conn.rollback();
        return NextResponse.json({ status: false, message: "A transfer can only use Cash, Faysal or Meezan." }, { status: 400 });
      }
      const legPurpose = fields.amount_purpose || current.amount_purpose;
      if (fields.transac_method && partner && fields.transac_method === partner.transac_method && superHeadOf(current.slip_method, legPurpose) === superHeadOf(current.slip_method, partner.amount_purpose)) {
        await conn.rollback();
        return NextResponse.json({ status: false, message: "From and To of a transfer cannot be the same account with the same purpose." }, { status: 400 });
      }
      entries.length = 0;
      entries.push(...Object.entries(fields).filter(([, v]) => v));
    }

    let check = null;
    if (installed) {
      check = await beforeLegacyUpdate(conn, db, user, id, fields);
      if (check.notFound) {
        await conn.rollback();
        return NextResponse.json({ status: false, message: "No record found to update." }, { status: 404 });
      }
    }
    const [result] = await conn.query(
      `UPDATE finances_slip SET ${entries.map(([k]) => `${k} = ?`).join(", ")} WHERE id = ?`,
      [...entries.map(([, v]) => v), id]
    );
    if (result.affectedRows === 0) {
      await conn.rollback();
      return NextResponse.json({ status: false, message: "No record found to update." }, { status: 404 });
    }
    if (installed) await afterLegacyUpdate(conn, db, user, id, check, fields);
    // Slip-only sub head (IN slips; not an accounting field). Sent as '' to clear it.
    if (Object.prototype.hasOwnProperty.call(body, 'sub_head') && await hasSubHeadColumn(db)) {
      const value = slipSubHead(current.slip_method, current.Pay_mode, fields.amount_purpose || current.amount_purpose, body.sub_head);
      await conn.query('UPDATE finances_slip SET sub_head = ? WHERE id = ?', [value, id]);
    }
    if (partner) {
      const shared = {};
      for (const k of ['slip_date', 'sliper_name', 'sliper_phone', 'sliper_amount', 'amount_term', 'signature', 'currency']) if (fields[k]) shared[k] = fields[k];
      const pairEntries = Object.entries(shared);
      if (pairEntries.length) {
        const pCheck = installed ? await beforeLegacyUpdate(conn, db, user, partner.id, shared) : null;
        await conn.query(`UPDATE finances_slip SET ${pairEntries.map(([k]) => `${k} = ?`).join(", ")} WHERE id = ?`, [...pairEntries.map(([, v]) => v), partner.id]);
        if (installed) await afterLegacyUpdate(conn, db, user, partner.id, pCheck, shared);
      }
    }
    await conn.commit();
    return NextResponse.json({ status: true, message: "Slip updated successfully", data: { id } }, { status: 200 });
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    return finErrorResponse(err);
  } finally {
    if (conn) conn.release();
  }
}

export async function DELETE(request) {
  const db = await createConnection();
  let conn = null;
  try {
    const { id } = await request.json();
    if (!id) {
      return NextResponse.json({ success: false, error: 'id is required to delete a record' });
    }
    const installed = await ledgerInstalled(db);
    let user = null;
    if (installed) user = await legacyUser(db, request, 'view');
    else if (!await verifyAdminSession(request, ShowFinPageTo)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    conn = await db.getConnection();
    await conn.beginTransaction();
    if (installed) {
      const check = await beforeLegacyDelete(conn, db, user, id);
      if (check.notFound) {
        await conn.rollback();
        return NextResponse.json({ success: false, error: 'No record found with the given id' });
      }
    }
    // Deleting either leg of a transfer deletes both, so the cash and bank cards stay consistent.
    const [[current]] = await conn.query('SELECT * FROM finances_slip WHERE id = ? FOR UPDATE', [id]);
    const partner = await transferPartner(conn, current, { lock: true });
    if (partner && installed) await beforeLegacyDelete(conn, db, user, partner.id);
    const [result] = await conn.query('DELETE FROM finances_slip WHERE id IN (?)', [partner ? [id, partner.id] : [id]]);
    if (result.affectedRows === 0) {
      await conn.rollback();
      return NextResponse.json({ success: false, error: 'No record found with the given id' });
    }
    await conn.commit();
    return NextResponse.json({ success: true, affectedRows: result.affectedRows, id, ...(partner ? { transfer_pair_id: partner.id } : {}) });
  } catch (error) {
    if (conn) await conn.rollback().catch(() => {});
    return finErrorResponse(error, 'success');
  } finally {
    if (conn) conn.release();
  }
}
