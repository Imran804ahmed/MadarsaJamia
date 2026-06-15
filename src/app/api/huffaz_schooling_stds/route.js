import { createConnection } from "../../../../lib/db.js";
import { NextResponse } from "next/server";
import { writeFile } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import { verifyAdminSession } from "../../../../lib/verifyAdminSession.js";

const fs = require('fs');
export const dynamic = 'force-dynamic';

export async function GET(request) {
    if (!await verifyAdminSession(request)) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const db = await createConnection();
        const url = new URL(request.url);

        const residentFilter = url.searchParams.get("resident");
        const hafizStatusFilter = url.searchParams.get("hafiz_status");
        const yearFilter = url.searchParams.get("year");

        let sql = `SELECT * FROM huffaz_schooling_stds WHERE 1`;
        const params = [];

        if (residentFilter && residentFilter.toLowerCase() !== "all") {
            sql += " AND std_resident = ?";
            params.push(residentFilter);
        }

        if (hafizStatusFilter && hafizStatusFilter.toLowerCase() !== "all") {
            sql += " AND std_hafiz_status = ?";
            params.push(hafizStatusFilter);
        }

        if (yearFilter) {
            const y = parseInt(yearFilter, 10);
            if (!Number.isNaN(y)) {
                sql += " AND std_Adm_date >= ? AND std_Adm_date < ?";
                params.push(`${y}-01-01`, `${y + 1}-01-01`);
            }
        }

        const [rows] = await db.query(sql, params);
        return NextResponse.json({ data: rows });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function POST(request) {
    if (!await verifyAdminSession(request)) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const db = await createConnection();
        const formData = await request.formData();

        const [rollRows] = await db.execute('SELECT MAX(roll_number) AS lastRoll FROM huffaz_schooling_stds');
        let lastRoll = rollRows[0]?.lastRoll || "JAM-GS-0000";

        const rollNumberMatch = lastRoll.match(/\d+$/);
        let numericPart = rollNumberMatch ? parseInt(rollNumberMatch[0], 10) : 0;
        let nextRoll = `JAM-GS-${(numericPart + 1).toString().padStart(4, '0')}`;

        const get = (key) => formData.get(key) ?? '';

        let picturePath = '';
        const file = formData.get('std_picture');
        if (file && typeof file === 'object' && file.size > 0) {
            const buffer = Buffer.from(await file.arrayBuffer());
            const fileName = `${randomUUID()}_${file.name}`;
            const uploadDir = path.join(process.cwd(), 'public', 'uploads');
            await fs.promises.mkdir(uploadDir, { recursive: true });
            await writeFile(path.join(uploadDir, fileName), buffer);
            picturePath = `/uploads/${fileName}`;
        }

        // Add column if it doesn't exist yet (production safe)
        await db.query(`
            ALTER TABLE huffaz_schooling_stds
            ADD COLUMN IF NOT EXISTS std_hafiz_status VARCHAR(20) DEFAULT NULL
        `).catch(() => {});

        const sql = `
            INSERT INTO huffaz_schooling_stds (
                roll_number, std_Adm_date, std_name, std_fname, std_fcnic,
                std_fphone, std_em_phone, std_foccupation, std_fcurrentaddress,
                std_gd_name, std_gd_cnic, std_gd_phone, std_gd_emphone,
                std_gd_occupation, std_gd_currentaddress,
                std_age, std_resident, std_hafiz_status, std_status, std_picture
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const values = [
            nextRoll,
            get('std_Adm_date'),
            get('std_name'),
            get('std_fname'),
            get('std_fcnic'),
            get('std_fphone'),
            get('std_em_phone'),
            get('std_foccupation'),
            get('std_fcurrentaddress'),
            get('std_gd_name'),
            get('std_gd_cnic'),
            get('std_gd_phone'),
            get('std_gd_emphone'),
            get('std_gd_occupation'),
            get('std_gd_currentaddress'),
            get('std_age'),
            get('std_resident'),
            get('std_hafiz_status'),
            get('std_status') || 1,
            picturePath,
        ];

        const [result] = await db.execute(sql, values);

        return NextResponse.json({
            success: true,
            insertId: result.insertId,
            roll_number: nextRoll,
        });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ success: false, error: error.message });
    }
}

export async function PUT(request) {
    if (!await verifyAdminSession(request)) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const db = await createConnection();
        const formData = await request.formData();
        const get = (key) => formData.get(key) ?? '';

        const roll_number = get('roll_number');
        if (!roll_number) {
            return NextResponse.json({ success: false, error: 'roll_number is required' });
        }

        const [existingRows] = await db.execute(
            'SELECT std_picture FROM huffaz_schooling_stds WHERE roll_number = ? LIMIT 1',
            [roll_number]
        );
        if (existingRows.length === 0) {
            return NextResponse.json({ success: false, error: 'Student not found' });
        }

        let picturePath = existingRows[0].std_picture || '';
        const file = formData.get('std_picture');
        if (file && typeof file === 'object' && file.size > 0) {
            if (picturePath && picturePath.startsWith('/uploads/')) {
                const oldPath = path.join(process.cwd(), 'public', picturePath);
                fs.promises.unlink(oldPath).catch(() => {});
            }
            const buffer = Buffer.from(await file.arrayBuffer());
            const fileName = `${randomUUID()}_${file.name}`;
            const uploadDir = path.join(process.cwd(), 'public', 'uploads');
            await fs.promises.mkdir(uploadDir, { recursive: true });
            await writeFile(path.join(uploadDir, fileName), buffer);
            picturePath = `/uploads/${fileName}`;
        }

        const sql = `
            UPDATE huffaz_schooling_stds SET
                std_Adm_date = ?,
                std_name = ?,
                std_fname = ?,
                std_fcnic = ?,
                std_fphone = ?,
                std_em_phone = ?,
                std_foccupation = ?,
                std_fcurrentaddress = ?,
                std_gd_name = ?,
                std_gd_cnic = ?,
                std_gd_phone = ?,
                std_gd_emphone = ?,
                std_gd_occupation = ?,
                std_gd_currentaddress = ?,
                std_age = ?,
                std_resident = ?,
                std_hafiz_status = ?,
                std_status = ?,
                std_picture = ?
            WHERE roll_number = ?
        `;

        const values = [
            get('std_Adm_date'),
            get('std_name'),
            get('std_fname'),
            get('std_fcnic'),
            get('std_fphone'),
            get('std_em_phone'),
            get('std_foccupation'),
            get('std_fcurrentaddress'),
            get('std_gd_name'),
            get('std_gd_cnic'),
            get('std_gd_phone'),
            get('std_gd_emphone'),
            get('std_gd_occupation'),
            get('std_gd_currentaddress'),
            get('std_age'),
            get('std_resident'),
            get('std_hafiz_status'),
            get('std_status') || 1,
            picturePath,
            roll_number,
        ];

        await db.execute(sql, values);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ success: false, error: error.message });
    }
}

export async function DELETE(request) {
    if (!await verifyAdminSession(request)) {
        return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const db = await createConnection();
        const body = await request.json();
        const { roll_number } = body;

        if (!roll_number) {
            return NextResponse.json({ success: false, error: 'roll_number is required' });
        }

        const [existingRows] = await db.execute(
            'SELECT std_picture FROM huffaz_schooling_stds WHERE roll_number = ? LIMIT 1',
            [roll_number]
        );

        if (existingRows.length === 0) {
            return NextResponse.json({ success: false, error: 'No record found' });
        }

        const picturePath = existingRows[0].std_picture;
        if (picturePath && picturePath.startsWith('/uploads/')) {
            const fullPath = path.join(process.cwd(), 'public', picturePath);
            fs.promises.unlink(fullPath).catch(() => {});
        }

        const [result] = await db.execute(
            'DELETE FROM huffaz_schooling_stds WHERE roll_number = ?',
            [roll_number]
        );

        if (result.affectedRows === 0) {
            return NextResponse.json({ success: false, error: 'No record found' });
        }

        return NextResponse.json({ success: true, affectedRows: result.affectedRows });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ success: false, error: error.message });
    }
}
