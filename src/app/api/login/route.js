import { createConnection } from "../../../../lib/db.js";
import { NextResponse } from "next/server";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import { hashPassword, verifyPassword } from "../../../../lib/password.js";
import { createSession, SESSION_IDLE_MINUTES } from "../../../../lib/session.mjs";
import { createLimiter, clientIp } from "../../../../lib/rateLimit.mjs";

// Brute-force protection: 5 failed attempts for one account, or 20 from one address,
// within 15 minutes blocks further attempts for 15 minutes.
const FIFTEEN_MIN = 15 * 60 * 1000;
const accountLimiter = createLimiter({ max: 5, windowMs: FIFTEEN_MIN });
const ipLimiter = createLimiter({ max: 20, windowMs: FIFTEEN_MIN });

// Compared against when the email does not exist, so both cases take the same time.
let dummyHashPromise = null;
const dummyHash = () => (dummyHashPromise ||= hashPassword(crypto.randomBytes(16).toString("hex")));

const tooMany = () => NextResponse.json(
  { error: "Too many failed attempts. Please wait 15 minutes and try again." },
  { status: 429 }
);

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const accountKey = email.toLowerCase();
    const ip = clientIp(request);
    if (accountLimiter.isBlocked(accountKey) || ipLimiter.isBlocked(ip)) return tooMany();

    const db = await createConnection();
    const [rows] = await db.query("SELECT * FROM login WHERE email_id = ?", [email]);
    const user = rows[0];

    const { valid, needsRehash } = await verifyPassword(password, user ? user.password : await dummyHash());
    if (!user || !valid) {
      console.warn(`[security] login failed email=${accountKey} ip=${ip}`);
      const blocked = accountLimiter.hit(accountKey) | ipLimiter.hit(ip);
      if (blocked) {
        console.warn(`[security] login blocked email=${accountKey} ip=${ip}`);
        return tooMany();
      }
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    if (user.is_active === 0) {
      return NextResponse.json({ error: "Your account has been deactivated. Please contact the administrator." }, { status: 403 });
    }

    accountLimiter.reset(accountKey);

    if (needsRehash) {
      await db.execute("UPDATE login SET password = ? WHERE id = ?", [await hashPassword(password), user.id]);
    }

    const session_id = crypto.randomBytes(16).toString("hex"); // 128-bit, same length as before
    await createSession(db, user, session_id);
    console.info(`[security] login ok email=${accountKey} ip=${ip}`);

    // Kept for backward compatibility with stored client data; the session id is the real credential.
    const token = jwt.sign({ email: user.email_id }, process.env.JWT_SECRET, { expiresIn: "12h" });
    const expires_at = new Date(Date.now() + SESSION_IDLE_MINUTES * 60 * 1000);

    delete user.password;
    return NextResponse.json({ message: "Login successful", token, session_id, expires_at, user });
  } catch (error) {
    console.error("login error:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
