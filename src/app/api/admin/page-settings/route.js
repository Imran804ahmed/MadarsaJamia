import { createConnection } from "../../../../../lib/db.js";
import { NextResponse } from "next/server";
import { requireSession } from "../../../../../lib/verifyAdminSession.js";
import { ShowAdminPageTo } from "../../../utils/constants";

export const dynamic = 'force-dynamic';

// Lazily adds the result_exam_type column (used by MornStdResult to pick which
// exam period's result to show) the first time it's needed, so no manual
// migration step is required on any environment.
const ensureResultExamTypeColumn = async (db) => {
  try {
    await db.execute(
      "ALTER TABLE access_portal_pages ADD COLUMN result_exam_type VARCHAR(10) NOT NULL DEFAULT 'yak'"
    );
  } catch (error) {
    // 1060 = ER_DUP_FIELDNAME (MySQL/MariaDB) — column already exists, ignore.
    if (error.errno !== 1060) throw error;
  }
};

// Seeds rows for public pages added after the table was first populated, so
// they show up in Management → Page Access without a manual INSERT.
const PUBLIC_PAGES = [
  { page_name: 'EvenStdCard', display_name: 'Evening Student ID Card' },
  { page_name: 'MornStdCard', display_name: 'Morning Student ID Card' },
];

const ensurePublicPageRows = async (db) => {
  for (const { page_name, display_name } of PUBLIC_PAGES) {
    try {
      await db.execute(
        `INSERT INTO access_portal_pages (page_name, display_name, is_active)
         SELECT ?, ?, 1 FROM DUAL
         WHERE NOT EXISTS (SELECT 1 FROM access_portal_pages WHERE page_name = ?)`,
        [page_name, display_name, page_name]
      );
    } catch (error) {
      // Never block page-settings reads over a seed failure; the page defaults to active.
      console.error(`ensurePublicPageRows(${page_name}) failed:`, error);
    }
  }
};

export async function GET() {
  try {
    const db = await createConnection();
    await ensureResultExamTypeColumn(db);
    await ensurePublicPageRows(db);
    const [rows] = await db.query(
      "SELECT page_name, display_name, is_active, result_exam_type FROM access_portal_pages ORDER BY page_name ASC"
    );
    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// Public pages read the settings (GET stays open); changing them requires an admin session.
export async function PUT(request) {
  const auth = await requireSession(request, ShowAdminPageTo);
  if (auth.response) return auth.response;
  try {
    const { page_name, is_active, result_exam_type } = await request.json();

    if (!page_name || (is_active === undefined && result_exam_type === undefined)) {
      return NextResponse.json(
        { success: false, error: "page_name and (is_active or result_exam_type) are required" },
        { status: 400 }
      );
    }

    const db = await createConnection();
    await ensureResultExamTypeColumn(db);

    const sets = [];
    const params = [];
    if (is_active !== undefined) { sets.push("is_active = ?"); params.push(Number(is_active)); }
    if (result_exam_type !== undefined) {
      if (!['yak', 'sah', 'shash'].includes(result_exam_type)) {
        return NextResponse.json({ success: false, error: "Invalid result_exam_type" }, { status: 400 });
      }
      sets.push("result_exam_type = ?"); params.push(result_exam_type);
    }
    params.push(page_name);

    const [result] = await db.execute(
      `UPDATE access_portal_pages SET ${sets.join(", ")} WHERE page_name = ?`,
      params
    );

    // affectedRows only counts rows actually changed, so a no-op update
    // (submitting the same value again) would look identical to "not found".
    // Disambiguate with an existence check before reporting 404.
    if (result.affectedRows === 0) {
      const [rows] = await db.execute(
        "SELECT 1 FROM access_portal_pages WHERE page_name = ?",
        [page_name]
      );
      if (rows.length === 0) {
        return NextResponse.json({ success: false, error: "Page not found" }, { status: 404 });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
