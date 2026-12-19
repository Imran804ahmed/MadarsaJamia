import { createConnection } from "../../../../lib/db.js";
import { NextResponse } from "next/server";
import { SESSION_ABSOLUTE_HOURS, SESSION_IDLE_MINUTES } from "../../../../lib/session.mjs";

// Session check used by SessionGuard. The session is looked up by email AND session id together,
// and the stored session id is never returned.
export async function POST(request) {
  try {
    const { email_id, session_id } = await request.json().catch(() => ({}));
    if (!email_id || !session_id || typeof email_id !== "string" || typeof session_id !== "string") {
      return NextResponse.json({ error: "email_id and session_id are required" }, { status: 400 });
    }

    const db = await createConnection();
    const [rows] = await db.query(
      `SELECT s.created_at, l.session_status, l.user_roll, l.is_active,
              LEAST(s.expires_at, DATE_ADD(s.created_at, INTERVAL ${SESSION_ABSOLUTE_HOURS} HOUR)) AS ends_at,
              TIMESTAMPDIFF(SECOND, NOW(),
                LEAST(s.expires_at, DATE_ADD(s.created_at, INTERVAL ${SESSION_ABSOLUTE_HOURS} HOUR))) AS remaining
         FROM sessions s JOIN login l ON l.email_id = s.user_email
        WHERE s.user_email = ? AND s.session_id = ?
        LIMIT 1`,
      [email_id, session_id]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { correct_user: false, timeout: true, message: "Invalid session" },
        { status: 401 }
      );
    }

    const session = rows[0];
    if (session.is_active === 0) {
      return NextResponse.json(
        { correct_user: false, timeout: false, message: "Account deactivated" },
        { status: 403 }
      );
    }

    const remainingSeconds = Math.max(0, Number(session.remaining) || 0);
    const timeout = remainingSeconds <= 0;

    // An open page counts as activity: extend the idle deadline (never past the absolute limit).
    if (!timeout) {
      await db.query(
        `UPDATE sessions
            SET expires_at = LEAST(DATE_ADD(created_at, INTERVAL ${SESSION_ABSOLUTE_HOURS} HOUR),
                                   DATE_ADD(NOW(), INTERVAL ${SESSION_IDLE_MINUTES} MINUTE))
          WHERE user_email = ? AND session_id = ?`,
        [email_id, session_id]
      );
    }

    return NextResponse.json(
      {
        correct_user: true,
        timeout,
        session_ID: true,
        session_status: session.session_status,
        user_roll: session.user_roll,
        remainingSeconds,
        session_info: {
          email_id,
          created_at: new Date(session.created_at).toISOString(),
          expires_at: new Date(session.ends_at).toISOString(),
        },
      },
      { status: timeout ? 402 : 200 }
    );
  } catch (error) {
    console.error("session check error:", error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
