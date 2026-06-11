import { createConnection } from "../../../../lib/db.js";
import { NextResponse } from "next/server";

const tableMap = {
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
      return NextResponse.json({ success: false, error: 'Invalid class' });
    }

    const [rows] = await db.execute(
      `SELECT m.roll_number, m.std_name, m.std_name_urdu, m.std_fname, m.std_fname_urdu,
              m.std_resident, m.std_fphone, m.std_picture, m.std_class, t.*
       FROM morningstd2 m
       LEFT JOIN ${table} t ON m.roll_number = t.roll_number
       WHERE m.roll_number = ? AND m.std_class = ?
       LIMIT 1`,
      [roll_number, std_class]
    );

    if (rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Student not found' });
    }

    return NextResponse.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('morn_std_result error:', error);
    return NextResponse.json({ success: false, error: error.message });
  }
}
