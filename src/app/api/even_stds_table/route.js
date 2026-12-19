import { createConnection } from "../../../../lib/db.js"
import { NextResponse } from "next/server"
import { verifyAdminSession } from "../../../../lib/verifyAdminSession.js"
import { ShowEvennPageTo } from "../../utils/constants";

const tableMap = {
  Darasat: 'darasatstd_e0',
  Oula:    'oulastd_e1',
  Sania:   'saniastd_e2',
  Salisa:  'salisastd_e3',
  Rabia:   'rabiastd_e4',
  Khamisa: 'khamisastd_e5',
  Sadisa:  'sadisastd_e6',
  Sabia:   'sabiastd_e7',
  Dorah:   'dorahstd_e8',
};

export async function GET(request) {
  if (!await verifyAdminSession(request, ShowEvennPageTo)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const db = await createConnection();
    const { searchParams } = new URL(request.url);
    const std_class = searchParams.get("std_class");
    const roll_number = searchParams.get("roll_number");

    if (!roll_number) {
      return NextResponse.json({ success: false, error: "roll_number is required" });
    }

    const table = tableMap[std_class];
    if (!table) {
      return NextResponse.json({ success: false, error: 'Invalid class' });
    }

    const [rows] = await db.execute(`SELECT * FROM ${table} WHERE roll_number = ? LIMIT 1`, [roll_number]);

    if (rows.length === 0) {
      return NextResponse.json({ success: false, message: "Student not found" });
    }

    return NextResponse.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error("Error fetching data:", error);
    return NextResponse.json({ success: false, error: "Failed to fetch data" });
  }
}

export async function PUT(request) {
  if (!await verifyAdminSession(request, ShowEvennPageTo)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const db = await createConnection();
    const body = await request.json();
    const { roll_number, std_class } = body;

    if (!roll_number || !std_class) {
      return NextResponse.json({ success: false, error: 'roll_number and std_class are required' });
    }

    const table = tableMap[std_class];
    if (!table) {
      return NextResponse.json({ success: false, error: 'Invalid class' });
    }

    const subjFields = Object.keys(body).filter(k => /^subj\d+$/.test(k));
    if (subjFields.length === 0) {
      return NextResponse.json({ success: false, error: 'No subject fields provided' });
    }

    const setClauses = subjFields.map(f => `${f} = ?`).join(', ');
    const values = [
      ...subjFields.map(f => (body[f] === '' || body[f] == null) ? null : Number(body[f])),
      roll_number,
    ];

    const [result] = await db.execute(
      `UPDATE ${table} SET ${setClauses} WHERE roll_number = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ success: false, error: 'No record found with the given roll_number' });
    }

    return NextResponse.json({ success: true, affectedRows: result.affectedRows });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ success: false, error: error.message });
  }
}
