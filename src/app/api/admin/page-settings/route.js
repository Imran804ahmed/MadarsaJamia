import { createConnection } from "../../../../../lib/db.js";
import { NextResponse } from "next/server";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = await createConnection();
    const [rows] = await db.query(
      "SELECT page_name, display_name, is_active FROM access_portal_pages ORDER BY page_name ASC"
    );
    return NextResponse.json({ success: true, data: rows });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const { page_name, is_active } = await request.json();

    if (!page_name || is_active === undefined) {
      return NextResponse.json(
        { success: false, error: "page_name and is_active are required" },
        { status: 400 }
      );
    }

    const db = await createConnection();
    const [result] = await db.execute(
      "UPDATE access_portal_pages SET is_active = ? WHERE page_name = ?",
      [Number(is_active), page_name]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ success: false, error: "Page not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
