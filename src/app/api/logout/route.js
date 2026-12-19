import { createConnection } from "../../../../lib/db.js";
import { NextResponse } from "next/server";
import { credentialsFrom, revokeSession } from "../../../../lib/session.mjs";

// Ends the caller's session on the server, so the session id stops working immediately.
export async function POST(request) {
  const cred = credentialsFrom(request);
  if (cred) {
    try {
      const db = await createConnection();
      await revokeSession(db, cred.email, cred.sessionId);
    } catch (error) {
      console.error("logout error:", error);
    }
  }
  return NextResponse.json({ success: true });
}
