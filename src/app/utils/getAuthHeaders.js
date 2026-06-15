// Returns headers for JSON fetch requests to protected API routes
export function getAuthHeaders() {
    try {
        const parsed = JSON.parse(localStorage.getItem('userDetails') || '{}');
        return {
            'Content-Type': 'application/json',
            'x-email-id':   parsed.email_id   || '',
            'x-session-id': parsed.session_id  || '',
        };
    } catch {
        return { 'Content-Type': 'application/json' };
    }
}

// Returns headers for FormData (multipart) fetch requests — no Content-Type
export function getAuthHeadersFormData() {
    try {
        const parsed = JSON.parse(localStorage.getItem('userDetails') || '{}');
        return {
            'x-email-id':   parsed.email_id   || '',
            'x-session-id': parsed.session_id  || '',
        };
    } catch {
        return {};
    }
}
