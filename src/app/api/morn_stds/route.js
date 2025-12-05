import { createConnection } from "../../../../lib/db.js"
import { NextResponse } from "next/server"
import { writeFile } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
const fs = require('fs');
// export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const db = await createConnection();

    // Get query parameters from the URL
    const url = new URL(request.url);
    const classFilter = url.searchParams.get('class');
    const residentFilter = url.searchParams.get('resident');
    const yearFilter = url.searchParams.get('year');

    console.log("classFilter--->", classFilter)
    console.log("residentFilter--->", residentFilter)
    console.log("yearFilter--->", yearFilter)

    // Start building the SQL query with JOIN
    let sql = `SELECT * FROM morningstd2 m WHERE 1=1`;  // Start with WHERE 1=1

    const queryParams = [];

    // Add filter conditions based on parameters
    if (classFilter) {
      sql += " AND m.std_class = ?";
      queryParams.push(classFilter);
    }

    if (residentFilter) {
      sql += " AND m.std_resident = ?";
      queryParams.push(residentFilter);
    }

    if (yearFilter) {
      const startDate = `${yearFilter}-01-01`;
      const endDate = `${parseInt(yearFilter) + 1}-01-01`;
      sql += " AND m.std_Adm_date BETWEEN ? AND ?";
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
    // const [rollRows] = await db.execute('SELECT MAX(roll_number) AS lastRoll FROM morningstd');
    // const lastRoll = rollRows[0]?.lastRoll || 0;
    // const nextRoll = lastRoll + 1;


    //New Roll number code
    const [rollRows] = await db.execute('SELECT MAX(roll_number) AS lastRoll FROM morningstd2');
    let lastRoll = rollRows[0]?.lastRoll || "JAM-M-0000"; // Default to "JAM-H-0000" if no roll number is found

    // Extract the numeric part of the roll number
    const rollNumberMatch = lastRoll.match(/\d+$/); // Matches the last digits
    let numericPart = rollNumberMatch ? parseInt(rollNumberMatch[0], 10) : 0;

    // Increment the numeric part
    let nextRoll = numericPart + 1;

    // Format the next roll number
    nextRoll = `JAM-M-${nextRoll.toString().padStart(4, '0')}`; // Format to "JAM-H-0001", "JAM-H-0002", etc.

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

    // Build SQL and values for morningstd table
    const sql = `
      INSERT INTO morningstd2 (
        roll_number, std_Adm_date, std_name, std_fname, std_fcnic, std_fphone, std_em_phone, std_foccupation,
        std_fcurrentaddress, std_gd_name, std_gd_cnic, std_gd_phone, std_gd_emphone,
        std_gd_occupation, std_gd_currentaddress, std_class, std_status, std_age, std_resident,
        std_tutorname, std_sponser, std_picture
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
      get('std_class'),
      get('std_status'),
      get('std_age'),
      get('std_resident'),
      get('std_tutorname'),
      get('std_sponser'),
      picturePath // Save picture path in DB
    ];

    // Insert user into morningstd table
    const [result] = await db.execute(sql, values);

    // Define the SQL queries for oulastd_m1 and saniastd_m2
    const insertoulastd_m1Sql = `
      INSERT INTO oulastd_m1 (roll_number, subj1, subj2, subj3, subj4, subj5, subj6, subj7, subj8)
      VALUES (?, 0, 0, 0, 0, 0, 0, 0, 0)
    `;
    const insertsaniastd_m2Sql = `
      INSERT INTO saniastd_m2 (roll_number, subj1, subj2, subj3, subj4, subj5)
      VALUES (?, 0, 0, 0, 0, 0)
    `;
    const insertsalisastd_m3Sql = `
      INSERT INTO salisastd_m3 (roll_number, subj1, subj2, subj3, subj4, subj5)
      VALUES (?, 0, 0, 0, 0, 0)
    `;
    const insertrabiastd_m4Sql = `
      INSERT INTO rabiastd_m4 (roll_number, subj1, subj2, subj3, subj4, subj5)
      VALUES (?, 0, 0, 0, 0, 0)
    `;
    const insertkhamisastd_m5Sql = `
      INSERT INTO khamisastd_m5 (roll_number, subj1, subj2, subj3, subj4, subj5)
      VALUES (?, 0, 0, 0, 0, 0)
    `;
    const insertsadisastd_m6Sql = `
      INSERT INTO sadisastd_m6 (roll_number, subj1, subj2, subj3, subj4, subj5)
      VALUES (?, 0, 0, 0, 0, 0)
    `;
    const insertsabiastd_m7Sql = `
      INSERT INTO sabiastd_m7 (roll_number, subj1, subj2, subj3, subj4, subj5)
      VALUES (?, 0, 0, 0, 0, 0)
    `;
    const insertdorahstd_m8Sql = `
      INSERT INTO dorahstd_m8 (roll_number, subj1, subj2, subj3, subj4, subj5)
      VALUES (?, 0, 0, 0, 0, 0)
    `;

    // Check the std_class and execute the corresponding SQL query
    if (get('std_class') === 'Oula') {
      await db.execute(insertoulastd_m1Sql, [nextRoll]);
    }
    else if (get('std_class') === 'Sania') {
      await db.execute(insertsaniastd_m2Sql, [nextRoll]);
    }
    else if (get('std_class') === 'Salisa') {
      await db.execute(insertsalisastd_m3Sql, [nextRoll]);
    }
    else if (get('std_class') === 'Rabia') {
      await db.execute(insertrabiastd_m4Sql, [nextRoll]);
    }
    else if (get('std_class') === 'Khamisa') {
      await db.execute(insertkhamisastd_m5Sql, [nextRoll]);
    }
    else if (get('std_class') === 'Sadisa') {
      await db.execute(insertsadisastd_m6Sql, [nextRoll]);
    }
    else if (get('std_class') === 'Sabia') {
      await db.execute(insertsabiastd_m7Sql, [nextRoll]);
    }
    else if (get('std_class') === 'Dorah') {
      await db.execute(insertdorahstd_m8Sql, [nextRoll]);
    }
    else {
      return NextResponse.json({ success: false, error: 'Invalid class' });
    }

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

    const sql = 'DELETE FROM morningstd2 WHERE roll_number = ?';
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
    const contentType = request.headers.get('content-type') || '';
    let payload = {};
    let incomingFile = null;

    if (contentType.includes('multipart/form-data')) {
      // Handle form-data (supports file upload)
      const formData = await request.formData();
      const get = (k) => formData.get(k) ?? '';

      // Required key
      const roll_number = get('roll_number')?.toString();
      if (!roll_number) {
        return NextResponse.json({ success: false, error: 'roll_number is required for update' });
      }

      payload = {
        roll_number,
        std_name: get('std_name'),
        std_fname: get('std_fname'),
        std_fphone: get('std_fphone'),
        std_class: get('std_class'),
        std_age: get('std_age'),
        std_tutorname: get('std_tutorname'),
        std_sponser: get('std_sponser'),
      };

      // std_picture can be file or a string URL in form-data
      const maybeFile = formData.get('std_picture');
      if (maybeFile && typeof maybeFile === 'object' && 'arrayBuffer' in maybeFile) {
        incomingFile = maybeFile; // it's a File
      } else if (typeof maybeFile === 'string' && maybeFile.trim()) {
        payload.std_picture = maybeFile.trim(); // direct URL
      }
    } else {
      // Handle JSON body
      payload = await request.json();
      if (!payload.roll_number) {
        return NextResponse.json({ success: false, error: 'roll_number is required for update' });
      }
    }

    const roll_number = payload.roll_number;

    // If file uploaded, save it
    let newPicturePath;
    if (incomingFile && incomingFile.size > 0) {
      const buffer = Buffer.from(await incomingFile.arrayBuffer());
      const fileName = `${randomUUID()}_${incomingFile.name}`;
      const uploadDir = path.join(process.cwd(), 'public', 'uploads');
      await fs.promises.mkdir(uploadDir, { recursive: true });  // Ensure the upload directory exists
      await writeFile(path.join(uploadDir, fileName), buffer);  // Save the file
      newPicturePath = `/uploads/${fileName}`;
      payload.std_picture = newPicturePath;
    }

    // Update database with the new picture path
    let oldPicturePath = null;
    if (typeof payload.std_picture === 'string') {
      const [rows] = await db.execute(
        'SELECT std_picture FROM morningstd2 WHERE roll_number = ? LIMIT 1',
        [roll_number]
      );
      if (Array.isArray(rows) && rows.length > 0) {
        oldPicturePath = rows[0].std_picture || null;
      }
    }

    // Build dynamic update query
    const allowedFields = [
      'std_name', 'std_fname', 'std_fphone', 'std_class', 'std_age', 'std_tutorname', 'std_sponser', 'std_picture'
    ];

    const setClauses = [];
    const values = [];

    for (const key of allowedFields) {
      if (payload[key] !== undefined && payload[key] !== null && payload[key] !== '') {
        setClauses.push(`${key} = ?`);
        values.push(payload[key]);
      }
    }

    if (setClauses.length === 0) {
      return NextResponse.json({ success: false, error: 'No updatable fields provided' });
    }

    const sql = `UPDATE morningstd2 SET ${setClauses.join(', ')} WHERE roll_number = ?`;
    values.push(roll_number);

    const [result] = await db.execute(sql, values);

    if (!result || result.affectedRows === 0) {
      // Cleanup new file if created but no row updated (avoid orphan)
      if (newPicturePath) {
        try { await fs.promises.unlink(path.join(process.cwd(), 'public', newPicturePath)); } catch { }
      }
      return NextResponse.json({ success: false, error: 'No record found with the given roll_number' });
    }

    // Delete old file if replaced
    if (oldPicturePath && payload.std_picture && oldPicturePath !== payload.std_picture) {
      if (typeof oldPicturePath === 'string' && oldPicturePath.startsWith('/uploads/')) {
        const fullOldPath = path.join(process.cwd(), 'public', oldPicturePath);
        fs.promises.unlink(fullOldPath).catch(() => { });
      }
    }

    return NextResponse.json({
      success: true,
      affectedRows: result.affectedRows,
      roll_number,
      std_picture: payload.std_picture ?? null
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message });
  }
}




