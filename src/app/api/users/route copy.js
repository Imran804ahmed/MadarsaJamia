// import { createConnection } from "../../../../lib/db.js"
// import { NextResponse } from "next/server"

// export async function GET(request) {
//     try {
//         const db = await createConnection()
//         const sql = "SELECT * FROM posts"
//         const [posts] = await db.query(sql)
//         const users = [
//             {
//                 name: 'Imran Ahmed',
//                 phone: '03121170309',
//                 position: 'Developer'
//             },
//             {
//                 name: 'Ibraheem',
//                 phone: '0312145454',
//                 position: 'Designer'
//             },
//             {
//                 name: 'Abdullah',
//                 phone: '03132432424',
//                 position: 'Designer'
//             },
//         ]
//         return NextResponse.json({ posts: users })


//     } catch (error) {
//         console.log(error)
//         return NextResponse.json({ error: error.message })
//     }

// }

// export function POST() { }

// export function DELETE(request) {
//     return NextResponse.json({
//         message: 'Your account Deleted.',
//         status: true
//     }, { status: 200 })
// }

// export function PUT() { }


