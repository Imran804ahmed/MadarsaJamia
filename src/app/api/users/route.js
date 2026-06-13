import { createConnection } from "../../../../lib/db.js"
import { NextResponse } from "next/server"
import { writeFile } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import { verifyAdminSession } from "../../../../lib/verifyAdminSession.js"

const fs = require('fs');
export const dynamic = 'force-dynamic';

export async function GET(request) {
  if (!await verifyAdminSession(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const db = await createConnection(); // Use connection pool
    const url = new URL(request.url);

    // Extract the query parameters
    const residentFilter = url.searchParams.get("resident"); // e.g. "Hostel", "Day"
    const yearFilter = url.searchParams.get("year");         // e.g. "2024"
    // const byRollno = url.searchParams.get("byrollno");         // e.g. "2024"
    // const byName = url.searchParams.get("byName");         // e.g. "2024"

    // console.log('byName---->', byName);  // Log for debugging purposes

    let sql = `SELECT * FROM hifzstd WHERE 1`;  // Base query
    const params = [];

    // Apply optional filtering for resident type
    if (residentFilter && residentFilter.toLowerCase() !== "all") {
      sql += " AND std_resident = ?"; // Filter by resident type
      params.push(residentFilter);
    }

    // Filter by roll number if provided
    // if (byRollno) {
    //   sql += " AND roll_number = ?";  // Filter by roll number
    //   params.push(byRollno);
    // }

    // // Filter by name if provided
    // if (byName) {
    //   sql += " AND std_name = ?";  // Filter by roll number
    //   params.push(byName);
    // }

    // Filter by year if provided
    if (yearFilter) {
      const y = parseInt(yearFilter, 10);
      if (!Number.isNaN(y)) {
        const start = `${y}-01-01`;  // Start date of the year
        const end = `${y + 1}-01-01`;  // Start date of the next year
        sql += " AND std_Adm_date >= ? AND std_Adm_date < ?"; // Filter by admission date
        params.push(start, end);
      }
    }

    // Execute the query with parameters
    const [rows] = await db.query(sql, params);
    return NextResponse.json({ data: rows });  // Return the result as JSON
  } catch (error) {
    console.error(error);  // Log the error for debugging
    return NextResponse.json({ error: error.message }, { status: 500 });  // Return the error message in JSON
  }
}


export async function POST(request) {
  if (!await verifyAdminSession(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const db = await createConnection(); // Use connection pool
    const formData = await request.formData();

    const [rollRows] = await db.execute('SELECT MAX(roll_number) AS lastRoll FROM hifzstd');
    let lastRoll = rollRows[0]?.lastRoll || "JAM-H-0000";

    // Extract numeric part and increment
    const rollNumberMatch = lastRoll.match(/\d+$/);
    let numericPart = rollNumberMatch ? parseInt(rollNumberMatch[0], 10) : 0;
    let nextRoll = `JAM-H-${(numericPart + 1).toString().padStart(4, '0')}`;

    const get = (key) => formData.get(key) ?? '';

    // Handle file upload
    let picturePath = '';
    const file = formData.get('std_picture');
    if (file && typeof file === 'object' && file.size > 0) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const fileName = `${randomUUID()}_${file.name}`;
      const uploadDir = path.join(process.cwd(), 'public', 'uploads');
      await writeFile(path.join(uploadDir, fileName), buffer);
      picturePath = `/uploads/${fileName}`;
    }

    // Build SQL statement
    const sql = `
      INSERT INTO hifzstd (
        roll_number, std_Adm_date, std_name, std_fname, std_fcnic, std_fphone, std_em_phone, std_foccupation,
        std_fcurrentaddress, std_gd_name, std_gd_cnic, std_gd_phone, std_gd_emphone,
        std_gd_occupation, std_gd_currentaddress, std_class, std_status, std_age, std_resident,
        std_tutorname, std_sponser, std_flom, std_floj, std_flov,
        std_llom, std_lloj, std_llov, std_daysofeducation, std_daysofleave,
        std_dayofabsence, std_absenceoflesson, std_puntualstatus, std_condofoutfit,
        std_tutorfeedback, std_supervisorfeedback, std_picture
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      nextRoll, get('std_Adm_date'), get('std_name'), get('std_fname'), get('std_fcnic'), get('std_fphone'),
      get('std_em_phone'), get('std_foccupation'), get('std_fcurrentaddress'), get('std_gd_name'),
      get('std_gd_cnic'), get('std_gd_phone'), get('std_gd_emphone'), get('std_gd_occupation'),
      get('std_gd_currentaddress'), get('std_class'), get('std_status'), get('std_age'), get('std_resident'),
      get('std_tutorname'), get('std_sponser'), get('std_flom'), get('std_floj'), get('std_flov'),
      get('std_llom'), get('std_lloj'), get('std_llov'), get('std_daysofeducation'), get('std_daysofleave'),
      get('std_dayofabsence'), get('std_absenceoflesson'), get('std_puntualstatus'), get('std_condofoutfit'),
      get('std_tutorfeedback'), get('std_supervisorfeedback'), picturePath
    ];

    const [result] = await db.execute(sql, values);

    return NextResponse.json({
      success: true,
      insertId: result.insertId,
      roll_number: nextRoll,
      oldRoll_number: lastRoll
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
    const db = await createConnection(); // Use connection pool
    const body = await request.json();

    const { roll_number } = body;

    if (!roll_number) {
      return NextResponse.json({ success: false, error: 'roll_number is required to delete a record' });
    }

    // Check if the record exists before attempting to delete
    const [existingRows] = await db.execute('SELECT std_picture FROM hifzstd WHERE roll_number = ? LIMIT 1', [roll_number]);

    if (existingRows.length === 0) {
      return NextResponse.json({ success: false, error: 'No record found with the given roll_number' });
    }

    // If there's a picture, remove it from the filesystem
    const picturePath = existingRows[0].std_picture;
    if (picturePath && picturePath.startsWith('/uploads/')) {
      const fullPath = path.join(process.cwd(), 'public', picturePath);
      try {
        await fs.promises.unlink(fullPath); // Delete the old picture
      } catch (err) {
        console.error('Error deleting picture file:', err);
      }
    }

    // Delete the record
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
  if (!await verifyAdminSession(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const db = await createConnection(); // Use connection pool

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

      // Create a new Date object in the Pakistan time zone (Asia/Karachi)
      const pakistanTime = new Date().toLocaleString("en-US", { timeZone: "Asia/Karachi" });

      // Convert it to a Date object
      const dateInPakistan = new Date(pakistanTime);

      // Format the date to 'YYYY-MM-DD HH:MM:SS' for MySQL
      const formattedDate = dateInPakistan.toISOString().slice(0, 19).replace("T", " ");

      console.log("formattedDate--->", formattedDate);

      payload = {
        roll_number,
        std_lastupdate: formattedDate,
        std_Issue_date: get('std_Issue_date'),
        std_Exp_date: get('std_Exp_date'),
        std_name: get('std_name'),
        std_name_urdu: get('std_name_urdu'),
        std_fname_urdu: get('std_fname_urdu'),
        std_Address_urdu: get('std_Address_urdu'),
        std_fname: get('std_fname'),
        std_fphone: get('std_fphone'),
        std_em_phone: get('std_em_phone'),
        std_class: get('std_class'),
        std_age: get('std_age'),
        std_resident: get('std_resident'),
        std_fcnic: get('std_fcnic'),
        std_foccupation: get('std_foccupation'),
        std_fcurrentaddress: get('std_fcurrentaddress'),
        std_tutorname: get('std_tutorname'),
        std_sponser: get('std_sponser'),
        std_flom: get('std_flom'),
        std_floj: get('std_floj'),
        std_flov: get('std_flov'),
        std_llom: get('std_llom'),
        std_lloj: get('std_lloj'),
        std_llov: get('std_llov'),
        std_daysofeducation: get('std_daysofeducation'),
        std_daysofleave: get('std_daysofleave'),
        std_dayofabsence: get('std_dayofabsence'),
        std_absenceoflesson: get('std_absenceoflesson'),
        std_puntualstatus: get('std_puntualstatus'),
        std_condofoutfit: get('std_condofoutfit'),
        std_tutorfeedback: get('std_tutorfeedback'),
        std_supervisorfeedback: get('std_supervisorfeedback'),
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
        'SELECT std_picture FROM hifzstd WHERE roll_number = ? LIMIT 1',
        [roll_number]
      );
      if (Array.isArray(rows) && rows.length > 0) {
        oldPicturePath = rows[0].std_picture || null;
      }
    }

    // Build dynamic update query
    const allowedFields = [
      'std_lastupdate', 'std_Issue_date', 'std_Exp_date', 'std_name', 'std_name_urdu', 'std_fname_urdu', 'std_Address_urdu', 'std_fname', 'std_fphone', 'std_em_phone', 'std_class', 'std_age', 'std_resident', 'std_fcnic', 'std_foccupation', 'std_fcurrentaddress', 'std_tutorname', 'std_sponser',
      'std_flom', 'std_floj', 'std_flov', 'std_llom', 'std_lloj', 'std_llov',
      'std_daysofeducation', 'std_daysofleave', 'std_dayofabsence', 'std_absenceoflesson',
      'std_puntualstatus', 'std_condofoutfit', 'std_tutorfeedback', 'std_supervisorfeedback',
      'std_picture'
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

    const sql = `UPDATE hifzstd SET ${setClauses.join(', ')} WHERE roll_number = ?`;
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
      std_Issue_date: payload.std_Issue_date ?? null,
      std_Exp_date: payload.std_Exp_date ?? null
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message });
  }
}



