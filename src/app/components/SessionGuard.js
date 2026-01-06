"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function SessionGuard({ children, userRoll }) {
    const router = useRouter();
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        if (!checking) return;  // Prevent running if already checked

        const checkSession = async () => {
            try {
                const local = localStorage.getItem("userDetails");
                console.log("local--->", local)
                // No local data -> clear and go to login
                if (!local) {
                    localStorage.clear();
                    router.push("/");
                    return;
                }

                const { email_id, session_id, expires_at } = JSON.parse(local);

                const res = await fetch("/portal/api/session", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email_id, session_id, expires_at }),
                });

                const data = await res.json();
                console.log("Session Check Result:", data);

                // Invalid user
                if (!data.correct_user) {
                    localStorage.clear();
                    router.push("/");
                    return;
                }


                if (!data.session_ID) {
                    localStorage.clear();
                    router.push("/");
                    return;
                }

                // Safely check user_roll and ensure it's defined
                const userRollFromData = data?.user_roll;

                if (userRoll && !userRoll.includes(userRollFromData)) {
                    alert("You do not have permission to access this page. Please contact the administrator.");
                    localStorage.clear();
                    router.push('/');
                    return;
                }

                if (!data.session_status) {
                    return;
                }

                // Timeout
                if (data.timeout) {
                    alert("Session Expired. Please login again.");
                    localStorage.clear();
                    router.push("/");
                    return;
                }

                // Still valid — just continue
            } catch (err) {
                console.error("Error checking session:", err);
                localStorage.clear();
                router.push("/");
                return;
            } finally {
                setChecking(false); // Set checking to false once session is validated
            }
        };

        checkSession();
    }, [checking, router]);  // Dependency array optimized to track checking state

    // While checking session, you can show a loader or nothing
    if (checking) {
        return (
            <div style={{
                minHeight: "100vh",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
            }}>
                <img
                    src="/portal/1203.gif"
                    alt="Loading..."
                    style={{ width: '50%', height: '50%' }} // Adjust size as needed
                />
            </div>
        );
    }

    return <>{children}</>;
}
