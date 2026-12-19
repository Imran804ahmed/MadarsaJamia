import { NextResponse } from "next/server";
import { createConnection } from "./db.js";
import { checkSession } from "./session.mjs";

// Returns true only for a live (not expired, not idle) session of an active user.
// Pass allowedRoles (e.g. ShowMornPageTo) to also require one of those roles.
export async function verifyAdminSession(request, allowedRoles = null) {
  try {
    const db = await createConnection();
    return (await checkSession(db, request, allowedRoles)).ok;
  } catch {
    return false;
  }
}

// Same check, but returns { user } or { response } with the right 401/403 status.
export async function requireSession(request, allowedRoles = null) {
  try {
    const db = await createConnection();
    const r = await checkSession(db, request, allowedRoles);
    if (r.ok) return { user: r.user, db };
    return {
      response: NextResponse.json(
        { success: false, error: r.status === 403 ? "Forbidden" : "Unauthorized" },
        { status: r.status }
      ),
    };
  } catch (error) {
    console.error("requireSession error:", error);
    return { response: NextResponse.json({ success: false, error: "Server error" }, { status: 500 }) };
  }
}
