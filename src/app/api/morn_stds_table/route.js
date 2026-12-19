import { createConnection } from "../../../../lib/db.js"
import { NextResponse } from "next/server"
import { verifyAdminSession } from "../../../../lib/verifyAdminSession.js"
import { ShowMornPageTo } from "../../utils/constants";

export async function GET(request) {
  if (!await verifyAdminSession(request, ShowMornPageTo)) {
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

    const table = tableMap[std_class];
    if (!table) {
      return NextResponse.json({ success: false, error: 'Invalid class' });
    }

    const [rows] = await db.execute(
      `SELECT * FROM ${table} WHERE roll_number = ? LIMIT 1`,
      [roll_number]
    );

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
  if (!await verifyAdminSession(request, ShowMornPageTo)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const db = await createConnection();
    const body = await request.json();

    const { roll_number, std_class } = body;

    if (!roll_number) {
      return NextResponse.json({ success: false, error: 'roll_number is required for update' });
    }

    // یک ماہی:  subj1–7  (Dorah: subj1–8)
    // سہ ماہی:  subj8–14 (Dorah: subj9–16)
    // ششماہی:  subj15–21 (Dorah: subj17–24)
    const tableMap = {
      AlRawza: { table: 'alrawzastd_m0', fields: ['subj1','subj2','subj3','subj4','subj5','subj6','subj7','subj8','subj9','subj10','subj11','subj12','subj13','subj14','subj15','subj16','subj17','subj18','subj19','subj20','subj21'] },
      Oula:    { table: 'oulastd_m1',    fields: ['subj1','subj2','subj3','subj4','subj5','subj6','subj7','subj8','subj9','subj10','subj11','subj12','subj13','subj14','subj15','subj16','subj17','subj18','subj19','subj20','subj21'] },
      Sania:   { table: 'saniastd_m2',   fields: ['subj1','subj2','subj3','subj4','subj5','subj6','subj7','subj8','subj9','subj10','subj11','subj12','subj13','subj14','subj15','subj16','subj17','subj18','subj19','subj20','subj21','subj22'] },
      Salisa:  { table: 'salisastd_m3',  fields: ['subj1','subj2','subj3','subj4','subj5','subj6','subj7','subj8','subj9','subj10','subj11','subj12','subj13','subj14','subj15','subj16','subj17','subj18','subj19','subj20','subj21','subj22'] },
      Rabia:   { table: 'rabiastd_m4',   fields: ['subj1','subj2','subj3','subj4','subj5','subj6','subj7','subj8','subj9','subj10','subj11','subj12','subj13','subj14','subj15','subj16','subj17','subj18','subj19','subj20','subj21','subj22'] },
      Khamisa: { table: 'khamisastd_m5', fields: ['subj1','subj2','subj3','subj4','subj5','subj6','subj7','subj8','subj9','subj10','subj11','subj12','subj13','subj14','subj15','subj16','subj17','subj18','subj19','subj20','subj21','subj22'] },
      Sadisa:  { table: 'sadisastd_m6',  fields: ['subj1','subj2','subj3','subj4','subj5','subj6','subj7','subj8','subj9','subj10','subj11','subj12','subj13','subj14','subj15','subj16','subj17','subj18','subj19','subj20','subj21','subj22'] },
      Sabia:   { table: 'sabiastd_m7',   fields: ['subj1','subj2','subj3','subj4','subj5','subj6','subj7','subj8','subj9','subj10','subj11','subj12','subj13','subj14','subj15','subj16','subj17','subj18','subj19','subj20','subj21','subj22'] },
      Dorah:   { table: 'dorahstd_m8',   fields: ['subj1','subj2','subj3','subj4','subj5','subj6','subj7','subj8','subj9','subj10','subj11','subj12','subj13','subj14','subj15','subj16','subj17','subj18','subj19','subj20','subj21','subj22','subj23','subj24','subj25'] },
    };

    const entry = tableMap[std_class];
    if (!entry) {
      return NextResponse.json({ success: false, error: 'Invalid class' });
    }

    const setClauses = entry.fields.map(f => `${f} = ?`).join(', ');
    const values = [...entry.fields.map(f => body[f] ?? null), roll_number];

    const [result] = await db.execute(
      `UPDATE ${entry.table} SET ${setClauses} WHERE roll_number = ?`,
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
