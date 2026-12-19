import { createConnection } from "../../../../../lib/db.js";
import { NextResponse } from "next/server";
import { hashPassword } from "../../../../../lib/password.js";
import { requireSession } from "../../../../../lib/verifyAdminSession.js";
import { revokeUserSessions } from "../../../../../lib/session.mjs";
import { ShowAdminPageTo } from "../../../utils/constants";

export const dynamic = 'force-dynamic';

// User management. Every method requires a live admin session.
const fail = (error, status) => NextResponse.json({ success: false, error }, { status });
const serverError = (error) => { console.error("admin/users error:", error); return fail("Something went wrong.", 500); };

export async function GET(request) {
  const auth = await requireSession(request, ShowAdminPageTo);
  if (auth.response) return auth.response;
  try {
    const db = await createConnection();
    const [rows] = await db.query(
      "SELECT id, user_name, email_id, user_roll, session_status, is_active FROM login ORDER BY id ASC"
    );
    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    return serverError(error);
  }
}

export async function POST(request) {
  const auth = await requireSession(request, ShowAdminPageTo);
  if (auth.response) return auth.response;
  try {
    const body = await request.json();
    const { user_name, email_id, password, user_roll, session_status } = body;

    if (!user_name || !email_id || !password || !user_roll) {
      return fail("user_name, email_id, password, and user_roll are required", 400);
    }

    const db = await createConnection();

    const [existing] = await db.execute("SELECT id FROM login WHERE email_id = ?", [email_id]);
    if (existing.length > 0) {
      return fail("A user with this email already exists", 409);
    }

    const status = session_status !== undefined ? Number(session_status) : 0;
    const hashedPassword = await hashPassword(password);

    const [result] = await db.execute(
      "INSERT INTO login (user_name, email_id, password, user_roll, session_status) VALUES (?, ?, ?, ?, ?)",
      [user_name.trim(), email_id.trim(), hashedPassword, user_roll, status]
    );

    console.info(`[security] user created email=${email_id.trim()} roles=${user_roll} by=${auth.user.email}`);
    return NextResponse.json({ success: true, insertId: result.insertId });
  } catch (error) {
    return serverError(error);
  }
}

export async function PUT(request) {
  const auth = await requireSession(request, ShowAdminPageTo);
  if (auth.response) return auth.response;
  try {
    const body = await request.json();
    const { id, email_id, password, user_roll, session_status, is_active } = body;

    if (!id) {
      return fail("id is required", 400);
    }

    const db = await createConnection();
    const [[target]] = await db.execute("SELECT id, email_id FROM login WHERE id = ?", [id]);
    if (!target) return fail("No user found with the given id", 404);
    const isSelf = target.email_id === auth.user.email;

    if (isSelf && is_active !== undefined && is_active !== null && Number(is_active) === 0) {
      return fail("You cannot deactivate your own account.", 400);
    }
    if (isSelf && user_roll && !String(user_roll).split(',').map((r) => r.trim()).includes('admin')) {
      return fail("You cannot remove the admin role from your own account.", 400);
    }

    // If email is being changed, check it's not taken by another user
    if (email_id) {
      const [conflict] = await db.execute(
        "SELECT id FROM login WHERE email_id = ? AND id != ?",
        [email_id.trim(), id]
      );
      if (conflict.length > 0) {
        return fail("This email is already used by another user", 409);
      }
    }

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
      return fail("No fields to update", 400);
    }

    values.push(id);
    const [result] = await db.execute(
      `UPDATE login SET ${fields.join(", ")} WHERE id = ?`,
      values
    );

    // Any change to login, role or access ends the user's other sessions so it takes effect now.
    if (email_id || password || user_roll || (is_active !== undefined && is_active !== null) ||
        (session_status !== undefined && session_status !== null)) {
      await revokeUserSessions(db, target.email_id, isSelf ? auth.user.sessionId : null);
    }

    const changed = fields.map((f) => f.split(' ')[0]).join(',');
    console.info(`[security] user updated id=${id} fields=${changed} by=${auth.user.email}`);
    return NextResponse.json({ success: true, affectedRows: result.affectedRows });
  } catch (error) {
    return serverError(error);
  }
}

export async function DELETE(request) {
  const auth = await requireSession(request, ShowAdminPageTo);
  if (auth.response) return auth.response;
  try {
    const body = await request.json();
    const { id } = body;

    if (!id) {
      return fail("id is required", 400);
    }

    const db = await createConnection();
    const [[target]] = await db.execute("SELECT id, email_id FROM login WHERE id = ?", [id]);
    if (!target) return fail("No user found with the given id", 404);
    if (target.email_id === auth.user.email) return fail("You cannot delete your own account.", 400);

    const [result] = await db.execute("DELETE FROM login WHERE id = ?", [id]);
    await revokeUserSessions(db, target.email_id);

    console.info(`[security] user deleted email=${target.email_id} by=${auth.user.email}`);
    return NextResponse.json({ success: true, affectedRows: result.affectedRows });
  } catch (error) {
    return serverError(error);
  }
}
