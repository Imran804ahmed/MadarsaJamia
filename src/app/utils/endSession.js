// Logs out on the server (deletes the session) and clears the stored login from this browser.
// Safe to call when nobody is logged in.
const SESSION_KEYS = ['token', 'session_id', 'user_email', 'userDetails'];

export function endSession() {
    try {
        const parsed = JSON.parse(localStorage.getItem('userDetails') || '{}');
        if (parsed.email_id && parsed.session_id) {
            fetch('/api/logout', {
                method: 'POST',
                keepalive: true, // still sent while the page navigates away
                headers: { 'x-email-id': parsed.email_id, 'x-session-id': parsed.session_id },
            }).catch(() => { });
        }
    } catch { /* ignore malformed storage */ }
    SESSION_KEYS.forEach(k => localStorage.removeItem(k));
}
