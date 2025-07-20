import { createConnection } from "../../../../lib/db.js"
import { NextResponse } from "next/server"

export async function GET(request) {
    try {
        const db = await createConnection()
        const sql = "SELECT * FROM hifzstd"
        const [posts] = await db.query(sql)
        return NextResponse.json({ data: posts })
    } catch (error) {
        console.log(error)
        return NextResponse.json({ error: error.message })
    }

}

export async function POST(request) {
  try {
    const db = await createConnection();
    const body = await request.json();

    // Get latest roll number
    const [rollRows] = await db.execute('SELECT MAX(roll_number) AS lastRoll FROM hifzstd');
    const lastRoll = rollRows[0]?.lastRoll || 0;
    const nextRoll = lastRoll + 1;

    const {
      std_name,
      std_fname,
      std_phone,
      std_class,
      std_status,
      std_age,
      std_tutorname,
      std_sponser,
      std_flom,
      std_floj,
      std_flov,
      std_llom,
      std_lloj,
      std_llov,
      std_daysofeducation,
      std_daysofleave,
      std_dayofabsence,
      std_absenceoflesson,
      std_puntualstatus,
      std_condofoutfit,
      std_tutorfeedback,
      std_supervisorfeedback
    } = body;

    const sql = `
      INSERT INTO hifzstd (
        roll_number, std_name, std_fname, std_phone, std_class, std_status, std_age,
        std_tutorname, std_sponser, std_flom, std_floj, std_flov,
        std_llom, std_lloj, std_llov, std_daysofeducation, std_daysofleave,
        std_dayofabsence, std_absenceoflesson, std_puntualstatus, std_condofoutfit,
        std_tutorfeedback, std_supervisorfeedback
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      nextRoll, std_name, std_fname, std_phone, std_class, std_status, std_age,
      std_tutorname, std_sponser, std_flom, std_floj, std_flov,
      std_llom, std_lloj, std_llov, std_daysofeducation, std_daysofleave,
      std_dayofabsence, std_absenceoflesson, std_puntualstatus, std_condofoutfit,
      std_tutorfeedback, std_supervisorfeedback
    ];

    const [result] = await db.execute(sql, values);

    return NextResponse.json({ success: true, insertId: result.insertId, roll_number: nextRoll });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message });
  }
}


export function DELETE(request) {
    return NextResponse.json({
        message: 'Your account Deleted.',
        status: true
    }, { status: 200 })
}

export function PUT() { }


