import { createConnection } from "../../../../lib/db.js";
import { NextResponse } from "next/server";
import { verifyAdminSession } from "../../../../lib/verifyAdminSession.js";
import { ShowAlGhaffarPageTo } from "../../utils/constants";

export const dynamic = 'force-dynamic';

export async function GET(request) {
    if (!await verifyAdminSession(request, ShowAlGhaffarPageTo)) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const db = await createConnection();
        const url = new URL(request.url);
        const rollNumber = url.searchParams.get("roll_number");
        const year = url.searchParams.get("year");

        let sql = `SELECT * FROM huffaz_schooling_fees WHERE 1`;
        const params = [];

        if (rollNumber) {
            sql += " AND roll_number = ?";
            params.push(rollNumber);
        }
        if (year) {
            sql += " AND fee_year = ?";
            params.push(year);
        }

        sql += " ORDER BY created_at DESC";

        const [rows] = await db.query(sql, params);
        return NextResponse.json({ success: true, data: rows });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

export async function POST(request) {
    if (!await verifyAdminSession(request, ShowAlGhaffarPageTo)) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const db = await createConnection();

        await db.query(`
            CREATE TABLE IF NOT EXISTS huffaz_schooling_fees (
                id INT AUTO_INCREMENT PRIMARY KEY,
                voucher_no VARCHAR(50),
                roll_number VARCHAR(50) NOT NULL,
                std_name VARCHAR(255),
                std_fname VARCHAR(255),
                fee_type VARCHAR(100),
                fee_month VARCHAR(20),
                fee_year VARCHAR(10),
                fee_amount VARCHAR(50),
                payment_method VARCHAR(100),
                voucher_date DATE,
                receiver VARCHAR(100),
                remarks TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
        `);

        // Fix existing table on production if it was created with latin1
        await db.query(`
            ALTER TABLE huffaz_schooling_fees
            CONVERT TO CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
        `);

        const body = await request.json();

        const [lastRow] = await db.query(
            "SELECT MAX(id) AS lastId FROM huffaz_schooling_fees"
        );
        const lastId = lastRow[0]?.lastId || 0;
        const voucher_no = `HGS-FEE-${String(lastId + 1).padStart(4, '0')}`;

        const sql = `
            INSERT INTO huffaz_schooling_fees
                (voucher_no, roll_number, std_name, std_fname, fee_type, fee_month, fee_year, fee_amount, payment_method, voucher_date, receiver, remarks)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            voucher_no,
            body.roll_number || '',
            body.std_name || '',
            body.std_fname || '',
            body.fee_type || '',
            body.fee_month || '',
            body.fee_year || '',
            body.fee_amount || '',
            body.payment_method || '',
            body.voucher_date || null,
            body.receiver || '',
            body.remarks || '',
        ];

        const [result] = await db.execute(sql, values);

        // Mirror latest fee info onto the student record for quick reference
        try {
            await db.query(`
                ALTER TABLE huffaz_schooling_stds
                ADD COLUMN last_fee_month   VARCHAR(20)  DEFAULT NULL,
                ADD COLUMN last_fee_year    VARCHAR(10)  DEFAULT NULL,
                ADD COLUMN last_voucher_no  VARCHAR(50)  DEFAULT NULL,
                ADD COLUMN last_fee_date    DATE         DEFAULT NULL
            `);
        } catch (_) { /* columns already exist — safe to ignore */ }

        await db.execute(
            `UPDATE huffaz_schooling_stds
             SET last_fee_month  = ?,
                 last_fee_year   = ?,
                 last_voucher_no = ?,
                 last_fee_date   = ?
             WHERE roll_number = ?`,
            [
                body.fee_month   || null,
                body.fee_year    || null,
                voucher_no,
                body.voucher_date || null,
                body.roll_number,
            ]
        );

        return NextResponse.json({ success: true, insertId: result.insertId, voucher_no });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

export async function PUT(request) {
    if (!await verifyAdminSession(request, ShowAlGhaffarPageTo)) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const db = await createConnection();
        const body = await request.json();
        const { id } = body;

        if (!id) {
            return NextResponse.json({ success: false, error: 'id is required' });
        }

        await db.execute(
            `UPDATE huffaz_schooling_fees SET
                fee_type       = ?,
                fee_month      = ?,
                fee_year       = ?,
                fee_amount     = ?,
                payment_method = ?,
                voucher_date   = ?,
                receiver       = ?,
                remarks        = ?
             WHERE id = ?`,
            [
                body.fee_type       || '',
                body.fee_month      || '',
                body.fee_year       || '',
                body.fee_amount     || '',
                body.payment_method || '',
                body.voucher_date   || null,
                body.receiver       || '',
                body.remarks        || '',
                id,
            ]
        );

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}

export async function DELETE(request) {
    if (!await verifyAdminSession(request, ShowAlGhaffarPageTo)) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const db = await createConnection();
        const body = await request.json();
        const { id } = body;

        if (!id) {
            return NextResponse.json({ success: false, error: 'id is required' });
        }

        const [result] = await db.execute(
            'DELETE FROM huffaz_schooling_fees WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return NextResponse.json({ success: false, error: 'No record found' });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
