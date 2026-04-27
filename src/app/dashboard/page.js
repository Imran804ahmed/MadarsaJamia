'use client';
import styles from './DashboardPage.module.css';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import SessionGuard from "../components/SessionGuard";

export default function DashboardPage() {
    const router = useRouter();

    useEffect(() => {
        const checkSession = async () => {
            const local = localStorage.getItem("userDetails");
            if (!local) {
                localStorage.clear();
                router.push("/");
                return;
            }

            const { email_id, session_id, expires_at } = JSON.parse(local);

            // const res = await fetch('/portal/api/session', {
            const res = await fetch('api/session', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email_id, session_id, expires_at })
            });

            const data = await res.json();
            console.log("Session Check Result:", data);

            if (!data.correct_user) {
                localStorage.clear();
                router.push("/");
                return;
            }

            if (data.timeout) {
                alert("Session Expired. Please login again.");
                localStorage.clear();
                router.push("/");
                return;
            }

            // Still valid — continue to dashboard etc.
        };
        // checkSession()
    }, [])

    const GotoAdmissionForms = (e) => {
        e.preventDefault();
        router.push('/AdmissionForms');
    };
    const GotoNazraStudents = (e) => {
        e.preventDefault();
        router.push('/NazraStudents');
    };
    const GotoHifzStudents = (e) => {
        e.preventDefault();
        router.push('/HifzStudents');
    };
    const GotoMorningStudents = (e) => {
        e.preventDefault();
        router.push('/MorningStudents');
    };
    const GotoEveningStudents = (e) => {
        e.preventDefault();
        router.push('/EveningStudents');
    };
    const GotoFinances = (e) => {
        e.preventDefault();
        // router.push('/Finances/GenerateReceipt');
        router.push('/Finances');
    };

    const handleLogout = () => {
        // Remove tokens or user info
        // localStorage.removeItem('token');
        // localStorage.removeItem('user');

        // Optionally clear cookies if used
        // document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";

        // Redirect to login page
        localStorage.clear();
        router.push("/");
    };



    return (
        <SessionGuard>

            <main className={styles.container}>
                <div className={styles.sidebar}>
                    <h2 className={styles.sidebarTitle}>Dashboard</h2>
                    <ul>
                        <li><a href="#Nazara" className={styles.sidebarLink}>Nazara Student</a></li>
                        <li><a href="#Hifz" className={styles.sidebarLink}>Hifz Student</a></li>
                        <li><a href="#MorningStd" className={styles.sidebarLink}>Morning Student</a></li>
                        <li><a href="#EveningStd" className={styles.sidebarLink}>Evening Student</a></li>
                        <li><a href="#MorningTech" className={styles.sidebarLink}>Morning Teacher</a></li>
                        <li><a href="#EveningTech" className={styles.sidebarLink}>Evening Teacher</a></li>
                        {/* <li>
                            <a
                                onClick={goToFinancesSummary}
                                className={styles.sidebarLink}
                                style={{ cursor: 'pointer' }}
                            >
                                Finances Summary
                            </a>
                        </li> */}
                        <li>
                            <a href="#" onClick={handleLogout} className={styles.sidebarLink}>
                                Logout
                            </a>
                        </li>
                    </ul>
                </div>

                <div className={styles.dashboard}>
                    {/* <h1 className={styles.pageTitle}>Welcome to Your Dashboard</h1> */}

                    <div className={styles.cardsContainerTop}>
                        <div
                            className={styles.cardTop}
                            style={{
                                // backgroundColor: 'green',
                                backgroundColor: '#c0392b',
                                display: 'flex',          // Enables flex layout
                                justifyContent: 'space-around', // Optional: space between text and image
                                alignItems: 'center',     // Optional: vertically center items
                                padding: '20px'           // Optional: spacing
                            }}
                        >
                            <div
                                className={styles.cardImageTop}
                                style={{
                                    // backgroundColor: 'red',
                                    // backgroundImage: "url('https://cdn-icons-png.flaticon.com/512/3135/3135755.png')",
                                    backgroundImage: "url('/portal/graduated-icon.png')",
                                    backgroundSize: 'contain',
                                    backgroundRepeat: 'no-repeat',
                                    backgroundPosition: 'center',
                                    width: '50%', // adjust as needed
                                    height: '100%' // adjust as needed
                                }}
                            ></div>
                            <div
                                className={styles.cardContentTop}
                                style={{ color: 'white', padding: '0px' }}
                            >
                                <h3>Total Students</h3>
                                <p>350+</p>

                            </div>
                        </div>

                        {/* Second Card */}
                        <div
                            className={styles.cardTop}
                            style={{
                                // backgroundColor: 'green',
                                backgroundColor: '#f5b041',
                                display: 'flex',          // Enables flex layout
                                justifyContent: 'space-around', // Optional: space between text and image
                                alignItems: 'center',     // Optional: vertically center items
                                padding: '20px'           // Optional: spacing
                            }}
                        >
                            <div
                                className={styles.cardImageTop}
                                style={{
                                    // backgroundColor: 'red',

                                    backgroundImage: "url('/portal/teacher-icon.png')",
                                    // backgroundImage: "url('https://cdn-icons-png.flaticon.com/512/1995/1995574.png')",
                                    backgroundSize: 'contain',
                                    backgroundRepeat: 'no-repeat',
                                    backgroundPosition: 'center',
                                    width: '50%', // adjust as needed
                                    height: '100%' // adjust as needed
                                }}
                            ></div>
                            <div
                                className={styles.cardContentTop}
                                style={{ color: 'white', padding: '0px' }}
                            >
                                <h3>Total Teachers</h3>
                                <p>25+</p>

                            </div>
                        </div>

                        {/* Third Card */}
                        <div
                            className={styles.cardTop}
                            style={{
                                // backgroundColor: 'green',
                                backgroundColor: '#2e86c1',
                                display: 'flex',          // Enables flex layout
                                justifyContent: 'space-around', // Optional: space between text and image
                                alignItems: 'center',     // Optional: vertically center items
                                padding: '20px'           // Optional: spacing
                            }}
                        >
                            <div
                                className={styles.cardImageTop}
                                style={{
                                    // backgroundColor: 'red',
                                    backgroundImage: "url('/portal/chest-icon.png')",
                                    // backgroundImage: "url('https://www.pngmart.com/files/23/Gift-Icon-PNG-Isolated-HD.png')",
                                    backgroundSize: 'contain',
                                    backgroundRepeat: 'no-repeat',
                                    backgroundPosition: 'center',
                                    width: '50%', // adjust as needed
                                    height: '120%' // adjust as needed
                                }}
                            ></div>
                            <div
                                className={styles.cardContentTop}
                                style={{ color: 'white', padding: '0px' }}
                            >
                                <h3>Total Donors</h3>
                                <p>12+</p>

                            </div>
                        </div>

                    </div>




                    <div className={styles.cardsContainer}>

                        {/* <div className={styles.card} onClick={GotoAdmissionForms} style={{ cursor: 'pointer' }}>
                            <div className={styles.cardImage} style={{
                                backgroundImage: "url(https://icons.veryicon.com/png/o/education-technology/education-5/admission-4.png)",
                                backgroundSize: "60%",
                                backgroundRepeat: 'no-repeat',
                                borderBottom: "5px solid #f5b041",
                            }}></div>
                            <p className={styles.cardTitle} style={{ color: '#f5b041' }}>Admission Form</p>
                        </div> */}

                        <div className={styles.card} onClick={GotoNazraStudents}>
                            <div className={styles.cardImage} style={{
                                backgroundImage: "url(https://www.freeiconspng.com/uploads/quran-icon-png-7.png)",
                                backgroundSize: "45%",
                                backgroundRepeat: 'no-repeat',
                                borderBottom: "5px solid #34495e",
                            }}></div>
                            <p className={styles.cardTitle} style={{ color: '#34495e' }}>Nazrah Students</p>
                        </div>

                        <div className={styles.card} onClick={GotoHifzStudents}>
                            <div className={styles.cardImage} style={{
                                backgroundImage: "url(https://static.vecteezy.com/system/resources/previews/022/786/969/non_2x/3d-render-of-holy-quran-on-podium-display-suitable-for-ramadan-mubarak-or-islamic-illustration-free-png.png)",
                                backgroundSize: "60%",
                                backgroundRepeat: 'no-repeat',
                                borderBottom: "5px solid #196f3d",
                            }}></div>
                            <p className={styles.cardTitle} style={{ color: '#196f3d' }}>Hifz Students</p>
                        </div>

                        <div className={styles.card} onClick={GotoMorningStudents}>
                            <div className={styles.cardImage} style={{
                                // backgroundImage: "url(https://bedaya.academy/storage/courses/January2023/JEKyQwiub1GvDRFWwNhl.png)",
                                backgroundImage: "url('/portal/morning-icon.png')",
                                backgroundSize: "50%",
                                backgroundRepeat: 'no-repeat',
                                borderBottom: "5px solid rgb(166, 120, 5)",
                            }}></div>
                            <p className={styles.cardTitle} style={{ color: 'rgb(166, 120, 5)' }}>Morning Students</p>
                        </div>

                        <div className={styles.card} onClick={GotoEveningStudents}>
                            <div className={styles.cardImage} style={{
                                backgroundImage: "url(https://png.pngtree.com/png-clipart/20250101/original/pngtree-the-day-the-students-sat-reading-the-koran-vector-png-image_18543057.png)",
                                backgroundSize: "65%",
                                backgroundRepeat: 'no-repeat',
                                borderBottom: "5px solid rgb(4, 71, 21)",
                            }}></div>
                            <p className={styles.cardTitle} style={{ color: 'rgb(4, 71, 21)' }}>Evening Students</p>
                        </div>

                        <div className={styles.card}>
                            <div className={styles.cardImage} style={{
                                backgroundImage: "url(https://png.pngtree.com/png-vector/20231111/ourmid/pngtree-muslim-islamic-teacher-teaching-student-png-image_10559403.png)",
                                backgroundSize: "50%",
                                backgroundRepeat: 'no-repeat',
                                borderBottom: "5px solid rgba(199, 102, 23, 0.94)",
                            }}></div>
                            <p className={styles.cardTitle} style={{ color: 'rgba(199, 102, 23, 0.94)' }}>Teachers</p>
                        </div>

                        <div className={styles.card} onClick={GotoFinances}>
                            <div className={styles.cardImage} style={{
                                backgroundImage: "url(https://clipart-library.com/image_gallery2/Finance-PNG-File.png)",
                                backgroundSize: "50%",
                                backgroundRepeat: 'no-repeat',
                                borderBottom: "5px solid rgba(240, 131, 41, 0.94)",
                            }}></div>
                            <p className={styles.cardTitle} style={{ color: 'rgba(240, 131, 41, 0.94)' }}>Finances</p>
                        </div>


                    </div>
                </div>
            </main>
        </SessionGuard>
    );
}
