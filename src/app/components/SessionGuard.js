"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function SessionGuard({ children }) {
    const router = useRouter();
    const [checking, setChecking] = useState(true);

    useEffect(() => {
        const checkSession = async () => {
            try {
                const local = localStorage.getItem("userDetails");
                // console.log("local--->", JSON.parse(local).session_status)
                // No local data -> clear and go to login
                if (!local) {
                    localStorage.clear();
                    router.push("/");
                    return;
                }

                // if (!JSON.parse(local).session_status) {
                //     return;
                // }

                const { email_id, session_id, expires_at } = JSON.parse(local);

                const res = await fetch("api/session", {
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
                setChecking(false);
            }
        };

        checkSession();
    }, [router]);

    // While checking session, you can show a loader or nothing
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
                Checking session...
            </div>
        );
    }

    return <>{children}</>;
}
