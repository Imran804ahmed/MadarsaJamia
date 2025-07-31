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
            std_Adm_date,
            std_name,
            std_fname,
            std_fphone,
            std_em_phone,
            std_foccupation,
            std_fcurrentaddress,
            std_gd_name,
            std_gd_cnic,
            std_gd_phone,
            std_gd_emphone,
            std_gd_occupation,
            std_gd_currentaddress,
            std_class,
            std_status,
            std_age,
            std_resident,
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
    roll_number, std_Adm_date, std_name, std_fname, std_fphone,std_em_phone, std_foccupation,std_fcurrentaddress, std_gd_name,std_gd_cnic,std_gd_phone,
    std_gd_emphone,std_gd_occupation,std_gd_currentaddress, std_class, std_status, std_age,std_resident,
    std_tutorname, std_sponser, std_flom, std_floj, std_flov,
    std_llom, std_lloj, std_llov, std_daysofeducation, std_daysofleave,
    std_dayofabsence, std_absenceoflesson, std_puntualstatus, std_condofoutfit,
    std_tutorfeedback, std_supervisorfeedback
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`;
 

        const values = [
            nextRoll, std_Adm_date, std_name, std_fname, std_fphone, std_em_phone, std_foccupation, std_fcurrentaddress, std_gd_name, std_gd_cnic, std_gd_phone,
            std_gd_emphone, std_gd_occupation, std_gd_currentaddress, std_class, std_status, std_age, std_resident,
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


export async function DELETE(request) {
    try {
        const db = await createConnection();
        const body = await request.json();

        const { roll_number } = body;

        if (!roll_number) {
            return NextResponse.json({ success: false, error: 'roll_number is required to delete a record' });
        }

        const sql = 'DELETE FROM hifzstd WHERE roll_number = ?';
        const [result] = await db.execute(sql, [roll_number]);

        if (result.affectedRows === 0) {
            return NextResponse.json({ success: false, error: 'No record found with the given roll_number' });
        }

        return NextResponse.json({ success: true, affectedRows: result.affectedRows, roll_number });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ success: false, error: error.message });
    }
}


export async function PUT(request) {
    try {
        const db = await createConnection();
        const body = await request.json();

        const {
            roll_number, // Required for identifying which record to update
            // std_Adm_date,
            std_name,
            std_fname,
            std_fphone,
            // std_em_phone,
            // std_foccupation,
            // std_fcurrentaddress,
            // std_gd_name,
            // std_gd_cnic,
            // std_gd_phone,
            // std_gd_emphone,
            // std_gd_occupation,
            // std_gd_currentaddress,
            std_class,
            // std_status,
            std_age,
            // std_resident,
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

        if (!roll_number) {
            return NextResponse.json({ success: false, error: 'roll_number is required for update' });
        }

        const sql = `
          UPDATE hifzstd SET
            std_name = ?,
            std_fname = ?,
            std_fphone = ?,
            std_class = ?,
            std_age = ?,
            std_tutorname = ?,
            std_sponser = ?,
            std_flom = ?,
            std_floj = ?,
            std_flov = ?,
            std_llom = ?,
            std_lloj = ?,
            std_llov = ?,
            std_daysofeducation = ?,
            std_daysofleave = ?,
            std_dayofabsence = ?,
            std_absenceoflesson = ?,
            std_puntualstatus = ?,
            std_condofoutfit = ?,
            std_tutorfeedback = ?,
            std_supervisorfeedback = ?
          WHERE roll_number = ?
        `;

        const values = [
            // std_Adm_date,
            std_name,
            std_fname,
            std_fphone,
            // std_em_phone,
            // std_foccupation,
            // std_fcurrentaddress,
            // std_gd_name,
            // std_gd_cnic,
            // std_gd_phone,
            // std_gd_emphone,
            // std_gd_occupation,
            // std_gd_currentaddress,
            std_class,
            // std_status,
            std_age,
            // std_resident,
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
            std_supervisorfeedback,
            roll_number // for WHERE clause
        ];

        const [result] = await db.execute(sql, values);

        if (result.affectedRows === 0) {
            return NextResponse.json({ success: false, error: 'No record found with the given roll_number' });
        }

        return NextResponse.json({ success: true, affectedRows: result.affectedRows, roll_number });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ success: false, error: error.message });
    }
}



