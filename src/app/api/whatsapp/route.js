import twilio from 'twilio';
import { NextResponse } from 'next/server';
import { requireSession } from '../../../../lib/verifyAdminSession.js';
import { ShowAdminPageTo } from '../../utils/constants';

// Test WhatsApp sender. Admin only. Credentials come from the environment:
//   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM (e.g. +14155238886)
export async function POST(request) {
    const auth = await requireSession(request, ShowAdminPageTo);
    if (auth.response) return auth.response;

    const { TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM } = process.env;
    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_WHATSAPP_FROM) {
        return NextResponse.json({ success: false, message: 'WhatsApp is not configured.' }, { status: 503 });
    }

    const { phone } = await request.json().catch(() => ({}));
    if (typeof phone !== 'string' || !/^\+\d{8,15}$/.test(phone)) {
        return NextResponse.json({ success: false, message: 'Phone must be in +923001234567 format.' }, { status: 400 });
    }

    try {
        const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
        await client.messages.create({
            from: `whatsapp:${TWILIO_WHATSAPP_FROM}`,
            body: 'Hello, this is a test message from Twilio!',
            to: `whatsapp:${phone}`,
        });
        return NextResponse.json({ success: true, message: 'Message sent!' });
    } catch (error) {
        console.error('whatsapp error:', error);
        return NextResponse.json({ success: false, message: 'Message could not be sent.' }, { status: 500 });
    }
}
