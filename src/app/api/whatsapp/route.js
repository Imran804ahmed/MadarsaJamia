import twilio from 'twilio';

// Your Twilio credentials (It's best to use environment variables)
// const accountSid = process.env.TWILIO_ACCOUNT_SID;
// const authToken = process.env.TWILIO_AUTH_TOKEN;
const accountSid = 'AC1ec26dd3af9e515355834c73fefb9e83';
const authToken = 'c388015d6beb22a7d19061b4d048dd5b';
const client = twilio(accountSid, authToken);

// Export the named handler for the POST request
export async function POST(req, res) {
    // Extract phone number from the request body
    const { phone } = await req.json();  // For Next.js 13+ you use .json() for body parsing

    try {
        // Send WhatsApp message with a simple hello message
        const message = await client.messages.create({
            from: 'whatsapp:+14155238886', // Your Twilio WhatsApp number
            body: 'Hello, this is a test message from Twilio!', // Message content
            to: `whatsapp:${phone}`, // The phone number to send the message to
        });

        // Return success response
        return new Response(
            JSON.stringify({ success: true, message: 'Message sent!' }),
            { status: 200 }
        );
    } catch (error) {
        // Return error response if something goes wrong
        return new Response(
            JSON.stringify({ success: false, message: error.message }),
            { status: 500 }
        );
    }
}

