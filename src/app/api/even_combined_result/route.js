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
    const std_class = searchParams.get('std_class');

    if (!std_class || !tableMap[std_class]) {
      return NextResponse.json({ success: false, error: 'Valid std_class is required' });
    }

    const table = tableMap[std_class];

    const [rows] = await db.execute(
      `SELECT t.*, m.*
       FROM eveningstd m
       LEFT JOIN ${table} t ON m.roll_number = t.roll_number
       WHERE m.std_class = ?
       ORDER BY m.roll_number ASC`,
      [std_class]
    );

    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error('even_combined_result error:', error);
    return NextResponse.json({ success: false, error: error.message });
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
      return NextResponse.json({ success: false, error: 'Invalid std_class' });
    }

    const subjFields = Object.keys(body).filter(k => /^subj\d+$/.test(k));
    if (subjFields.length === 0) {
      return NextResponse.json({ success: false, error: 'No subject fields provided' });
    }

    const setClauses = subjFields.map(f => `${f} = ?`).join(', ');
    const values = [
      ...subjFields.map(f => (body[f] === '' || body[f] === null) ? null : Number(body[f])),
      roll_number,
    ];

    const [result] = await db.execute(
      `UPDATE ${table} SET ${setClauses} WHERE roll_number = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ success: false, error: 'No record found for this roll number' });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('even_combined_result PUT error:', error);
    return NextResponse.json({ success: false, error: error.message });
  }
}

export async function DELETE(request) {
  if (!await verifyAdminSession(request, ShowEvennPageTo)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const db = await createConnection();
    const { searchParams } = new URL(request.url);
    const roll_number = searchParams.get('roll_number');
    const std_class   = searchParams.get('std_class');

    if (!roll_number || !std_class) {
      return NextResponse.json({ success: false, error: 'roll_number and std_class are required' });
    }

    const table = tableMap[std_class];
    if (!table) {
      return NextResponse.json({ success: false, error: 'Invalid std_class' });
    }

    await db.execute(`DELETE FROM ${table} WHERE roll_number = ?`, [roll_number]);
    const [result] = await db.execute(`DELETE FROM eveningstd WHERE roll_number = ?`, [roll_number]);

    if (result.affectedRows === 0) {
      return NextResponse.json({ success: false, error: 'No student found with this roll number' });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('even_combined_result DELETE error:', error);
    return NextResponse.json({ success: false, error: error.message });
  }
}
