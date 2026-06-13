import { createConnection } from "../../../../lib/db.js";
import { NextResponse } from "next/server";
import { verifyAdminSession } from "../../../../lib/verifyAdminSession.js"

export const dynamic = 'force-dynamic';

const parseJSON = (val) => {
  if (val == null) return {};
  if (typeof val === 'object') return val;
  try { return JSON.parse(val); } catch { return {}; }
};

export async function GET(request) {
  if (!await verifyAdminSession(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const db = await createConnection();
    const { searchParams } = new URL(request.url);
    const std_class = searchParams.get('std_class');
    const exam_type = searchParams.get('exam_type');

    if (!std_class || !exam_type) {
      return NextResponse.json({ success: false, error: 'std_class and exam_type are required' });
    }

    const [rows] = await db.execute(
      'SELECT skipped_subjs, subject_names, subject_max_marks FROM Morn_class_subject_settings WHERE std_class = ? AND exam_type = ?',
      [std_class, exam_type]
    );

    if (rows.length === 0) {
      return NextResponse.json({ success: true, data: { skipped_subjs: {}, subject_names: {}, subject_max_marks: {} } });
    }

    return NextResponse.json({
      success: true,
      data: {
        skipped_subjs: parseJSON(rows[0].skipped_subjs),
        subject_names: parseJSON(rows[0].subject_names),
        subject_max_marks: parseJSON(rows[0].subject_max_marks),
      }
    });
  } catch (error) {
    console.error('morn_class_settings GET error:', error);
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
    const { std_class, exam_type, skipped_subjs, subject_names, subject_max_marks } = body;

    if (!std_class || !exam_type) {
      return NextResponse.json({ success: false, error: 'std_class and exam_type are required' });
    }

    await db.execute(
      `INSERT INTO Morn_class_subject_settings (std_class, exam_type, skipped_subjs, subject_names, subject_max_marks)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         skipped_subjs = VALUES(skipped_subjs),
         subject_names = VALUES(subject_names),
         subject_max_marks = VALUES(subject_max_marks)`,
      [
        std_class,
        exam_type,
        JSON.stringify(skipped_subjs ?? {}),
        JSON.stringify(subject_names ?? {}),
        JSON.stringify(subject_max_marks ?? {}),
      ]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('morn_class_settings PUT error:', error);
    return NextResponse.json({ success: false, error: error.message });
  }
}
