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
      result = 'oulastd'
    } else if (std_class === 'Sania') {
      result = 'saniastd'
    } else if (std_class === 'Salisa') {
      result = 'salisastd'
    } else {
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

    const sql_oulastd = `UPDATE oulastd SET subj1 = ?, subj2 = ?, subj3 = ?, subj4 = ?, subj5 = ?, subj6 = ?, subj7 = ?, subj8 = ? WHERE roll_number = ?`;
    const sql_saniastd = `UPDATE saniastd SET subj1 = ?, subj2 = ?, subj3 = ?, subj4 = ?, subj5 = ? WHERE roll_number = ?`;
    const sql_Salisa = `UPDATE Salisastd SET subj1 = ?, subj2 = ?, subj3 = ?, subj4 = ?, subj5 = ? WHERE roll_number = ?`;

    const values_oulastd = [subj1, subj2, subj3, subj4, subj5, subj6, subj7, subj8, roll_number];
    const values_saniastd = [subj1, subj2, subj3, subj4, subj5, roll_number];
    const values_Salisa = [subj1, subj2, subj3, subj4, subj5, roll_number];

    let result;

    // Execute query based on class
    if (std_class === 'Oula') {
      result = await db.execute(sql_oulastd, values_oulastd);
    } else if (std_class === 'Sania') {
      result = await db.execute(sql_saniastd, values_saniastd);
    } else if (std_class === 'Salisa') {
      result = await db.execute(sql_Salisa, values_Salisa);
    } else {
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




