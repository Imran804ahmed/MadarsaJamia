"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { endSession } from '../utils/endSession';
import { useRouter } from "next/navigation";

const INACTIVITY_TIMEOUT = 10 * 60 * 1000;
const SESSION_REVALIDATE_INTERVAL = 10 * 60 * 1000; // periodic re-check so a tab left open still catches the 12h server-side session expiry
const SESSION_API_PATH = "/api/session";
const SESSION_GUARD_ON_STATUS = 1;
const SESSION_GUARD_OFF_STATUS = 0;
const PERMISSION_REDIRECT_DELAY = 10;

function PermissionDeniedModal({ countdown, onRedirect }) {
    return (
        <div style={{
            position: "fixed", inset: 0, zIndex: 9999,
            display: "flex", alignItems: "center", justifyContent: "center",
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            padding: "20px",
        }}>
            <div style={{
                background: "#ffffff",
                borderRadius: "24px",
                padding: "48px 40px 40px",
                maxWidth: "440px",
                width: "100%",
                textAlign: "center",
                boxShadow: "0 25px 60px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.1)",
                animation: "sgPopIn 0.3s cubic-bezier(0.34,1.56,0.64,1)",
            }}>
                {/* Icon */}
                <div style={{
                    width: "80px", height: "80px", borderRadius: "50%",
                    background: "linear-gradient(135deg, #fee2e2 0%, #fecaca 100%)",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    margin: "0 auto 24px",
                    boxShadow: "0 8px 24px rgba(239,68,68,0.25)",
                }}>
                    <svg width="38" height="38" viewBox="0 0 24 24" fill="none"
                        stroke="#dc2626" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                </div>

                {/* Title */}
                <h2 style={{
                    fontSize: "22px", fontWeight: "700", color: "#0f172a",
                    margin: "0 0 10px", letterSpacing: "-0.3px",
                }}>
                    Access Denied
                </h2>

                {/* Message */}
                <p style={{
                    fontSize: "15px", color: "#64748b", lineHeight: "1.6",
                    margin: "0 0 28px",
                }}>
                    You do not have permission to access this page.
                    <br />
                    Please contact the <strong style={{ color: "#374151" }}>administrator</strong>.
                </p>

                {/* Countdown ring */}
                <div style={{
                    display: "flex", alignItems: "center", justifyContent: "center",
                    gap: "8px", margin: "0 0 28px",
                    background: "#f8fafc", borderRadius: "12px",
                    padding: "12px 20px",
                    border: "1px solid #e2e8f0",
                }}>
                    <div style={{
                        width: "28px", height: "28px", borderRadius: "50%",
                        background: "linear-gradient(135deg, #ef4444, #dc2626)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        color: "#fff", fontSize: "12px", fontWeight: "700", flexShrink: 0,
                    }}>
                        {countdown}
                    </div>
                    <span style={{ fontSize: "13px", color: "#94a3b8" }}>
                        Redirecting to login in <strong style={{ color: "#64748b" }}>{countdown}s</strong>…
                    </span>
                </div>

                {/* Button */}
                <button
                    onClick={onRedirect}
                    style={{
                        width: "100%", padding: "13px 24px",
                        background: "linear-gradient(135deg, #ef4444 0%, #dc2626 100%)",
                        color: "#ffffff", border: "none", borderRadius: "12px",
                        fontSize: "15px", fontWeight: "600", cursor: "pointer",
                        boxShadow: "0 4px 14px rgba(220,38,38,0.4)",
                        transition: "transform 0.15s, box-shadow 0.15s",
                        letterSpacing: "0.1px",
                    }}
                    onMouseEnter={e => {
                        e.currentTarget.style.transform = "translateY(-1px)";
                        e.currentTarget.style.boxShadow = "0 6px 20px rgba(220,38,38,0.5)";
                    }}
                    onMouseLeave={e => {
                        e.currentTarget.style.transform = "translateY(0)";
                        e.currentTarget.style.boxShadow = "0 4px 14px rgba(220,38,38,0.4)";
                    }}
                >
                    Go to Login
                </button>
            </div>

            <style>{`
                @keyframes sgPopIn {
                    from { opacity: 0; transform: scale(0.88) translateY(16px); }
                    to   { opacity: 1; transform: scale(1)    translateY(0); }
                }
            `}</style>
        </div>
    );
}

export default function SessionGuard({ children, userRoll }) {
    const router = useRouter();

    const [checking, setChecking] = useState(true);
    const [isAuthorized, setIsAuthorized] = useState(false);
    const [isSessionGuardEnabled, setIsSessionGuardEnabled] = useState(false);
    const [permissionDenied, setPermissionDenied] = useState(false);
    const [countdown, setCountdown] = useState(PERMISSION_REDIRECT_DELAY);

    const inactivityTimerRef = useRef(null);

    const clearInactivityTimer = useCallback(() => {
        if (inactivityTimerRef.current) {
            clearTimeout(inactivityTimerRef.current);
            inactivityTimerRef.current = null;
        }
    }, []);

    const doRedirectToLogin = useCallback(() => {
        endSession();
        router.push("/");
    }, [router]);

    // Countdown ticker for the permission-denied modal
    useEffect(() => {
        if (!permissionDenied) return;
        if (countdown <= 0) { doRedirectToLogin(); return; }
        const t = setTimeout(() => setCountdown(c => c - 1), 1000);
        return () => clearTimeout(t);
    }, [permissionDenied, countdown, doRedirectToLogin]);

    const redirectToLogin = useCallback(
        (message) => {
            clearInactivityTimer();
            setIsAuthorized(false);
            setIsSessionGuardEnabled(false);

            if (message) {
                alert(message);
            }

            doRedirectToLogin();
        },
        [clearInactivityTimer, doRedirectToLogin]
    );

    const showPermissionDenied = useCallback(() => {
        clearInactivityTimer();
        setIsAuthorized(false);
        setIsSessionGuardEnabled(false);
        setChecking(false);
        setPermissionDenied(true);
    }, [clearInactivityTimer]);

    const logout = useCallback(() => {
        redirectToLogin("Session expired due to inactivity. Please login again.");
    }, [redirectToLogin]);

    const resetInactivityTimer = useCallback(() => {
        clearInactivityTimer();
        inactivityTimerRef.current = setTimeout(() => {
            logout();
        }, INACTIVITY_TIMEOUT);
    }, [clearInactivityTimer, logout]);

    useEffect(() => {
        if (checking || !isAuthorized || !isSessionGuardEnabled) {
            clearInactivityTimer();
            return undefined;
        }

        resetInactivityTimer();

        const events = ["mousedown", "mousemove", "keydown", "scroll", "touchstart", "click"];
        events.forEach(event => document.addEventListener(event, resetInactivityTimer));

        return () => {
            events.forEach(event => document.removeEventListener(event, resetInactivityTimer));
            clearInactivityTimer();
        };
    }, [checking, isAuthorized, isSessionGuardEnabled, resetInactivityTimer, clearInactivityTimer]);

    // Periodic re-check so a tab left open the whole time still gets logged out
    // once the server-side session lifetime (12h) elapses, without waiting for
    // the next page load/navigation.
    useEffect(() => {
        if (checking || !isAuthorized) return undefined;

        const interval = setInterval(async () => {
            try {
                const localUserDetails = localStorage.getItem("userDetails");
                if (!localUserDetails) { redirectToLogin(); return; }

                const { email_id, session_id } = JSON.parse(localUserDetails);
                if (!email_id || !session_id) { redirectToLogin(); return; }

                const response = await fetch(SESSION_API_PATH, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email_id, session_id }),
                });
                const data = await response.json().catch(() => ({}));

                if (!data.correct_user || data.timeout) {
                    redirectToLogin("Session expired. Please login again.");
                }
            } catch (error) {
                console.error("Error revalidating session:", error);
            }
        }, SESSION_REVALIDATE_INTERVAL);

        return () => clearInterval(interval);
    }, [checking, isAuthorized, redirectToLogin]);

    useEffect(() => {
        if (!checking) return undefined;

        let isMounted = true;

        const checkSession = async () => {
            try {
                const localUserDetails = localStorage.getItem("userDetails");

                if (!localUserDetails) { redirectToLogin(); return; }

                const { email_id, session_id } = JSON.parse(localUserDetails);
                if (!email_id || !session_id) { redirectToLogin(); return; }

                const response = await fetch(SESSION_API_PATH, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email_id, session_id }),
                });

                const data = await response.json().catch(() => ({}));

                if (!data.correct_user) { redirectToLogin(); return; }
                // The server enforces the session limits for every user, guard on or off.
                if (data.timeout) { redirectToLogin("Session expired. Please login again."); return; }

                const sessionStatus = Number(data.session_status);

                if (sessionStatus === SESSION_GUARD_OFF_STATUS) {
                    const allowedRoles = Array.isArray(userRoll) ? userRoll : [];
                    const userRoles = data.user_roll
                        ? data.user_roll.split(',').map(r => r.trim()).filter(Boolean)
                        : [];

                    if (allowedRoles.length > 0 && !userRoles.some(r => allowedRoles.includes(r))) {
                        if (isMounted) showPermissionDenied();
                        return;
                    }

                    clearInactivityTimer();
                    if (isMounted) { setIsSessionGuardEnabled(false); setIsAuthorized(true); }
                    return;
                }

                if (sessionStatus !== SESSION_GUARD_ON_STATUS) { redirectToLogin(); return; }
                if (!response.ok || !data.session_ID) { redirectToLogin(); return; }
                if (data.timeout) { redirectToLogin("Session expired. Please login again."); return; }

                const allowedRoles = Array.isArray(userRoll) ? userRoll : [];
                const userRoles = data.user_roll
                    ? data.user_roll.split(',').map(r => r.trim()).filter(Boolean)
                    : [];

                if (allowedRoles.length > 0 && !userRoles.some(r => allowedRoles.includes(r))) {
                    if (isMounted) showPermissionDenied();
                    return;
                }

                if (isMounted) { setIsSessionGuardEnabled(true); setIsAuthorized(true); }
            } catch (error) {
                console.error("Error checking session:", error);
                redirectToLogin();
            } finally {
                if (isMounted) setChecking(false);
            }
        };

        checkSession();
        return () => { isMounted = false; };
    }, [checking, redirectToLogin, showPermissionDenied, userRoll, clearInactivityTimer]);

    if (permissionDenied) {
        return <PermissionDeniedModal countdown={countdown} onRedirect={doRedirectToLogin} />;
    }

    if (checking) {
        return (
            <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <img src="/1203.gif" alt="Loading..." style={{ width: "50%", height: "50%" }} />
            </div>
        );
    }

    if (!isAuthorized) return null;

    return <>{children}</>;
}
