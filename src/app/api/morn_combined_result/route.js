import { createConnection } from "../../../../lib/db.js"
import { NextResponse } from "next/server"
import { verifyAdminSession } from "../../../../lib/verifyAdminSession.js"
import { ShowMornPageTo } from "../../utils/constants";

const tableMap = {
  AlRawza: 'alrawzastd_m0',
  Oula:    'oulastd_m1',
  Sania:   'saniastd_m2',
  Salisa:  'salisastd_m3',
  Rabia:   'rabiastd_m4',
  Khamisa: 'khamisastd_m5',
  Sadisa:  'sadisastd_m6',
  Sabia:   'sabiastd_m7',
  Dorah:   'dorahstd_m8',
};

export async function GET(request) {
  if (!await verifyAdminSession(request, ShowMornPageTo)) {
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

    // m.* comes last so student profile fields (incl. std_picture, roll_number) win over result-table columns
    const [rows] = await db.execute(
      `SELECT t.*, m.*
       FROM morningstd2 m
       LEFT JOIN ${table} t ON m.roll_number = t.roll_number
       WHERE m.std_class = ?
       ORDER BY m.roll_number ASC`,
      [std_class]
    );

    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error('morn_combined_result error:', error);
    return NextResponse.json({ success: false, error: error.message });
  }
}

export async function PUT(request) {
  if (!await verifyAdminSession(request, ShowMornPageTo)) {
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

    // Only update the subj fields that are explicitly present in the body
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
    console.error('morn_combined_result PUT error:', error);
    return NextResponse.json({ success: false, error: error.message });
  }
}

export async function DELETE(request) {
  if (!await verifyAdminSession(request, ShowMornPageTo)) {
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
    const [result] = await db.execute(`DELETE FROM morningstd2 WHERE roll_number = ?`, [roll_number]);

    if (result.affectedRows === 0) {
      return NextResponse.json({ success: false, error: 'No student found with this roll number' });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('morn_combined_result DELETE error:', error);
    return NextResponse.json({ success: false, error: error.message });
  }
}
