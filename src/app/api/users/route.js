import { NextResponse } from "next/server"

export function GET(request) {
    const users = [
        {
            name: 'Imran Ahmed',
            phone: '03121170309',
            position: 'Developer'
        },
        {
            name: 'Ibraheem',
            phone: '0312145454',
            position: 'Designer'
        },
        {
            name: 'Abdullah',
            phone: '03132432424',
            position: 'Designer'
        },
    ]

    return NextResponse.json(users)
}

export function POST() { }

export function DELETE(request) {
    return NextResponse.json({
        message: 'Your account Deleted.',
        status: true
    },{status:200})
}

export function PUT() { }


