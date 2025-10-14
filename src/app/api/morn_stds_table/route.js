import { createConnection } from "../../../../lib/db.js"
import { NextResponse } from "next/server"
import { writeFile } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

export async function GET(request) {
  try {
    const db = await createConnection();

    // Get query parameters from the URL
    const url = new URL(request.url);
    const classFilter = url.searchParams.get('class');
    const residentFilter = url.searchParams.get('resident');
    const yearFilter = url.searchParams.get('year');

    // Start building the SQL query
    let sql = "SELECT * FROM morningstd WHERE 1"; // "WHERE 1" is a placeholder to append conditions later

    const queryParams = [];

    // Add filter conditions based on parameters
    if (classFilter) {
      sql += " AND std_class = ?";
      queryParams.push(classFilter);
    }

    if (residentFilter) {
      sql += " AND std_resident = ?";
      queryParams.push(residentFilter);
    }

    if (yearFilter) {
      const startDate = `${yearFilter}-01-01`;
      const endDate = `${parseInt(yearFilter) + 1}-01-01`;  // Next year to filter by 'year'
      sql += " AND std_Adm_date BETWEEN ? AND ?";
      queryParams.push(startDate, endDate);
    }

    // Execute the query with dynamic filters
    const [posts] = await db.query(sql, queryParams);

    return NextResponse.json({ data: posts });

  } catch (error) {
    console.log(error);
    return NextResponse.json({ error: error.message });
  }
}

export async function POST(request) {
  try {
    const db = await createConnection();
    const formData = await request.formData();

    // Get latest roll number
    const [rollRows] = await db.execute('SELECT MAX(roll_number) AS lastRoll FROM morningstd');
    const lastRoll = rollRows[0]?.lastRoll || 0;
    const nextRoll = lastRoll + 1;

    // Helper function to get field values safely
    const get = (key) => formData.get(key) ?? '';

    // Handle std_picture upload
    let picturePath = '';
    const file = formData.get('std_picture');

    if (file && typeof file === 'object' && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const fileName = `${randomUUID()}_${file.name}`;
      const uploadDir = path.join(process.cwd(), 'public', 'uploads');

      // Save file to /public/uploads
      await writeFile(path.join(uploadDir, fileName), buffer);
      picturePath = `/uploads/${fileName}`;
    }

    // Build SQL and values
    const sql = `
      INSERT INTO morningstd (
        roll_number, std_Adm_date, std_name, std_fname, std_fphone, std_em_phone, std_foccupation,
        std_fcurrentaddress, std_gd_name, std_gd_cnic, std_gd_phone, std_gd_emphone,
        std_gd_occupation, std_gd_currentaddress, std_class, std_status, std_age, std_resident,
        std_tutorname, std_sponser, 
        std_picture
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
    // std_flom, std_floj, std_flov,std_llom, std_lloj, std_llov,
    // std_daysofeducation, std_daysofleave,
    // std_dayofabsence, std_absenceoflesson, std_puntualstatus, std_condofoutfit,
    // std_tutorfeedback, std_supervisorfeedback,

    const values = [
      nextRoll,
      get('std_Adm_date'),
      get('std_name'),
      get('std_fname'),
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
      get('std_class'),
      get('std_status'),
      get('std_age'),
      get('std_resident'),
      get('std_tutorname'),
      get('std_sponser'),

      // get('std_flom'),
      // get('std_floj'),
      // get('std_flov'),
      // get('std_llom'),
      // get('std_lloj'),
      // get('std_llov'),

      // get('std_daysofeducation'),
      // get('std_daysofleave'),
      // get('std_dayofabsence'),
      // get('std_absenceoflesson'),
      // get('std_puntualstatus'),
      // get('std_condofoutfit'),
      // get('std_tutorfeedback'),
      // get('std_supervisorfeedback'),
      picturePath // 👈 Save picture path in DB
    ];

    const [result] = await db.execute(sql, values);

    return NextResponse.json({
      success: true,
      insertId: result.insertId,
      roll_number: nextRoll
    });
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

    const sql = 'DELETE FROM morningstd WHERE roll_number = ?';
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
      std_sponser
      // std_flom,
      // std_floj,
      // std_flov,
      // std_llom,
      // std_lloj,
      // std_llov,
      // std_daysofeducation,
      // std_daysofleave,
      // std_dayofabsence,
      // std_absenceoflesson,
      // std_puntualstatus,
      // std_condofoutfit,
      // std_tutorfeedback,
      // std_supervisorfeedback
    } = body;

    if (!roll_number) {
      return NextResponse.json({ success: false, error: 'roll_number is required for update' });
    }

    const sql = `
          UPDATE morningstd SET
            std_name = ?,
            std_fname = ?,
            std_fphone = ?,
            std_class = ?,
            std_age = ?,
            std_tutorname = ?,
            std_sponser = ?
        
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
      // std_flom,
      // std_floj,
      // std_flov,
      // std_llom,
      // std_lloj,
      // std_llov,
      // std_daysofeducation,
      // std_daysofleave,
      // std_dayofabsence,
      // std_absenceoflesson,
      // std_puntualstatus,
      // std_condofoutfit,
      // std_tutorfeedback,
      // std_supervisorfeedback,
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



