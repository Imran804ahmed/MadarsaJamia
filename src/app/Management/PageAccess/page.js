'use client';
import styles from './PageAccess.module.css';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import SessionGuard from "../../components/SessionGuard";
import { ShowAdminPageTo } from '../../utils/constants';

const PAGE_URLS = {
    RequestForm:   '/portal/request',
    MornStdResult: '/portal/morn_std_result',
    EvenStdResult: '/portal/even_std_result',
    EvenStdCard:   '/portal/even_std_card',
    MornStdCard:   '/portal/morn_std_card',
};

// Exam periods available for MornStdResult / EvenStdResult — controls which result shows on the respective portal page
const RESULT_TYPE_PAGES = ['MornStdResult', 'EvenStdResult'];
const RESULT_EXAM_TYPES = [
    { value: 'yak', label: 'یک ماہی' },
    { value: 'sah', label: 'سہ ماہی' },
    { value: 'shash', label: 'ششماہی' },
];

const PAGE_ICONS = {
    HifzStudents:     { icon: '✨', color: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' },
    MorningStudents:  { icon: '🌅', color: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)' },
    EveningStudents:  { icon: '🌙', color: 'linear-gradient(135deg, #4facfe 0%, #0f3d66 100%)' },
    Finances:         { icon: '💰', color: 'linear-gradient(135deg, #1c7f62 0%, #43e97b 100%)' },
    RequestForm:      { icon: '📝', color: 'linear-gradient(135deg, #f7971e 0%, #ffd200 100%)' },
    MornStdResult:    { icon: '🌄', color: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' },
    EvenStdResult:    { icon: '🌃', color: 'linear-gradient(135deg, #4776e6 0%, #8e54e9 100%)' },
    EvenStdCard:      { icon: '🪪', color: 'linear-gradient(135deg, #2980b9 0%, #1c5f8c 100%)' },
    MornStdCard:      { icon: '🪪', color: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)' },
};

export default function PageAccessPage() {
    const router = useRouter();
    const [pages, setPages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [userInitial, setUserInitial] = useState('A');
    const [userRoll, setUserRoll] = useState('admin');

    useEffect(() => {
        const localData = localStorage.getItem('userDetails');
        if (localData) {
            try {
                const parsed = JSON.parse(localData);
                if (parsed.user_name) setUserInitial(parsed.user_name.charAt(0).toUpperCase());
                if (parsed.user_roll) setUserRoll(parsed.user_roll);
            } catch { }
        }
        fetchPages();
    }, []);

    const fetchPages = async () => {
        setLoading(true);
        try {
            const res = await fetch('/portal/api/admin/page-settings');
            const data = await res.json();
            const ALLOWED = ['RequestForm', 'MornStdResult', 'EvenStdResult', 'EvenStdCard', 'MornStdCard'];
            if (data.success) setPages(data.data.filter(p => ALLOWED.includes(p.page_name)));
            else setError('Failed to load page settings.');
        } catch {
            setError('Failed to load page settings.');
        } finally {
            setLoading(false);
        }
    };

    const handleToggle = async (page_name, currentActive) => {
        const newActive = currentActive === 1 ? 0 : 1;
        setError('');
        setSuccess('');
        try {
            const res = await fetch('/portal/api/admin/page-settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ page_name, is_active: newActive }),
            });
            const data = await res.json();
            if (data.success) {
                setSuccess(`Page ${newActive === 1 ? 'activated' : 'deactivated'} successfully.`);
                setPages(prev =>
                    prev.map(p => p.page_name === page_name ? { ...p, is_active: newActive } : p)
                );
            } else {
                setError(data.error || 'Failed to update page.');
            }
        } catch {
            setError('Network error. Please try again.');
        }
    };

    const handleResultTypeChange = async (page_name, result_exam_type) => {
        setError('');
        setSuccess('');
        const prevPages = pages;
        setPages(prev => prev.map(p => p.page_name === page_name ? { ...p, result_exam_type } : p));
        try {
            const res = await fetch('/portal/api/admin/page-settings', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ page_name, result_exam_type }),
            });
            const data = await res.json();
            if (data.success) {
                setSuccess('Result type updated successfully.');
            } else {
                setPages(prevPages);
                setError(data.error || 'Failed to update result type.');
            }
        } catch {
            setPages(prevPages);
            setError('Network error. Please try again.');
        }
    };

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
                        <a href="#" className={styles.navItem} onClick={(e) => { e.preventDefault(); router.push('/Management'); }}>
                            <span className={styles.navIcon}>⚙️</span>
                            <span className={styles.navText}>Management</span>
                        </a>
                        <a href="#" className={`${styles.navItem} ${styles.active}`}>
                            <span className={styles.navIcon}>📄</span>
                            <span className={styles.navText}>Active / Inactive Pages</span>
                        </a>
                        <a href="#" className={styles.navItem} onClick={(e) => { e.preventDefault(); router.push('/AdminPanel'); }}>
                            <span className={styles.navIcon}>🛡️</span>
                            <span className={styles.navText}>Admin Panel</span>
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
                                <h1 className={styles.pageTitle}>Active / Inactive Pages</h1>
                                <p className={styles.pageSubtitle}>Enable or disable portal module pages</p>
                            </div>
                        </div>
                        <div className={styles.headerRight}>
                            <div className={styles.profileBlock}>
                                <div className={styles.profileAvatar}>{userInitial}</div>
                                <span className={styles.profileRole}>{userRoll}</span>
                            </div>
                        </div>
                    </header>

                    <div className={styles.content}>
                        {error && <div className={styles.alertError}>{error}</div>}
                        {success && <div className={styles.alertSuccess}>{success}</div>}

                        {loading ? (
                            <p className={styles.loadingText}>Loading...</p>
                        ) : (
                            <div className={styles.cardsGrid}>
                                {pages.map((p) => {
                                    const meta = PAGE_ICONS[p.page_name] || { icon: '📄', color: '#e8ecf1' };
                                    return (
                                        <div key={p.page_name} className={`${styles.pageCard} ${p.is_active === 0 ? styles.inactive : ''}`}>
                                            <div className={styles.cardIconWrap}>
                                                <div className={styles.cardIcon} style={{ background: meta.color }}>
                                                    {meta.icon}
                                                </div>
                                            </div>
                                            <div className={styles.cardBody}>
                                                <h3 className={styles.cardTitle}>{p.display_name}</h3>
                                                <span className={styles.cardUrl}>{PAGE_URLS[p.page_name]}</span>
                                            </div>
                                            {RESULT_TYPE_PAGES.includes(p.page_name) && (
                                                <div className={styles.resultTypeRow}>
                                                    <span className={styles.resultTypeLabel}>Result:</span>
                                                    <select
                                                        className={styles.resultTypeSelect}
                                                        value={p.result_exam_type || 'yak'}
                                                        onChange={(e) => handleResultTypeChange(p.page_name, e.target.value)}
                                                        dir="rtl"
                                                    >
                                                        {RESULT_EXAM_TYPES.map(t => (
                                                            <option key={t.value} value={t.value}>{t.label}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                            )}
                                            <div className={styles.cardFooter}>
                                                <span className={p.is_active === 1 ? styles.badgeActive : styles.badgeInactive}>
                                                    {p.is_active === 1 ? 'Active' : 'Inactive'}
                                                </span>
                                                <label className={styles.toggleSwitch} title={p.is_active === 1 ? 'Click to deactivate' : 'Click to activate'}>
                                                    <input
                                                        type="checkbox"
                                                        checked={p.is_active === 1}
                                                        onChange={() => handleToggle(p.page_name, p.is_active)}
                                                    />
                                                    <span className={styles.toggleSlider}></span>
                                                </label>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </SessionGuard>
    );
}
