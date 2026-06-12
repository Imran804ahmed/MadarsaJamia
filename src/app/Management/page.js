'use client';
import styles from './Management.module.css';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import SessionGuard from "../components/SessionGuard";
import { ShowAdminPageTo } from '../utils/constants';

export default function ManagementPage() {
    const router = useRouter();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [userName, setUserName] = useState('User');
    const [userInitial, setUserInitial] = useState('A');
    const [userRoll, setUserRoll] = useState('admin');

    useEffect(() => {
        const localData = localStorage.getItem('userDetails');
        if (localData) {
            try {
                const parsed = JSON.parse(localData);
                if (parsed.user_name) {
                    setUserName(parsed.user_name);
                    setUserInitial(parsed.user_name.charAt(0).toUpperCase());
                }
                if (parsed.user_roll) setUserRoll(parsed.user_roll);
            } catch { }
        }
    }, []);

    const handleLogout = () => {
        ['token', 'session_id', 'user_email', 'userDetails'].forEach(k => localStorage.removeItem(k));
        router.push('/');
    };

    return (
        <SessionGuard userRoll={ShowAdminPageTo}>
            <main className={styles.container}>
                <aside className={`${styles.sidebar} ${sidebarOpen ? styles.open : ''}`}>
                    <div className={styles.sidebarHeader}>
                        <div className={styles.brandLogo}>📚</div>
                        <h2 className={styles.brandName}>Jamia Ali<br />Madarsa</h2>
                    </div>
                    <nav className={styles.sidebarNav}>
                        <a href="#" className={styles.navItem} onClick={(e) => { e.preventDefault(); router.push('/dashboard'); }}>
                            <span className={styles.navIcon}>📊</span>
                            <span className={styles.navText}>Dashboard</span>
                        </a>
                        <a href="#" className={`${styles.navItem} ${styles.active}`}>
                            <span className={styles.navIcon}>⚙️</span>
                            <span className={styles.navText}>Management</span>
                        </a>
                       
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
                            <button className={styles.menuToggle} onClick={() => setSidebarOpen(!sidebarOpen)}>☰</button>
                            <div>
                                <h1 className={styles.pageTitle}>Management</h1>
                                <p className={styles.pageSubtitle}>
                                    Welcome back, {userName} <span className={styles.subtitleIcon}>👋</span>
                                </p>
                            </div>
                        </div>
                        <div className={styles.headerRight}>
                            <div className={styles.profileBlock}>
                                <div className={styles.profileAvatar}>{userInitial}</div>
                                <span className={styles.profileRole}>{userRoll}</span>
                            </div>
                        </div>
                    </header>

                    <div className={styles.dashboard}>
                        <section className={styles.modulesSection}>
                            <h2 className={styles.sectionTitle}>Management Modules</h2>
                            <div className={styles.modulesGrid}>

                                <div className={styles.moduleCard} onClick={() => router.push('/AdminPanel')}>
                                    <div className={styles.moduleIcon} style={{ background: 'linear-gradient(135deg, #0f3d66 0%, #1c4d7c 100%)' }}>🛡️</div>
                                    <h3 className={styles.moduleTitle}>User Access</h3>
                                    <p className={styles.moduleDesc}>Add, edit or remove system users</p>
                                </div>

                                <div className={styles.moduleCard} onClick={() => router.push('/Management/PageAccess')}>
                                    <div className={styles.moduleIcon} style={{ background: 'linear-gradient(135deg, #1c7f62 0%, #14a37f 100%)' }}>📄</div>
                                    <h3 className={styles.moduleTitle}>Active or Inactive Pages</h3>
                                    <p className={styles.moduleDesc}>Enable or disable portal module pages</p>
                                </div>

                                <div className={styles.moduleCard} onClick={() => router.push('/AdminPanel?section=subjects')}>
                                    <div className={styles.moduleIcon} style={{ background: 'linear-gradient(135deg, #1c7f62 0%, #14a37f 100%)' }}>📚</div>
                                    <h3 className={styles.moduleTitle}>Subjects Setting</h3>
                                    <p className={styles.moduleDesc}>Add Numbers, change subject name, Skipped Subjects</p>
                                </div>

                            </div>
                        </section>
                    </div>
                </div>
            </main>
        </SessionGuard>
    );
}
