import { createConnection } from "../../../../lib/db.js";
import { NextResponse } from "next/server";
import crypto from "crypto"; // Required for generating session ID
import jwt from "jsonwebtoken";
import { hashPassword, verifyPassword } from "../../../../lib/password.js";

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    // Get a connection from the pool
    const pool = await createConnection();
    const connection = await pool.getConnection();  // Get a connection from the pool

    try {
      const [rows] = await connection.query("SELECT * FROM login WHERE email_id = ?", [email]);
      if (rows.length === 0) {
        return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
      }

      const user = rows[0];

      // Check if password matches (supports legacy plaintext rows, upgraded to a hash below)
      const { valid, needsRehash } = await verifyPassword(password, user.password);
      if (!valid) {
        return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
      }

      // Block inactive users
      if (user.is_active === 0) {
        return NextResponse.json({ error: "Your account has been deactivated. Please contact the administrator." }, { status: 403 });
      }

      if (needsRehash) {
        const upgradedHash = await hashPassword(password);
        await connection.execute("UPDATE login SET password = ? WHERE id = ?", [upgradedHash, user.id]);
      }

      // Generate a unique session ID
      const session_id = crypto.randomBytes(16).toString("hex"); // Random session ID

      // Set session expiration (1 hour from login)
      const expires_at = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now

      // Insert the session data into the database using the user's email
      const insertSessionQuery = "INSERT INTO sessions (session_id, user_email, expires_at, session_status, user_roll) VALUES (?, ?, ?, ?, ?)";
      await connection.execute(insertSessionQuery, [session_id, user.email_id, expires_at, user.session_status, user.user_roll]);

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
        user,
      });
    } finally {
      connection.release(); // Always release the connection back to the pool
    }

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
