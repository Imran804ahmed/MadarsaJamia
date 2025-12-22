import { createConnection } from "../../../../lib/db.js"
import { NextResponse } from "next/server"
import crypto from 'crypto';  // Required for generating session ID
import jwt from "jsonwebtoken";
// import bcrypt from "bcrypt";


export async function POST(request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const db = await createConnection();
    const [rows] = await db.query("SELECT * FROM login WHERE email_id = ?", [email]);
    if (rows.length === 0) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const user = rows[0];

    // Password verification (uncomment this line if you're using bcrypt)
    // const isPasswordValid = await bcrypt.compare(password, user.password);
    // if (!isPasswordValid) {
    //   return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    // }

    // Generate a unique session ID
    const session_id = crypto.randomBytes(16).toString('hex');  // Random session ID

    // Set session expiration (1 hour from login)
    const expires_at = new Date(Date.now() + 60 * 60 * 1000);  // 1 hour from now

    // Insert the session data into the database using the user's email
    const insertSessionQuery = 'INSERT INTO sessions (session_id, user_email, expires_at, session_status, user_roll) VALUES (?, ?, ?, ?, ?)';
    await db.execute(insertSessionQuery, [session_id, user.email_id, expires_at, user.session_status, user.user_roll]);

    // Generate JWT token using email as the identifier
    const token = jwt.sign({ email: user.email_id }, process.env.JWT_SECRET, { expiresIn: "1h" });

    // Delete password from the user object before returning
    delete user.password;

    // Return the login response with both session ID and JWT token
    return NextResponse.json({
      message: "Login successful",
      token,
      session_id,
      expires_at,
      user
    });

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}