import { createConnection } from "./db.js";

export async function verifyAdminSession(request) {
  const email_id   = request.headers.get('x-email-id');
  const session_id = request.headers.get('x-session-id');
  if (!email_id || !session_id) return false;
  try {
    const db = await createConnection();
    const [rows] = await db.execute(
      `SELECT s.session_id FROM sessions s
       JOIN login l ON l.email_id = s.user_email
       WHERE s.user_email = ? AND s.session_id = ? AND l.is_active = 1
       LIMIT 1`,
      [email_id, session_id]
    );
    return rows.length > 0;
  } catch {
    return false;
  }
}
