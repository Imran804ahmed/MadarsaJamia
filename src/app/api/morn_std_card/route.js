import { createConnection } from "../../../../lib/db.js";
import { NextResponse } from "next/server";
import { writeFile, mkdir, unlink } from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

const VALID_CLASSES = ['AlRawza', 'Oula', 'Sania', 'Salisa', 'Rabia', 'Khamisa', 'Sadisa', 'Sabia', 'Dorah'];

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
       FROM morningstd2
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
    console.error('morn_std_card error:', error);
    return NextResponse.json({ success: false, error: 'Something went wrong. Please try again.' });
  }
}

/* Detect the image type from the file's first bytes — the browser-sent type can't be trusted */
function detectImageExt(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') return 'webp';
  return null;
}

export async function POST(request) {
  /* 1. Rate limit check */
  const ip = getClientIP(request);
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { success: false, error: 'Too many requests. Please wait a minute and try again.' },
      { status: 429 }
    );
  }

  let newFilePath = null;
  try {
    const formData = await request.formData();
    const roll_number = formData.get('roll_number')?.toString();
    const std_class   = formData.get('std_class')?.toString();
    const file        = formData.get('std_picture');

    if (!roll_number || !std_class) {
      return NextResponse.json({ success: false, error: 'roll_number and std_class are required' });
    }
    if (!VALID_CLASSES.includes(std_class)) {
      return NextResponse.json({ success: false, error: 'Invalid class' });
    }
    if (!file || typeof file !== 'object' || !('arrayBuffer' in file) || file.size === 0) {
      return NextResponse.json({ success: false, error: 'Picture select karein.' });
    }
    if (file.size > MAX_PHOTO_BYTES) {
      return NextResponse.json({ success: false, error: 'Picture 5 MB se choti honi chahiye.' });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const ext = detectImageExt(buffer);
    if (!ext) {
      return NextResponse.json({ success: false, error: 'Sirf JPG, PNG ya WEBP picture upload karein.' });
    }

    const db = await createConnection();
    const [rows] = await db.execute(
      'SELECT std_picture FROM morningstd2 WHERE roll_number = ? AND std_class = ? LIMIT 1',
      [roll_number, std_class]
    );
    if (rows.length === 0) {
      return NextResponse.json({ success: false, error: 'Student not found' });
    }
    const oldPicture = rows[0].std_picture;

    /* 2. Save under a random name — the uploaded file name is never used on disk */
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadDir, { recursive: true });
    const fileName = `${randomUUID()}.${ext}`;
    newFilePath = path.join(uploadDir, fileName);
    await writeFile(newFilePath, buffer);
    const picturePath = `/uploads/${fileName}`;

    await db.execute(
      'UPDATE morningstd2 SET std_picture = ? WHERE roll_number = ? AND std_class = ?',
      [picturePath, roll_number, std_class]
    );
    newFilePath = null;

    /* 3. Remove the replaced file, only if it lives in /uploads */
    if (typeof oldPicture === 'string' && oldPicture.startsWith('/uploads/') && !oldPicture.includes('..')) {
      try { await unlink(path.join(process.cwd(), 'public', oldPicture)); } catch { }
    }

    return NextResponse.json({ success: true, std_picture: picturePath });
  } catch (error) {
    if (newFilePath) { try { await unlink(newFilePath); } catch { } }
    console.error('morn_std_card upload error:', error);
    return NextResponse.json({ success: false, error: 'Something went wrong. Please try again.' });
  }
}
