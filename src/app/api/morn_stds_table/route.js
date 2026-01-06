import { createConnection } from "../../../../lib/db.js"
import { NextResponse } from "next/server"

export async function GET(request) {
  try {
    const db = await createConnection();

    // Get URL query params
    const { searchParams } = new URL(request.url);
    const std_class = searchParams.get("std_class");
    const roll_number = searchParams.get("roll_number");

    if (!roll_number) {
      return NextResponse.json({
        success: false,
        error: "roll_number is required"
      });
    }

    let result;

    // Execute query based on class
    if (std_class === 'Oula') {
      result = 'oulastd_m1'
    }
    else if (std_class === 'Sania') {
      result = 'saniastd_m2'
    }
    else if (std_class === 'Salisa') {
      result = 'salisastd_m3'
    }
    else if (std_class === 'Rabia') {
      result = 'rabiastd_m4'
    }
    else if (std_class === 'Khamisa') {
      result = 'khamisastd_m5'
    }
    else if (std_class === 'Sadisa') {
      result = 'sadisastd_m6'
    }
    else if (std_class === 'Sabia') {
      result = 'sabiastd_m7'
    }
    else if (std_class === 'Dorah') {
      result = 'dorahstd_m8'
    }
    else {
      return NextResponse.json({ success: false, error: 'Invalid class' });
    }

    const sql = `
      SELECT * FROM ${result}
      WHERE roll_number = ?
      LIMIT 1
    `;

    const [rows] = await db.execute(sql, [roll_number]);

    if (rows.length === 0) {
      return NextResponse.json({
        success: false,
        message: "Student not found"
      });
    }

    return NextResponse.json({
      success: true,
      data: rows[0]
    });

  } catch (error) {
    console.error("Error fetching data:", error);
    return NextResponse.json({
      success: false,
      error: "Failed to fetch data"
    });
  }
}


export async function PUT(request) {
  try {
    const db = await createConnection();
    const body = await request.json();

    // Log the received body to verify it's coming through correctly
    console.log("Received Body:", body);

    const {
      roll_number,
      std_class,
      subj1,
      subj2,
      subj3,
      subj4,
      subj5,
      subj6,
      subj7,
      subj8,
    } = body;

    if (!roll_number) {
      return NextResponse.json({ success: false, error: 'roll_number is required for update' });
    }

    const sql_oulastd_m1 = `UPDATE oulastd_m1 SET subj1 = ?, subj2 = ?, subj3 = ?, subj4 = ?, subj5 = ?, subj6 = ?, subj7 = ? WHERE roll_number = ?`;
    const sql_saniastd_m2 = `UPDATE saniastd_m2 SET subj1 = ?, subj2 = ?, subj3 = ?, subj4 = ?, subj5 = ?, subj6 = ?, subj7 = ? WHERE roll_number = ?`;
    const sql_salisastd_m3 = `UPDATE salisastd_m3 SET subj1 = ?, subj2 = ?, subj3 = ?, subj4 = ?, subj5 = ?, subj6 = ?, subj7 = ? WHERE roll_number = ?`;
    const sql_rabiastd_m4 = `UPDATE rabiastd_m4 SET subj1 = ?, subj2 = ?, subj3 = ?, subj4 = ?, subj5 = ?, subj6 = ?, subj7 = ? WHERE roll_number = ?`;
    const sql_khamisastd_m5 = `UPDATE khamisastd_m5 SET subj1 = ?, subj2 = ?, subj3 = ?, subj4 = ?, subj5 = ?, subj6 = ?, subj7 = ? WHERE roll_number = ?`;
    const sql_sadisastd_m6 = `UPDATE sadisastd_m6 SET subj1 = ?, subj2 = ?, subj3 = ?, subj4 = ?, subj5 = ?, subj6 = ?, subj7 = ? WHERE roll_number = ?`;
    const sql_sabiastd_m7 = `UPDATE sabiastd_m7 SET subj1 = ?, subj2 = ?, subj3 = ?, subj4 = ?, subj5 = ?, subj6 = ?, subj7 = ? WHERE roll_number = ?`;
    const sql_dorahstd_m8 = `UPDATE dorahstd_m8 SET subj1 = ?, subj2 = ?, subj3 = ?, subj4 = ?, subj5 = ?, subj6 = ?, subj7 = ?, subj8 = ? WHERE roll_number = ?`;

    const values_oulastd_m1 = [subj1, subj2, subj3, subj4, subj5, subj6, subj7, roll_number];
    const values_saniastd_m2 = [subj1, subj2, subj3, subj4, subj5, subj6, subj7, roll_number];
    const values_salisastd_m3 = [subj1, subj2, subj3, subj4, subj5, subj6, subj7, roll_number];
    const values_rabiastd_m4 = [subj1, subj2, subj3, subj4, subj5, subj6, subj7, roll_number];
    const values_khamisastd_m5 = [subj1, subj2, subj3, subj4, subj5, subj6, subj7, roll_number];
    const values_sadisastd_m6 = [subj1, subj2, subj3, subj4, subj5, subj6, subj7, roll_number];
    const values_sabiastd_m7 = [subj1, subj2, subj3, subj4, subj5, subj6, subj7, roll_number];
    const values_dorahstd_m8 = [subj1, subj2, subj3, subj4, subj5, subj6, subj7, subj8, roll_number];

    let result;

    // Execute query based on class
    if (std_class === 'Oula') {
      result = await db.execute(sql_oulastd_m1, values_oulastd_m1);
    }
    else if (std_class === 'Sania') {
      result = await db.execute(sql_saniastd_m2, values_saniastd_m2);
    }
    else if (std_class === 'Salisa') {
      result = await db.execute(sql_salisastd_m3, values_salisastd_m3);
    }
    else if (std_class === 'Rabia') {
      result = await db.execute(sql_rabiastd_m4, values_rabiastd_m4);
    }
    else if (std_class === 'Khamisa') {
      result = await db.execute(sql_khamisastd_m5, values_khamisastd_m5);
    }
    else if (std_class === 'Sadisa') {
      result = await db.execute(sql_sadisastd_m6, values_sadisastd_m6);
    }
    else if (std_class === 'Sabia') {
      result = await db.execute(sql_sabiastd_m7, values_sabiastd_m7);
    }
    else if (std_class === 'Dorah') {
      result = await db.execute(sql_dorahstd_m8, values_dorahstd_m8);
    }
    else {
      return NextResponse.json({ success: false, error: 'Invalid class' });
    }

    // Check if the update was successful
    if (result.affectedRows === 0) {
      return NextResponse.json({ success: false, error: 'No record found with the given roll_number' });
    }

    // Ensure the response is properly formatted as a JSON object
    return NextResponse.json({
      success: true,
      affectedRows: result.affectedRows,
      sentBody: body // returning the same object back
    });

  } catch (error) {
    console.error('API Error:', error);  // Improved error logging
    return NextResponse.json({
      success: false,
      error: error.message
    });
  }
}




