import { createConnection } from "../../../../lib/db.js"
import { NextResponse } from "next/server"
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
    // const isPasswordValid = await bcrypt.compare(password, user.password);
    // if (!isPasswordValid) {
    //   return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    // }

    const token = jwt.sign({ id: user.id, email: user.email_id }, process.env.JWT_SECRET, { expiresIn: "1h" });

    delete user.password;
    return NextResponse.json({ message: "Login successful", token, user });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
