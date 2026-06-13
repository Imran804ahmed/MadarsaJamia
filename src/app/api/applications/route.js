import { createConnection } from "../../../../lib/db.js"
import { NextResponse } from "next/server"

/* ── Rate Limiter (in-memory) ─────────────────────────────────────────────── */
const rateLimitMap = new Map();
const RATE_LIMIT_MAX    = 3;
const RATE_LIMIT_WINDOW = 60 * 60 * 1000; // 1 hour

function isRateLimited(ip) {
  const now = Date.now();
  const hits = (rateLimitMap.get(ip) || []).filter(t => now - t < RATE_LIMIT_WINDOW);
  if (hits.length >= RATE_LIMIT_MAX) return true;
  hits.push(now);
  rateLimitMap.set(ip, hits);
  return false;
}

function getClientIP(request) {
  return (
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    request.headers.get('x-real-ip') ||
    '0.0.0.0'
  );
}

/* ── Admin Session Verifier ───────────────────────────────────────────────── */
async function verifyAdminSession(request) {
  const email_id  = request.headers.get('x-email-id');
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

/*
  Run this SQL once to create the table:

  CREATE TABLE applications (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    father_name   VARCHAR(100) DEFAULT '',
    phone         VARCHAR(20)  NOT NULL,
    role          ENUM('Student','Teacher','Parent/Guardian','Other') NOT NULL DEFAULT 'Student',
    -- Student fields
    session       VARCHAR(20)  DEFAULT '',
    class_name    VARCHAR(50)  DEFAULT '',
    roll_number   VARCHAR(50)  DEFAULT '',
    resident      VARCHAR(20)  DEFAULT '',
    -- Teacher fields
    teach_subject VARCHAR(100) DEFAULT '',
    -- Parent/Guardian fields
    child_name    VARCHAR(100) DEFAULT '',
    child_class   VARCHAR(50)  DEFAULT '',
    child_session VARCHAR(20)  DEFAULT '',
    relationship  VARCHAR(50)  DEFAULT '',
    -- Application fields
    type          ENUM('Query','Complaint','Suggestion') NOT NULL,
    subject       VARCHAR(200) NOT NULL,
    message       TEXT NOT NULL,
    status        ENUM('pending','reviewed','resolved') NOT NULL DEFAULT 'pending',
    submitted_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
*/

export async function GET(request) {
  if (!await verifyAdminSession(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const db = await createConnection();
    const url = new URL(request.url);
    const status = url.searchParams.get('status');
    const id = url.searchParams.get('id');

    let sql = 'SELECT * FROM applications';
    const params = [];

    if (id) {
      sql += ' WHERE id = ?';
      params.push(id);
    } else if (status && status !== 'all') {
      sql += ' WHERE status = ?';
      params.push(status);
    }

    sql += ' ORDER BY submitted_at DESC';

    const [rows] = await db.query(sql, params);
    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message });
  }
}

export async function POST(request) {
  try {
    const db = await createConnection();
    const body = await request.json();
    const {
      full_name, father_name, phone, role,
      session, class_name, roll_number, resident,
      child_name, child_class, child_session, relationship,
      type, subject, message,
      _hp,
    } = body;

    // ── 1. Honeypot: bots fill this hidden field, humans don't ──
    if (_hp) {
      return NextResponse.json({ success: true, insertId: 0 }); // silent fake success
    }

    // ── 2. IP Rate Limit: max 3 submissions per IP per hour ──
    const ip = getClientIP(request);
    if (isRateLimited(ip)) {
      return NextResponse.json({
        success: false,
        error: 'rate_limit',
      });
    }

    const phoneRequired = ['Parent/Guardian', 'Other'].includes(role);
    if (!full_name || !role || !type || !subject || !message || (phoneRequired && !phone)) {
      return NextResponse.json({ success: false, error: 'Required fields are missing' });
    }

    // ── 3. Duplicate check: same name + phone within last 24 hours ──
    const [dupes] = await db.query(
      `SELECT id FROM applications WHERE full_name = ? AND phone = ? AND submitted_at > DATE_SUB(NOW(), INTERVAL 24 HOUR) LIMIT 1`,
      [full_name, phone || '']
    );
    if (dupes.length > 0) {
      return NextResponse.json({ success: false, error: 'duplicate' });
    }

    if (!['Query', 'Complaint', 'Suggestion'].includes(type)) {
      return NextResponse.json({ success: false, error: 'Invalid type value' });
    }

    if (!['Student', 'Teacher', 'Parent/Guardian', 'Other'].includes(role)) {
      return NextResponse.json({ success: false, error: 'Invalid role value' });
    }

    const sql = `
      INSERT INTO applications (
        full_name, father_name, phone, role,
        session, class_name, roll_number, resident,
        child_name, child_class, child_session, relationship,
        type, subject, message
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const [result] = await db.execute(sql, [
      full_name,
      father_name   || '',
      phone         || '',
      role,
      session       || '',
      class_name    || '',
      roll_number   || '',
      resident      || '',
      child_name    || '',
      child_class   || '',
      child_session || '',
      relationship  || '',
      type,
      subject,
      message,
    ]);

    return NextResponse.json({ success: true, insertId: result.insertId });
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
    const { id } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: 'id is required' });
    }

    const [result] = await db.execute('DELETE FROM applications WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return NextResponse.json({ success: false, error: 'No record found with given id' });
    }

    return NextResponse.json({ success: true, affectedRows: result.affectedRows });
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
    const body = await request.json();
    const { id, status } = body;

    if (!id || !status) {
      return NextResponse.json({ success: false, error: 'id and status are required' });
    }

    if (!['pending', 'reviewed', 'resolved'].includes(status)) {
      return NextResponse.json({ success: false, error: 'Invalid status value. Use: pending, reviewed, resolved' });
    }

    const [result] = await db.execute(
      'UPDATE applications SET status = ? WHERE id = ?',
      [status, id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ success: false, error: 'No record found with given id' });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message });
  }
}
