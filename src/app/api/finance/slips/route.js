import { createConnection } from "../../../../../lib/db.js"
import { encryptValue } from "../../../../../lib/encryption.js"
import { NextResponse } from "next/server"
import { verifyAdminSession } from "../../../../../lib/verifyAdminSession.js"
// import { encryptValue } from "../../../../../encryption.js";
import { writeFile } from 'fs/promises';
import path from 'path';
const fs = require('fs');

export async function GET(request) {
  if (!await verifyAdminSession(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const db = await createConnection();

    // Get query parameters from the URL
    const url = new URL(request.url);
    const deptFilter = url.searchParams.get('dept');
    const payModeFilter = url.searchParams.get('payMode');
    const paytermFilter = url.searchParams.get('payterm');
    const yearFilter = url.searchParams.get('year');
    const bankFilter = url.searchParams.get('bank');
    const purposeFilter = url.searchParams.get('purpose');
    const fromDateFilter = url.searchParams.get('fromDate');
    const toDateFilter = url.searchParams.get('toDate');

    console.log("deptFilter--->", deptFilter);
    console.log("paytermFilter--->", paytermFilter);
    console.log("yearFilter--->", yearFilter);
    console.log("payModeFilter--->", payModeFilter);
    console.log("bankFilter--->", bankFilter);
    console.log("purposeFilter--->", purposeFilter);
    console.log("fromDateFilter--->", fromDateFilter);
    console.log("toDateFilter--->", toDateFilter);

    // Start building the SQL query with JOIN
    let sql = `SELECT * FROM finances_slip f WHERE 1=1`;  // Start with WHERE 1=1

    const queryParams = [];

    // Add filter conditions based on parameters
    if (deptFilter) {
      sql += " AND f.slip_method = ?";
      queryParams.push(deptFilter);
    }

    if (paytermFilter) {
      sql += " AND f.amount_term = ?";
      queryParams.push(paytermFilter);
    }

    if (payModeFilter) {
      sql += " AND f.Pay_mode = ?";
      queryParams.push(payModeFilter);
    }

    if (bankFilter) {
      sql += " AND f.transac_method = ?";
      queryParams.push(bankFilter);
    }

    if (purposeFilter) {
      sql += " AND f.amount_purpose = ?";
      queryParams.push(purposeFilter);
    }

    if (yearFilter) {
      const startDate = `${yearFilter}-01-01`;
      const endDate = `${parseInt(yearFilter) + 1}-01-01`;
      sql += " AND f.slip_date BETWEEN ? AND ?";
      queryParams.push(startDate, endDate);
    }

    if (fromDateFilter) {
      sql += " AND f.slip_date >= ?";
      queryParams.push(fromDateFilter);
    }

    if (toDateFilter) {
      // Use an exclusive upper bound so records on the "to" day itself are included
      // even when slip_date carries a time component.
      sql += " AND f.slip_date < DATE_ADD(?, INTERVAL 1 DAY)";
      queryParams.push(toDateFilter);
    }

    // Execute the query with dynamic filters
    const [posts] = await db.query(sql, queryParams);

    return NextResponse.json(
      { status: true, data: posts },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      { status: false, message: err?.message || "Server error" },
      { status: 500 }
    );
  }
}



export async function POST(request) {
  if (!await verifyAdminSession(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  const db = await createConnection();
  try {
    const body = await request.json();
    console.log("Received Body:", body);

    const {
      slip_method = null,
      receipt_no = null,
      book_no = null,
      Pay_Mode = null,
      slip_date = null, // optional
      sliper_name = null,
      sliper_phone = null,
      sliper_amount = null,
      amount_purpose = null,
      amount_term = null,
      transac_method = null,
      signature = null,
      Feedback = null,
    } = body;

    // Minimal validation
    if (!Pay_Mode || !slip_method || !sliper_name || !sliper_amount) {
      return NextResponse.json(
        {
          status: false,
          message: "Pay_Mode, slip_method, sliper_name, and sliper_amount are required.",
        },
        { status: 400 }
      );
    }

    // Encrypt phone number before storing it
    // const encryptedPhone = encryptValue(sliper_phone);
    //  const decryptedAmount = encryptValue(sliper_amount);

    // If slip_date is NOT provided, omit it so DB default (current_timestamp()) can apply
    let sql;
    let params;

    sql = `
        INSERT INTO finances_slip
        (slip_method, receipt_no, book_no, Pay_Mode, slip_date, sliper_name, sliper_phone, sliper_amount, amount_purpose, amount_term, transac_method, signature, Feedback)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
    params = [
      slip_method,
      receipt_no,
      book_no,
      Pay_Mode,
      slip_date, // "2025-12-22 10:30:00"
      sliper_name,
      sliper_phone, // Store encrypted phone number
      sliper_amount,
      amount_purpose,
      amount_term,
      transac_method,
      signature,
      Feedback,
    ];

    // Works with mysql2 connection/pool that supports execute()
    const [result] = await db.execute(sql, params);

    // Ensure proper JSON response format
    return NextResponse.json(
      {
        status: true,
        message: "Slip created successfully",
        data: { id: result.insertId },
      },
      { status: 201 }
    );
  } catch (err) {
    // Ensure proper error handling and valid JSON response
    console.error("Error:", err);
    return NextResponse.json(
      { status: false, message: err?.message || "Server error" },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  if (!await verifyAdminSession(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  const db = await createConnection();
  try {
    const body = await request.json();
    console.log("Received Body:", body);

    const {
      id, // id to identify which record to update
      slip_method = null,
      receipt_no = null,
      book_no = null,
      slip_date = null, // optional
      sliper_name = null,
      sliper_phone = null,
      sliper_amount = null,
      amount_purpose = null,
      amount_term = null,
      transac_method = null,
      signature = null,
      Feedback = null,
    } = body;

    // Minimal validation
    if (!id || !slip_method || !sliper_name || !sliper_amount) {
      return NextResponse.json(
        {
          status: false,
          message: "id, slip_method, sliper_name, and sliper_amount are required.",
        },
        { status: 400 }
      );
    }

    // Construct the SET clause of the SQL query dynamically
    let setClauses = [];
    let params = [];

    if (slip_method) setClauses.push("slip_method = ?");
    if (receipt_no) setClauses.push("receipt_no = ?");
    if (book_no) setClauses.push("book_no = ?");
    if (slip_date) setClauses.push("slip_date = ?");
    if (sliper_name) setClauses.push("sliper_name = ?");
    if (sliper_phone) setClauses.push("sliper_phone = ?");
    if (sliper_amount) setClauses.push("sliper_amount = ?");
    if (amount_purpose) setClauses.push("amount_purpose = ?");
    if (amount_term) setClauses.push("amount_term = ?");
    if (transac_method) setClauses.push("transac_method = ?");
    if (signature) setClauses.push("signature = ?");
    if (Feedback) setClauses.push("Feedback = ?");

    // const encryptedPhone = encryptValue(sliper_phone);
    // const decryptedAmount = encryptValue(sliper_amount);

    // Adding the values for each field
    params = [
      slip_method,
      receipt_no,
      book_no,
      slip_date,
      sliper_name,
      sliper_phone,
      sliper_amount,
      amount_purpose,
      amount_term,
      transac_method,
      signature,
      Feedback,
    ].filter(Boolean); // remove null/undefined values from params

    // Make sure we have the id at the end
    params.push(id);

    if (setClauses.length === 0) {
      return NextResponse.json(
        {
          status: false,
          message: "No fields to update.",
        },
        { status: 400 }
      );
    }

    const sql = `
      UPDATE finances_slip
      SET ${setClauses.join(", ")}
      WHERE id = ?
    `;

    // Works with mysql2 connection/pool that supports execute()
    const [result] = await db.execute(sql, params);

    if (result.affectedRows === 0) {
      return NextResponse.json(
        {
          status: false,
          message: "No record found to update.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        status: true,
        message: "Slip updated successfully",
        data: { id },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("Error:", err);
    return NextResponse.json(
      { status: false, message: err?.message || "Server error" },
      { status: 500 }
    );
  }
}


export async function DELETE(request) {
  if (!await verifyAdminSession(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const db = await createConnection();
    const body = await request.json();

    const { id } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'id is required to delete a record' });
    }

    const sql = 'DELETE FROM finances_slip WHERE id = ?';
    const [result] = await db.execute(sql, [id]);

    if (result.affectedRows === 0) {
      return NextResponse.json({ success: false, error: 'No record found with the given id' });
    }

    return NextResponse.json({ success: true, affectedRows: result.affectedRows, id });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message });
  }
}
