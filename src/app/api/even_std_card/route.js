import { createConnection } from "../../../../lib/db.js";
import { NextResponse } from "next/server";

const VALID_CLASSES = ['Darasat', 'Oula', 'Sania', 'Salisa', 'Rabia', 'Khamisa', 'Sadisa', 'Sabia', 'Dorah'];

/* ── Rate Limiter: max 10 requests per IP per minute ─────────────────────── */
const rateLimitMap = new Map();
const penaltyMap   = new Map();
const RATE_LIMIT_MAX    = 10;
const RATE_LIMIT_WINDOW = 60 * 1000;      // 1 minute
const PENALTY_DURATION  = 10 * 60 * 1000; // 10 minutes

function isRateLimited(ip) {
  const now = Date.now();
  if (penaltyMap.has(ip) && now < penaltyMap.get(ip)) return true;
  const hits = (rateLimitMap.get(ip) || []).filter(t => now - t < RATE_LIMIT_WINDOW);
  if (hits.length >= RATE_LIMIT_MAX) {
    penaltyMap.set(ip, now + PENALTY_DURATION);
    return true;
  }
  hits.push(now);
  rateLimitMap.set(ip, hits);
  return false;
}

function getClientIP(request) {
  return (
    request.headers.get('x-forwarded-for')?.split(',').pop().trim() ||
    request.headers.get('x-real-ip') ||
    '0.0.0.0'
  );
}

export async function GET(request) {
  /* 1. Rate limit check */
  const ip = getClientIP(request);
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { success: false, error: 'Too many requests. Please wait a minute and try again.' },
      { status: 429 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const roll_number = searchParams.get('roll_number');
    const std_class   = searchParams.get('std_class');

    if (!roll_number || !std_class) {
      return NextResponse.json({ success: false, error: 'roll_number and std_class are required' });
    }
    if (!VALID_CLASSES.includes(std_class)) {
      return NextResponse.json({ success: false, error: 'Invalid class' });
    }

    const db = await createConnection();
    /* Only the fields printed on the ID card — nothing else is exposed publicly */
    const [rows] = await db.execute(
      `SELECT roll_number, std_name, std_name_urdu, std_fname, std_fname_urdu, std_age,
              std_class, std_class_urdu, std_fphone, std_fcurrentaddress, std_Address_urdu,
              std_Issue_date, std_Exp_date, std_picture
       FROM eveningstd
       WHERE roll_number = ? AND std_class = ?
       LIMIT 1`,
      [roll_number, std_class]
    );

    if (rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Student not found' });
    }

    /* 2. Full phone number is shown — it is printed on the ID card */
    return NextResponse.json({ success: true, data: rows[0] });
  } catch (error) {
    /* 3. Never expose internal error details */
    console.error('even_std_card error:', error);
    return NextResponse.json({ success: false, error: 'Something went wrong. Please try again.' });
  }
}
