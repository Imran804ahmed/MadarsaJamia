'use client';
import styles from '../dashboard/DashboardPage.module.css';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import SessionGuard from '../components/SessionGuard';
import { ShowAdminPageTo, ShowAlGhaffarPageTo, hasRole } from '../utils/constants';

export default function AlGhaffarPage() {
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
        const localData = localStorage.getItem('userDetails');
        if (!localData) return;
        try {
            const parsed = JSON.parse(localData);
            const { user_roll, user_name, email_id } = parsed || {};
            if (user_roll) setUserRoll(user_roll);
            if (user_name && user_name.trim().length > 0) {
                const name = user_name.trim();
                setUserName(name);
                setUserInitial(name.charAt(0).toUpperCase());
            } else if (email_id && email_id.trim().length > 0) {
                setUserInitial(email_id.trim().charAt(0).toUpperCase());
            }
        } catch (error) {
            console.error('Failed to parse userDetails:', error);
        }
    }, []);

    const GotoNazraStudents = (e) => { e.preventDefault(); router.push('/NazraStudents'); };
    const GotoHifzStudents = (e) => { e.preventDefault(); router.push('/HifzStudents'); };
    const GotoMorningStudents = (e) => { e.preventDefault(); router.push('/MorningStudents'); };
    const GotoEveningStudents = (e) => { e.preventDefault(); router.push('/EveningStudents'); };
    const GotoFinances = (e) => { e.preventDefault(); router.push('/Finances'); };
    const GotoApplications = (e) => { e.preventDefault(); router.push('/Applications'); };
    const GotoManagement = (e) => { e.preventDefault(); router.push('/Management'); };
    const GotoHuffazSchooling = (e) => { e.preventDefault(); router.push('/AlGhaffar/HuffazSchooling'); };

    const handleLogout = () => {
        ['token', 'session_id', 'user_email', 'userDetails'].forEach(k => localStorage.removeItem(k));
        router.push('/');
    };

    return (
        <SessionGuard userRoll={ShowAlGhaffarPageTo}>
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
                        <a href="#Dashboard" className={styles.navItem} onClick={(e) => { e.preventDefault(); router.push('/dashboard'); }}>
                            <span className={styles.navIcon}>📊</span>
                            <span className={styles.navText}>Dashboard</span>
                        </a>
                        <a href="#Nazara" className={styles.navItem} onClick={GotoNazraStudents}>
                            <span className={styles.navIcon}>📖</span>
                            <span className={styles.navText}>Nazrah Student</span>
                        </a>
                        <a href="#Hifz" className={styles.navItem} onClick={GotoHifzStudents}>
                            <span className={styles.navIcon}>✨</span>
                            <span className={styles.navText}>Hifz Student</span>
                        </a>
                        <a href="#MorningStd" className={styles.navItem} onClick={GotoMorningStudents}>
                            <span className={styles.navIcon}>🌅</span>
                            <span className={styles.navText}>Morning Student</span>
                        </a>
                        <a href="#EveningStd" className={styles.navItem} onClick={GotoEveningStudents}>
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
                        <a href="#Applications" className={styles.navItem} onClick={GotoApplications}>
                            <span className={styles.navIcon}>📩</span>
                            <span className={styles.navText}>Applications</span>
                        </a>
                        <a href="#AlGhaffar" className={`${styles.navItem} ${styles.active}`}>
                            <span className={styles.navIcon}>🕌</span>
                            <span className={styles.navText}>Al-Ghaffar Branch</span>
                        </a>
                        {hasRole(userRoll, ShowAdminPageTo) && (
                            <a href="#Management" className={styles.navItem} onClick={GotoManagement}>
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
                                <h1 className={styles.pageTitle}>Al-Ghaffar Sub Branch</h1>
                                <p className={styles.pageSubtitle}>
                                    Al-Ghaffar Jamia Sub Branch
                                    <span className={styles.subtitleIcon}>🕌</span>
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
                        <section className={styles.modulesSection}>
                            <h2 className={styles.sectionTitle}>Al-Ghaffar Branch Modules</h2>
                            <div className={styles.modulesGrid}>
                                <div className={styles.moduleCard} onClick={GotoHifzStudents}>
                                    <div className={styles.moduleIcon}>✨</div>
                                    <h3 className={styles.moduleTitle}>Hifz Students</h3>
                                    <p className={styles.moduleDesc}>Manage Quran memorization students</p>
                                </div>

                                <div className={styles.moduleCard} onClick={GotoHuffazSchooling}>
                                    <div className={styles.moduleIcon}>🏫</div>
                                    <h3 className={styles.moduleTitle}>Huffaz Schooling System</h3>
                                    <p className={styles.moduleDesc}>Manage Huffaz schooling program</p>
                                </div>
                            </div>
                        </section>
                    </div>
                </div>
            </main>
        </SessionGuard>
    );
}
