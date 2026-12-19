import { createConnection } from "../../../../lib/db.js";
import { NextResponse } from "next/server";

const tableMap = {
  AlRawza: 'alrawzastd_m0',
  Oula:    'oulastd_m1',
  Sania:   'saniastd_m2',
  Salisa:  'salisastd_m3',
  Rabia:   'rabiastd_m4',
  Khamisa: 'khamisastd_m5',
  Sadisa:  'sadisastd_m6',
  Sabia:   'sabiastd_m7',
  Dorah:   'dorahstd_m8',
};

/* ── Rate Limiter: max 10 requests per IP per minute ─────────────────────── */
const rateLimitMap = new Map();
const penaltyMap   = new Map();
const RATE_LIMIT_MAX    = 10;
const RATE_LIMIT_WINDOW = 60 * 1000;       // 1 minute
const PENALTY_DURATION  = 10 * 60 * 1000;  // 10 minutes

function isRateLimited(ip) {
  const now  = Date.now();
  // Still in penalty block?
  if (penaltyMap.has(ip) && now < penaltyMap.get(ip)) return true;
  const hits = (rateLimitMap.get(ip) || []).filter(t => now - t < RATE_LIMIT_WINDOW);
  if (hits.length >= RATE_LIMIT_MAX) {
    penaltyMap.set(ip, now + PENALTY_DURATION); // block for 10 minutes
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

/* ── Phone Masking: 03001234567 → 0300XXXXX67 ────────────────────────────── */
function maskPhone(phone) {
  if (!phone || phone.length < 6) return phone;
  return `${phone.slice(0, 4)}XXXXX${phone.slice(-2)}`;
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
    const db = await createConnection();
    const { searchParams } = new URL(request.url);
    const roll_number = searchParams.get('roll_number');
    const std_class   = searchParams.get('std_class');

    if (!roll_number || !std_class) {
      return NextResponse.json({ success: false, error: 'roll_number and std_class are required' });
    }

    const table = tableMap[std_class];
    if (!table) {
      return NextResponse.json({ success: false, error: 'Invalid class' });
    }

    const [rows] = await db.execute(
      `SELECT m.roll_number, m.std_name, m.std_name_urdu, m.std_fname, m.std_fname_urdu,
              m.std_resident, m.std_fphone, m.std_picture, m.std_class, t.*
       FROM morningstd2 m
       LEFT JOIN ${table} t ON m.roll_number = t.roll_number
       WHERE m.roll_number = ? AND m.std_class = ?
       LIMIT 1`,
      [roll_number, std_class]
    );

    if (rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Student not found' });
    }

    /* 2. Mask phone before sending to client */
    const student = { ...rows[0], std_fphone: maskPhone(rows[0].std_fphone) };

    return NextResponse.json({ success: true, data: student });
  } catch (error) {
    /* 3. Never expose internal error details */
    console.error('morn_std_result error:', error);
    return NextResponse.json({ success: false, error: 'Something went wrong. Please try again.' });
  }
}
