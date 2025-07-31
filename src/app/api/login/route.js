import { createConnection } from "../../../../lib/db.js"
import { NextResponse } from "next/server"

export async function GET(request) {
    try {
        const db = await createConnection()
        const sql = "SELECT * FROM login"
        const [posts] = await db.query(sql)
        return NextResponse.json({ data: posts })
    } catch (error) {
        console.log(error)
        return NextResponse.json({ error: error.message })
    }

}

export async function POST(request) {
    try {
        const body = await request.json();
        const { email, password } = body;

        if (!email || !password) {
            return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
        }

        const db = await createConnection();
        const sql = "SELECT * FROM login WHERE email_id = ?";
        const [rows] = await db.query(sql, [email]);

        if (rows.length === 0 || rows[0].password !== password) {
            return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
        }

        const user = rows[0];
        delete user.password; // Don’t return password in the response

        return NextResponse.json({ message: "Login successful", user });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}









