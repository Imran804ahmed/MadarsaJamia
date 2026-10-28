import { createConnection } from "../../../../lib/db.js"
import { NextResponse } from "next/server"
import { writeFile } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import { verifyAdminSession } from "../../../../lib/verifyAdminSession.js"
const fs = require('fs');
// export const dynamic = 'force-dynamic';

export async function GET(request) {
  if (!await verifyAdminSession(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const db = await createConnection();

    // Get query parameters from the URL
    const url = new URL(request.url);
    const classFilter = url.searchParams.get('class');
    const residentFilter = url.searchParams.get('resident');
    const yearFilter = url.searchParams.get('year');
    const idFilter = url.searchParams.get('id');

    console.log("classFilter--->", classFilter)
    console.log("residentFilter--->", residentFilter)
    console.log("yearFilter--->", yearFilter)

    // Start building the SQL query with JOIN
    let sql = `SELECT * FROM eveningstd m WHERE 1=1`;  // Start with WHERE 1=1

    const queryParams = [];

    // Add filter conditions based on parameters
    if (idFilter) {
      sql += " AND m.id = ?";
      queryParams.push(idFilter);
    }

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
  if (!await verifyAdminSession(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const db = await createConnection();
    const formData = await request.formData();

    // Helper function to get field values safely
    const get = (key) => formData.get(key) ?? '';

    // Define starting roll numbers for each class
    const classRollStart = {
      'Darasat': 'JAM-E-0001',
      'Oula': 'JAM-E-1001',
      'Sania': 'JAM-E-2001',
      'Salisa': 'JAM-E-3001',
      'Rabia': 'JAM-E-4001',
      'Khamisa': 'JAM-E-5001',
      'Sadisa': 'JAM-E-6001',
      'Sabia': 'JAM-E-7001',
      'Dorah': 'JAM-E-8001',
    };

    // Get the std_class from formData
    const stdClass = get('std_class');

    // Check if the std_class exists in the predefined set
    if (!classRollStart[stdClass]) {
      return NextResponse.json({ success: false, error: 'Invalid class' });
    }

    // Handle std_picture upload
    let picturePath = '';
    const file = formData.get('std_picture');
    if (file && typeof file === 'object' && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const fileName = `${randomUUID()}_${file.name}`;
      const uploadDir = path.join(process.cwd(), 'public', 'uploads');
      await writeFile(path.join(uploadDir, fileName), buffer);
      picturePath = `/uploads/${fileName}`;
    }

    // Logic for getting the last roll number and incrementing it based on the std_class
    let nextRoll = classRollStart[stdClass];

    const [rows] = await db.execute(`
      SELECT roll_number FROM eveningstd WHERE std_class = ? ORDER BY roll_number DESC LIMIT 1
    `, [stdClass]);

    if (rows.length > 0) {
      const lastRollNumber = rows[0].roll_number;
      const rollNumberSuffix = parseInt(lastRollNumber.split('-')[2], 10);
      nextRoll = `JAM-E-${String(rollNumberSuffix + 1).padStart(4, '0')}`;
    }

    // Build SQL and values for evening table
    const sql = `
      INSERT INTO eveningstd (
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
      stdClass, // std_class from form data
      get('std_status'),
      get('std_age'),
      get('std_resident'),
      get('std_tutorname'),
      get('std_sponser'),
      picturePath // Save picture path in DB
    ];

    // Insert user into evening table
    const [result] = await db.execute(sql, values);

    // Define the SQL queries for each class table
    const insertClassTableSql = {
      'Darasat': `INSERT INTO darasatstd_e0 (roll_number, subj1, subj2, subj3, subj4, subj5, subj6, subj7)
                  VALUES (?, 0, 0, 0, 0, 0, 0, 0)`,
      'Oula': `INSERT INTO oulastd_e1 (roll_number, subj1, subj2, subj3, subj4, subj5, subj6, subj7)
               VALUES (?, 0, 0, 0, 0, 0, 0, 0)`,
      'Sania': `INSERT INTO saniastd_e2 (roll_number, subj1, subj2, subj3, subj4, subj5, subj6, subj7)
                VALUES (?, 0, 0, 0, 0, 0, 0, 0)`,
      'Salisa': `INSERT INTO salisastd_e3 (roll_number, subj1, subj2, subj3, subj4, subj5)
                 VALUES (?, 0, 0, 0, 0, 0)`,
      'Rabia': `INSERT INTO rabiastd_e4 (roll_number, subj1, subj2, subj3, subj4, subj5)
                VALUES (?, 0, 0, 0, 0, 0)`,
      'Khamisa': `INSERT INTO khamisastd_e5 (roll_number, subj1, subj2, subj3, subj4, subj5)
                  VALUES (?, 0, 0, 0, 0, 0)`,
      'Sadisa': `INSERT INTO sadisastd_e6 (roll_number, subj1, subj2, subj3, subj4, subj5)
                 VALUES (?, 0, 0, 0, 0, 0)`,
      'Sabia': `INSERT INTO sabiastd_e7 (roll_number, subj1, subj2, subj3, subj4, subj5)
                VALUES (?, 0, 0, 0, 0, 0)`,
      'Dorah': `INSERT INTO dorahstd_e8 (roll_number, subj1, subj2, subj3, subj4, subj5)
                VALUES (?, 0, 0, 0, 0, 0)`
    };

    // Execute the appropriate SQL query based on the std_class
    await db.execute(insertClassTableSql[stdClass], [nextRoll]);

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
  if (!await verifyAdminSession(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const db = await createConnection();
    const body = await request.json();

    const { roll_number, std_class } = body;
    console.log('std_class--->', std_class);

    if (!roll_number) {
      return NextResponse.json({ success: false, error: 'roll_number is required to delete a record' });
    }

    // First delete from eveningstd
    const sql1 = 'DELETE FROM eveningstd WHERE roll_number = ?';
    const [result1] = await db.execute(sql1, [roll_number]);

    if (result1.affectedRows === 0) {
      return NextResponse.json({ success: false, error: 'No record found in eveningstd with the given roll_number' });
    }

    let table_name;
    // Execute query based on class
    if (std_class === 'Darasat') {
      table_name = 'darasatstd_e0';
    }
    else if (std_class === 'Oula') {
      table_name = 'oulastd_e1';
    }
    else if (std_class === 'Sania') {
      table_name = 'saniastd_e2';
    }
    else if (std_class === 'Salisa') {
      table_name = 'salisastd_e3';
    }
    else if (std_class === 'Rabia') {
      table_name = 'rabiastd_e4';
    }
    else if (std_class === 'Khamisa') {
      table_name = 'khamisastd_e5';
    }
    else if (std_class === 'Sadisa') {
      table_name = 'sadisastd_e6';
    }
    else if (std_class === 'Sabia') {
      table_name = 'sabiastd_e7';
    }
    else if (std_class === 'Dorah') {
      table_name = 'dorahstd_e8';
    }
    else {
      return NextResponse.json({ success: false, error: 'Invalid class' });
    }

    // Then delete from oulastd_e1
    const sql2 = `DELETE FROM ${table_name} WHERE roll_number = ?`;
    const [result2] = await db.execute(sql2, [roll_number]);

    if (result2.affectedRows === 0) {
      return NextResponse.json({ success: false, error: `No record found in ${std_class} with the given roll_number` });
    }

    return NextResponse.json({ success: true, affectedRows: result1.affectedRows + result2.affectedRows, roll_number });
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
        std_Issue_date: get('std_Issue_date'),
        std_Exp_date: get('std_Exp_date'),
        std_name: get('std_name'),
        std_name_urdu: get('std_name_urdu'),
        std_fname_urdu: get('std_fname_urdu'),
        std_Address_urdu: get('std_Address_urdu'),
        std_fname: get('std_fname'),
        std_fphone: get('std_fphone'),
        std_class: get('std_class'),
        std_age: get('std_age'),
        std_resident: get('std_resident'),
        std_fcnic: get('std_fcnic'),
        std_foccupation: get('std_foccupation'),
        std_fcurrentaddress: get('std_fcurrentaddress'),
        std_tutorname: get('std_tutorname'),
        std_tutorfeedback: get('std_tutorfeedback'),
        std_sponser: get('std_sponser'),
        std_class_urdu: get('std_class_urdu'),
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
        'SELECT std_picture FROM eveningstd WHERE roll_number = ? LIMIT 1',
        [roll_number]
      );
      if (Array.isArray(rows) && rows.length > 0) {
        oldPicturePath = rows[0].std_picture || null;
      }
    }

    // Build dynamic update query
    const allowedFields = [
      'std_Issue_date', 'std_Exp_date', 'std_name', 'std_name_urdu', 'std_fname_urdu', 'std_Address_urdu', 'std_fname', 'std_fphone', 'std_class', 'std_age', 'std_resident', 'std_fcnic', 'std_foccupation', 'std_fcurrentaddress', 'std_tutorname', 'std_tutorfeedback', 'std_sponser', 'std_class_urdu', 'std_picture'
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

    const sql = `UPDATE eveningstd SET ${setClauses.join(', ')} WHERE roll_number = ?`;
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




