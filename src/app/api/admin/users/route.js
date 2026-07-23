import { createConnection } from "../../../../../lib/db.js";
import { NextResponse } from "next/server";
import { hashPassword } from "../../../../../lib/password.js";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = await createConnection();
    const [rows] = await db.query(
      "SELECT id, user_name, email_id, user_roll, session_status, is_active FROM login ORDER BY id ASC"
    );
    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const { user_name, email_id, password, user_roll, session_status } = body;

    if (!user_name || !email_id || !password || !user_roll) {
      return NextResponse.json(
        { success: false, error: "user_name, email_id, password, and user_roll are required" },
        { status: 400 }
      );
    }

    const db = await createConnection();

    const [existing] = await db.execute("SELECT id FROM login WHERE email_id = ?", [email_id]);
    if (existing.length > 0) {
      return NextResponse.json(
        { success: false, error: "A user with this email already exists" },
        { status: 409 }
      );
    }

    const status = session_status !== undefined ? Number(session_status) : 0;
    const hashedPassword = await hashPassword(password);

    const [result] = await db.execute(
      "INSERT INTO login (user_name, email_id, password, user_roll, session_status) VALUES (?, ?, ?, ?, ?)",
      [user_name.trim(), email_id.trim(), hashedPassword, user_roll, status]
    );

    return NextResponse.json({ success: true, insertId: result.insertId });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const body = await request.json();
    const { id, email_id, password, user_roll, session_status } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "id is required" }, { status: 400 });
    }

    const db = await createConnection();

    // If email is being changed, check it's not taken by another user
    if (email_id) {
      const [conflict] = await db.execute(
        "SELECT id FROM login WHERE email_id = ? AND id != ?",
        [email_id.trim(), id]
      );
      if (conflict.length > 0) {
        return NextResponse.json(
          { success: false, error: "This email is already used by another user" },
          { status: 409 }
        );
      }
    }

    const { is_active } = body;

    const fields = [];
    const values = [];

    if (email_id)           { fields.push("email_id = ?");        values.push(email_id.trim()); }
    if (password)           { fields.push("password = ?");        values.push(await hashPassword(password)); }
    if (user_roll)          { fields.push("user_roll = ?");       values.push(user_roll); }
    if (session_status !== undefined && session_status !== null) {
                              fields.push("session_status = ?");  values.push(Number(session_status));
    }
    if (is_active !== undefined && is_active !== null) {
                              fields.push("is_active = ?");       values.push(Number(is_active));
    }

    if (fields.length === 0) {
      return NextResponse.json({ success: false, error: "No fields to update" }, { status: 400 });
    }

    values.push(id);
    const [result] = await db.execute(
      `UPDATE login SET ${fields.join(", ")} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ success: false, error: "No user found with the given id" }, { status: 404 });
    }

    return NextResponse.json({ success: true, affectedRows: result.affectedRows });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "id is required" }, { status: 400 });
    }

    const db = await createConnection();
    const [result] = await db.execute("DELETE FROM login WHERE id = ?", [id]);

    if (result.affectedRows === 0) {
      return NextResponse.json({ success: false, error: "No user found with the given id" }, { status: 404 });
    }

    return NextResponse.json({ success: true, affectedRows: result.affectedRows });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
