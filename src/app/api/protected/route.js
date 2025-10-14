// In your `/app/api/protected/route.js`
export const dynamic = "force-static"; // Forces this route to be static

// OR if it requires revalidation
export const revalidate = 60; // Set to your desired revalidation time

// If the API is not meant to be static, reconsider its structure for export

import { NextResponse } from "next/server";
// import { verifyToken } from "../../../utils/auth";
// import { verifyToken } from "@/app/utils/auth";
import {verifyToken} from '../../utils/auth'

export async function GET(request) {
  try {
    const user = verifyToken(request);
    return NextResponse.json({ message: "Protected content", user });
  } catch (err) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
