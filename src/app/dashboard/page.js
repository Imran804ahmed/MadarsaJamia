'use client';
import styles from './DashboardPage.module.css';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import SessionGuard from "../components/SessionGuard";
import { ShowAdminPageTo, hasRole } from '../utils/constants';

export default function DashboardPage() {
    const router = useRouter();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [userRoll, setUserRoll] = useState('Admin');
    const [userName, setUserName] = useState('User');
    const [userInitial, setUserInitial] = useState('A');

    useEffect(() => {
        if (typeof window !== 'undefined') {
            if (window.innerWidth >= 769) setSidebarOpen(true);
            const handleResize = () => {
                if (window.innerWidth >= 769) setSidebarOpen(true);
            };
            window.addEventListener('resize', handleResize);
            return () => window.removeEventListener('resize', handleResize);
        }
    }, []);

    useEffect(() => {
        if (typeof window !== 'undefined' && sidebarOpen && window.innerWidth <= 768) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => { document.body.style.overflow = ''; };
    }, [sidebarOpen]);

    useEffect(() => {
        const loadUserRoll = () => {
            const localData = localStorage.getItem('userDetails');
            if (!localData) {
                console.warn('userDetails not found in localStorage. Using default role and avatar.');
                return;
            }

            try {
                const parsed = JSON.parse(localData);
                const { user_roll, user_name, email_id } = parsed || {};

                if (user_roll) {
                    setUserRoll(user_roll);
                } else {
                    console.warn('user_roll not present in userDetails:', parsed);
                }

                if (user_name && typeof user_name === 'string' && user_name.trim().length > 0) {
                    const name = user_name.trim();
                    setUserName(name);
                    setUserInitial(name.charAt(0).toUpperCase());
                } else {
                    console.warn('user_name not present or invalid in userDetails:', parsed);

                    if (email_id && typeof email_id === 'string' && email_id.trim().length > 0) {
                        const email = email_id.trim();
                        setUserInitial(email.charAt(0).toUpperCase());
                    } else {
                        console.warn('email_id not present or invalid in userDetails:', parsed);
                    }
                }
            } catch (error) {
                console.error('Failed to parse userDetails from localStorage:', error, localData);
            }
        };

        loadUserRoll();
    }, []);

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

    const GotoAdminPanel = (e) => {
        e.preventDefault();
        router.push('/AdminPanel');
    };

    const GotoManagement = (e) => {
        e.preventDefault();
        router.push('/Management');
    };

    const GotoApplications = (e) => {
        e.preventDefault();
        router.push('/Applications');
    };

    const GotoAlGhaffar = (e) => {
        e.preventDefault();
        router.push('/AlGhaffar');
    };

    const handleLogout = () => {
        // Remove tokens or user info
        // localStorage.removeItem('token');
        // localStorage.removeItem('user');

        // Optionally clear cookies if used
        // document.cookie = "token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";

        // Redirect to login page
        ['token', 'session_id', 'user_email', 'userDetails'].forEach(k => localStorage.removeItem(k));
        router.push("/");
    };



    return (
        <SessionGuard>
            <main className={styles.container}>
                {sidebarOpen && (
                    <div
                        className={styles.sidebarOverlay}
                        onClick={() => setSidebarOpen(false)}
                        aria-hidden="true"
                    />
                )}
                <aside className={`${styles.sidebar} ${sidebarOpen ? styles.open : ''}`}>
                    <div className={styles.sidebarHeader}>
                        <div className={styles.brandLogo}>📚</div>
                        <h2 className={styles.brandName}>Jamia Ali<br />Madarsa</h2>
                    </div>

                    <nav className={styles.sidebarNav}>
                        <a href="#Dashboard" className={`${styles.navItem} ${styles.active}`}>
                            <span className={styles.navIcon}>📊</span>
                            <span className={styles.navText}>Dashboard</span>
                        </a>
                        <a href="#Nazara" className={styles.navItem} onClick={(e) => { e.preventDefault(); GotoNazraStudents(e); }}>
                            <span className={styles.navIcon}>📖</span>
                            <span className={styles.navText}>Nazrah Student</span>
                        </a>
                        <a href="#Hifz" className={styles.navItem} onClick={(e) => { e.preventDefault(); GotoHifzStudents(e); }}>
                            <span className={styles.navIcon}>✨</span>
                            <span className={styles.navText}>Hifz Student</span>
                        </a>
                        <a href="#MorningStd" className={styles.navItem} onClick={(e) => { e.preventDefault(); GotoMorningStudents(e); }}>
                            <span className={styles.navIcon}>🌅</span>
                            <span className={styles.navText}>Morning Student</span>
                        </a>
                        <a href="#EveningStd" className={styles.navItem} onClick={(e) => { e.preventDefault(); GotoEveningStudents(e); }}>
                            <span className={styles.navIcon}>🌙</span>
                            <span className={styles.navText}>Evening Student</span>
                        </a>
                        <a href="#MorningTech" className={styles.navItem}>
                            <span className={styles.navIcon}>👨‍🏫</span>
                            <span className={styles.navText}>Morning Teacher</span>
                        </a>
                        <a href="#EveningTech" className={styles.navItem}>
                            <span className={styles.navIcon}>👩‍🏫</span>
                            <span className={styles.navText}>Evening Teacher</span>
                        </a>
                        <a href="#Applications" className={styles.navItem} onClick={(e) => { e.preventDefault(); GotoApplications(e); }}>
                            <span className={styles.navIcon}>📩</span>
                            <span className={styles.navText}>Applications</span>
                        </a>
                        {hasRole(userRoll, ShowAdminPageTo) && (
                            <a href="#Management" className={styles.navItem} onClick={(e) => { e.preventDefault(); GotoManagement(e); }}>
                                <span className={styles.navIcon}>🛡️</span>
                                <span className={styles.navText}>Admin Panel</span>
                            </a>
                        )}
                    </nav>

                    <div className={styles.sidebarFooter}>
                        <a href="#" onClick={(e) => { e.preventDefault(); handleLogout(); }} className={styles.logoutBtn}>
                            <span className={styles.navIcon}>🚪</span>
                            <span className={styles.navText}>Logout</span>
                        </a>
                    </div>
                </aside>

                <div className={styles.mainContent}>
                    <header className={styles.header}>
                        <div className={styles.headerLeft}>
                            <button className={styles.menuToggle} onClick={() => setSidebarOpen(!sidebarOpen)}>
                                ☰
                            </button>
                            <div>
                                <h1 className={styles.pageTitle}>Dashboard</h1>
                                <p className={styles.pageSubtitle}>
                                    Welcome back, {userName}
                                    <span className={styles.subtitleIcon}>👋</span>
                                </p>
                            </div>
                        </div>
                        <div className={styles.headerRight}>
                            <div className={styles.searchBar}>
                                <span className={styles.searchIcon}>🔍</span>
                                <input
                                    type="text"
                                    placeholder="Search..."
                                    className={styles.searchInput}
                                />
                            </div>
                            <button className={styles.notificationBtn}>🔔</button>
                            <div className={styles.profileBlock}>
                                <div className={styles.profileAvatar}>{userInitial}</div>
                                <span className={styles.profileRole}>{userRoll.split(',').map(r => r.trim()).join(' · ')}</span>
                            </div>
                        </div>
                    </header>

                    <div className={styles.dashboard}>
                        <section className={styles.statsSection}>
                            {/* <h2 className={styles.sectionTitle}>Statistics</h2> */}
                            <div className={styles.statsGrid}>
                                <div className={styles.statCard}>
                                    <div className={styles.statIcon} style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>👥</div>
                                    <div className={styles.statContent}>
                                        <p className={styles.statLabel}>Total Students</p>
                                        <p className={styles.statNumber}>350+</p>
                                    </div>
                                </div>
                                <div className={styles.statCard}>
                                    <div className={styles.statIcon} style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' }}>👨‍🏫</div>
                                    <div className={styles.statContent}>
                                        <p className={styles.statLabel}>Total Teachers</p>
                                        <p className={styles.statNumber}>50+</p>
                                    </div>
                                </div>
                                <div className={styles.statCard}>
                                    <div className={styles.statIcon} style={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' }}>🤝</div>
                                    <div className={styles.statContent}>
                                        <p className={styles.statLabel}>Total Donors</p>
                                        <p className={styles.statNumber}>200+</p>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className={styles.modulesSection}>
                            <h2 className={styles.sectionTitle}>Modules</h2>
                            <div className={styles.modulesGrid}>
                                <div className={styles.moduleCard} onClick={GotoNazraStudents}>
                                    <div className={styles.moduleIcon}>📖</div>
                                    <h3 className={styles.moduleTitle}>Nazrah Students</h3>
                                    <p className={styles.moduleDesc}>Manage Quranic reading students</p>
                                </div>

                                <div className={styles.moduleCard} onClick={GotoHifzStudents}>
                                    <div className={styles.moduleIcon}>✨</div>
                                    <h3 className={styles.moduleTitle}>Hifz Students</h3>
                                    <p className={styles.moduleDesc}>Manage Quran memorization</p>
                                </div>

                                <div className={styles.moduleCard} onClick={GotoMorningStudents}>
                                    <div className={styles.moduleIcon}>🌅</div>
                                    <h3 className={styles.moduleTitle}>Morning Students</h3>
                                    <p className={styles.moduleDesc}>Track morning session</p>
                                </div>

                                <div className={styles.moduleCard} onClick={GotoEveningStudents}>
                                    <div className={styles.moduleIcon}>🌙</div>
                                    <h3 className={styles.moduleTitle}>Evening Students</h3>
                                    <p className={styles.moduleDesc}>Track evening session</p>
                                </div>

                                <div className={styles.moduleCard}>
                                    <div className={styles.moduleIcon}>👨‍🏫</div>
                                    <h3 className={styles.moduleTitle}>Teachers</h3>
                                    <p className={styles.moduleDesc}>Manage all instructors</p>
                                </div>

                                <div className={styles.moduleCard} onClick={GotoFinances}>
                                    <div className={styles.moduleIcon}>💰</div>
                                    <h3 className={styles.moduleTitle}>Finances</h3>
                                    <p className={styles.moduleDesc}>Manage financial records</p>
                                </div>

                                <div className={styles.moduleCard} onClick={GotoApplications}>
                                    <div className={styles.moduleIcon}>📩</div>
                                    <h3 className={styles.moduleTitle}>Applications</h3>
                                    <p className={styles.moduleDesc}>View queries &amp; complaints</p>
                                </div>

                                <div className={styles.moduleCard} onClick={GotoAlGhaffar}>
                                    <div className={styles.moduleIcon}>🕌</div>
                                    <h3 className={styles.moduleTitle}>Al-Ghaffar</h3>
                                    <p className={styles.moduleDesc}>Manage Al-Ghaffar branch modules</p>
                                </div>

                                {hasRole(userRoll, ShowAdminPageTo) && (
                                    <div className={styles.moduleCard} onClick={GotoManagement}>
                                        <div className={styles.moduleIcon}>🛡️</div>
                                        <h3 className={styles.moduleTitle}>Admin Panel</h3>
                                        <p className={styles.moduleDesc}>User access & page settings</p>
                                    </div>
                                )}
                            </div>
                        </section>
                    </div>
                </div>
            </main>
        </SessionGuard>
    );
}
