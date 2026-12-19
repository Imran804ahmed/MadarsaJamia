// Server-side session rules shared by every protected API (portal + finance).
// All times are computed in MySQL (NOW()) so the app and database clocks can never disagree.
//
//   absolute lifetime : a session ends 12 hours after login, whatever happens
//   idle timeout      : a session ends after 30 minutes with no API activity
//   concurrent limit  : at most 3 live sessions per user; logging in on a 4th device ends the oldest
//
// No schema change: the existing sessions.expires_at column holds the sliding idle deadline,
// and sessions.created_at gives the absolute limit.

export const SESSION_ABSOLUTE_HOURS = 12;
export const SESSION_IDLE_MINUTES = 30;
export const MAX_SESSIONS_PER_USER = 3;

// SQL condition for a live session (alias s = sessions).
export const SESSION_LIVE_SQL =
  `s.expires_at > NOW() AND s.created_at > DATE_SUB(NOW(), INTERVAL ${SESSION_ABSOLUTE_HOURS} HOUR)`;

// Pushes the idle deadline forward, never past the absolute limit.
// The final condition skips the write when the session was touched in the last minute.
const TOUCH_SQL = `
  UPDATE sessions
     SET expires_at = LEAST(DATE_ADD(created_at, INTERVAL ${SESSION_ABSOLUTE_HOURS} HOUR),
                            DATE_ADD(NOW(), INTERVAL ${SESSION_IDLE_MINUTES} MINUTE))
   WHERE session_id = ? AND user_email = ?
     AND expires_at < DATE_ADD(NOW(), INTERVAL ${SESSION_IDLE_MINUTES - 1} MINUTE)`;

export function parseRoles(userRoll) {
  return String(userRoll || '').split(',').map((r) => r.trim()).filter(Boolean);
}

export function credentialsFrom(request) {
  const email = request.headers.get('x-email-id');
  const sessionId = request.headers.get('x-session-id');
  if (!email || !sessionId) return null;
  return { email, sessionId };
}

// Returns the login row for a live session, or null. Refreshes the idle deadline.
export async function findLiveSession(db, email, sessionId, { touch = true } = {}) {
  const [rows] = await db.query(
    `SELECT l.email_id, l.user_name, l.user_roll, l.session_status
       FROM sessions s JOIN login l ON l.email_id = s.user_email
      WHERE s.user_email = ? AND s.session_id = ? AND l.is_active = 1 AND ${SESSION_LIVE_SQL}
      LIMIT 1`,
    [email, sessionId]
  );
  if (!rows.length) return null;
  if (touch) await db.query(TOUCH_SQL, [sessionId, email]);
  return rows[0];
}

// { ok: true, user } | { ok: false, status: 401 | 403 }
export async function checkSession(db, request, allowedRoles = null) {
  const cred = credentialsFrom(request);
  if (!cred) return { ok: false, status: 401 };
  const login = await findLiveSession(db, cred.email, cred.sessionId);
  if (!login) return { ok: false, status: 401 };
  const roles = parseRoles(login.user_roll);
  if (allowedRoles && !roles.some((r) => allowedRoles.includes(r))) return { ok: false, status: 403 };
  return { ok: true, user: { email: login.email_id, name: login.user_name, roles, sessionId: cred.sessionId } };
}

export async function createSession(db, login, sessionId) {
  await db.query(
    `INSERT INTO sessions (session_id, user_email, expires_at, session_status, user_roll)
     VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ${SESSION_IDLE_MINUTES} MINUTE), ?, ?)`,
    [sessionId, login.email_id, login.session_status, login.user_roll]
  );
  // Cleanup below must never block a login; failures are logged instead.
  try {
    await enforceSessionLimits(db, login.email_id);
  } catch (error) {
    console.error('[security] session cleanup failed:', error);
  }
}

async function enforceSessionLimits(db, email) {
  // Concurrent-session limit: keep only this user's newest live sessions.
  await db.query(
    `DELETE FROM sessions WHERE user_email = ? AND session_id NOT IN (
       SELECT session_id FROM (
         SELECT s.session_id FROM sessions s
          WHERE s.user_email = ? AND ${SESSION_LIVE_SQL}
          ORDER BY s.created_at DESC LIMIT ${MAX_SESSIONS_PER_USER}) keep)`,
    [email, email]
  );
  // Housekeeping: drop every user's sessions that ended more than a day ago.
  await db.query(
    `DELETE FROM sessions WHERE expires_at < DATE_SUB(NOW(), INTERVAL 1 DAY)
        OR created_at < DATE_SUB(NOW(), INTERVAL ${SESSION_ABSOLUTE_HOURS + 24} HOUR)`
  );
}

export async function revokeSession(db, email, sessionId) {
  await db.query('DELETE FROM sessions WHERE user_email = ? AND session_id = ?', [email, sessionId]);
}

// Ends every session of a user (password/role change, deactivation), optionally keeping one.
export async function revokeUserSessions(db, email, exceptSessionId = null) {
  if (exceptSessionId) {
    await db.query('DELETE FROM sessions WHERE user_email = ? AND session_id <> ?', [email, exceptSessionId]);
  } else {
    await db.query('DELETE FROM sessions WHERE user_email = ?', [email]);
  }
}
