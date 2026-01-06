import { createConnection } from "../../../../lib/db.js";
import { NextResponse } from "next/server";

const SESSION_LIFETIME_MS = 5 * 60 * 1000; // 1 minute

export async function POST(request) {
  try {
    // We only need email_id and session_id for checking
    const { email_id, session_id } = await request.json();

    if (!email_id || !session_id) {
      return NextResponse.json(
        { error: "email_id and session_id are required" },
        { status: 400 }
      );
    }

    const db = await createConnection();

    const user_email = email_id; // or rename your function param to user_email

    const [rows] = await db.execute(
      `
  SELECT session_id, user_email, created_at, session_status, user_roll
  FROM sessions
  WHERE user_email = ?
  ORDER BY created_at DESC
  LIMIT 1
  `,
      [user_email]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        {
          correct_user: false,
          timeout: true,
          message: "Invalid session or user mismatch",
        },
        { status: 401 }
      );
    }

    const session = rows[0];
    const session_status = session.session_status; // Retrieve session_status from the row


    const session_New_id = session.session_id;


    const session_ID = session.session_id == session_id // Retrieve session_status from the row
    console.log("session_ID--->", session_ID)

    const userRoll = rows[0];
    const user_roll = userRoll.user_roll; // Retrieve session_status from the row

    // 2) Check expiration strictly: created_at + 1 minute
    const now = new Date();
    const createdAt = new Date(session.created_at); // from DB

    const ageMs = now.getTime() - createdAt.getTime();
    const timeout = ageMs >= SESSION_LIFETIME_MS;

    const remainingMs = Math.max(0, SESSION_LIFETIME_MS - ageMs);
    const remainingSeconds = Math.floor(remainingMs / 1000);

    return NextResponse.json(
      {
        correct_user: true,
        timeout, // true if expired
        session_ID, // Include session_status in the response
        session_status, // Include session_status in the response
        user_roll, // Include user_roll in the response
        remainingSeconds,
        session_info: {
          email_id,
          session_New_id,
          created_at: createdAt.toISOString(),
          expires_at: new Date(
            createdAt.getTime() + SESSION_LIFETIME_MS
          ).toISOString(),
        },
      },
      { status: timeout ? 402 : 200 }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
