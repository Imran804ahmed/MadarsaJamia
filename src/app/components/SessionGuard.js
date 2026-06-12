"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const INACTIVITY_TIMEOUT = 10 * 60 * 1000; // 10 minutes
const SESSION_API_PATH = "/portal/api/session";
const SESSION_GUARD_ON_STATUS = 1;
const SESSION_GUARD_OFF_STATUS = 0;

export default function SessionGuard({ children, userRoll }) {
    const router = useRouter();

    const [checking, setChecking] = useState(true);
    const [isAuthorized, setIsAuthorized] = useState(false);
    const [isSessionGuardEnabled, setIsSessionGuardEnabled] = useState(false);

    const inactivityTimerRef = useRef(null);

    const clearInactivityTimer = useCallback(() => {
        if (inactivityTimerRef.current) {
            clearTimeout(inactivityTimerRef.current);
            inactivityTimerRef.current = null;
        }
    }, []);

    const redirectToLogin = useCallback(
        (message) => {
            clearInactivityTimer();

            setIsAuthorized(false);
            setIsSessionGuardEnabled(false);

            if (message) {
                alert(message);
            }

            ['token', 'session_id', 'user_email', 'userDetails'].forEach(k => localStorage.removeItem(k));
            router.push("/");
        },
        [clearInactivityTimer, router]
    );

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

        const events = [
            "mousedown",
            "mousemove",
            "keydown",
            "scroll",
            "touchstart",
            "click",
        ];

        events.forEach((event) => {
            document.addEventListener(event, resetInactivityTimer);
        });

        return () => {
            events.forEach((event) => {
                document.removeEventListener(event, resetInactivityTimer);
            });

            clearInactivityTimer();
        };
    }, [
        checking,
        isAuthorized,
        isSessionGuardEnabled,
        resetInactivityTimer,
        clearInactivityTimer,
    ]);

    useEffect(() => {
        if (!checking) return undefined;

        let isMounted = true;

        const checkSession = async () => {
            try {
                const localUserDetails = localStorage.getItem("userDetails");

                if (!localUserDetails) {
                    redirectToLogin();
                    return;
                }

                const { email_id, session_id } = JSON.parse(localUserDetails);

                if (!email_id || !session_id) {
                    redirectToLogin();
                    return;
                }

                const response = await fetch(SESSION_API_PATH, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        email_id,
                        session_id,
                    }),
                });

                const data = await response.json().catch(() => ({}));

                if (!data.correct_user) {
                    redirectToLogin();
                    return;
                }

                const sessionStatus = Number(data.session_status);

                /**
                 * Main logic:
                 * session_status = 0: guard/session-out logic is OFF.
                 * Skip timeout and inactivity checks, but still enforce role access.
                 */
                if (sessionStatus === SESSION_GUARD_OFF_STATUS) {
                    const allowedRoles = Array.isArray(userRoll) ? userRoll : [];
                    const currentUserRole = data.user_roll;

                    if (
                        allowedRoles.length > 0 &&
                        !allowedRoles.includes(currentUserRole)
                    ) {
                        redirectToLogin(
                            "You do not have permission to access this page. Please contact the administrator."
                        );
                        return;
                    }

                    clearInactivityTimer();

                    if (isMounted) {
                        setIsSessionGuardEnabled(false);
                        setIsAuthorized(true);
                    }

                    return;
                }

                /**
                 * session_status = 1: guard/session-out logic is ON.
                 * Enforce the API status, session_id, timeout, inactivity timer, and roles.
                 */
                if (sessionStatus !== SESSION_GUARD_ON_STATUS) {
                    redirectToLogin();
                    return;
                }

                if (!response.ok || !data.session_ID) {
                    redirectToLogin();
                    return;
                }

                if (data.timeout) {
                    redirectToLogin("Session expired. Please login again.");
                    return;
                }

                const allowedRoles = Array.isArray(userRoll) ? userRoll : [];
                const currentUserRole = data.user_roll;

                if (
                    allowedRoles.length > 0 &&
                    !allowedRoles.includes(currentUserRole)
                ) {
                    redirectToLogin(
                        "You do not have permission to access this page. Please contact the administrator."
                    );
                    return;
                }

                if (isMounted) {
                    setIsSessionGuardEnabled(true);
                    setIsAuthorized(true);
                }
            } catch (error) {
                console.error("Error checking session:", error);
                redirectToLogin();
            } finally {
                if (isMounted) {
                    setChecking(false);
                }
            }
        };

        checkSession();

        return () => {
            isMounted = false;
        };
    }, [checking, redirectToLogin, userRoll, clearInactivityTimer]);

    if (checking) {
        return (
            <div
                style={{
                    minHeight: "100vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                }}
            >
                <img
                    src="/portal/1203.gif"
                    alt="Loading..."
                    style={{
                        width: "50%",
                        height: "50%",
                    }}
                />
            </div>
        );
    }

    if (!isAuthorized) {
        return null;
    }

    return <>{children}</>;
}
