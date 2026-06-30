'use client';
import styles from './Applications.module.css';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import SessionGuard from "../components/SessionGuard";
import { ShowAdminPageTo, ShowApplicationsPageTo, hasRole } from '../utils/constants';

export default function ApplicationsPage() {
    const router = useRouter();
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [userRoll, setUserRoll] = useState('Admin');
    const [userName, setUserName] = useState('User');
    const [userInitial, setUserInitial] = useState('A');

    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [selected, setSelected] = useState(null);
    const [deleteConfirmId, setDeleteConfirmId] = useState(null);
    const [statusUpdating, setStatusUpdating] = useState(null);

    const getAuthHeaders = () => {
        try {
            const parsed = JSON.parse(localStorage.getItem('userDetails') || '{}');
            return {
                'Content-Type': 'application/json',
                'x-email-id':   parsed.email_id   || '',
                'x-session-id': parsed.session_id  || '',
            };
        } catch {
            return { 'Content-Type': 'application/json' };
        }
    };

    useEffect(() => {
        const localData = localStorage.getItem('userDetails');
        if (!localData) return;
        try {
            const parsed = JSON.parse(localData);
            if (parsed.user_roll) setUserRoll(parsed.user_roll);
            if (parsed.user_name && parsed.user_name.trim()) {
                setUserName(parsed.user_name.trim());
                setUserInitial(parsed.user_name.trim().charAt(0).toUpperCase());
            } else if (parsed.email_id) {
                setUserInitial(parsed.email_id.charAt(0).toUpperCase());
            }
        } catch { }
    }, []);

    useEffect(() => {
        fetchApplications();
    }, []);

    const fetchApplications = async () => {
        setLoading(true);
        try {
            const res = await fetch('/portal/api/applications', { headers: getAuthHeaders() });
            const data = await res.json();
            if (data.success) setApplications(data.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id) => {
        try {
            const res = await fetch('/portal/api/applications', {
                method: 'DELETE',
                headers: getAuthHeaders(),
                body: JSON.stringify({ id }),
            });
            const data = await res.json();
            if (data.success) {
                setApplications(prev => prev.filter(a => a.id !== id));
                if (selected?.id === id) setSelected(null);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setDeleteConfirmId(null);
        }
    };

    const handleStatusChange = async (id, status) => {
        setStatusUpdating(id);
        try {
            const res = await fetch('/portal/api/applications', {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify({ id, status }),
            });
            const data = await res.json();
            if (data.success) {
                setApplications(prev => prev.map(a => a.id === id ? { ...a, status } : a));
                if (selected?.id === id) setSelected(prev => ({ ...prev, status }));
            }
        } catch (err) {
            console.error(err);
        } finally {
            setStatusUpdating(null);
        }
    };

    const handleLogout = () => {
        ['token', 'session_id', 'user_email', 'userDetails'].forEach(k => localStorage.removeItem(k));
        router.push('/');
    };

    const filtered = filter === 'all' ? applications : applications.filter(a => a.status === filter);

    const counts = {
        all: applications.length,
        pending: applications.filter(a => a.status === 'pending').length,
        reviewed: applications.filter(a => a.status === 'reviewed').length,
        resolved: applications.filter(a => a.status === 'resolved').length,
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        return new Date(dateStr).toLocaleDateString('en-PK', {
            day: '2-digit', month: 'short', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
        });
    };

    const statusBadgeClass = (status) => {
        if (status === 'pending') return styles.badgePending;
        if (status === 'reviewed') return styles.badgeReviewed;
        return styles.badgeResolved;
    };

    const typeBadgeClass = (type) => {
        if (type === 'Complaint') return styles.typeComplaint;
        if (type === 'Suggestion') return styles.typeSuggestion;
        return styles.typeQuery;
    };

    return (
        <SessionGuard userRoll={ShowApplicationsPageTo}>
            <main className={styles.container}>
                {/* Sidebar */}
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
                        <a href="#Nazara" className={styles.navItem} onClick={(e) => { e.preventDefault(); router.push('/NazraStudents'); }}>
                            <span className={styles.navIcon}>📖</span>
                            <span className={styles.navText}>Nazrah Student</span>
                        </a>
                        <a href="#Hifz" className={styles.navItem} onClick={(e) => { e.preventDefault(); router.push('/HifzStudents'); }}>
                            <span className={styles.navIcon}>✨</span>
                            <span className={styles.navText}>Hifz Student</span>
                        </a>
                        <a href="#MorningStd" className={styles.navItem} onClick={(e) => { e.preventDefault(); router.push('/MorningStudents'); }}>
                            <span className={styles.navIcon}>🌅</span>
                            <span className={styles.navText}>Morning Student</span>
                        </a>
                        <a href="#EveningStd" className={styles.navItem} onClick={(e) => { e.preventDefault(); router.push('/EveningStudents'); }}>
                            <span className={styles.navIcon}>🌙</span>
                            <span className={styles.navText}>Evening Student</span>
                        </a>
                        <a href="#Applications" className={`${styles.navItem} ${styles.active}`}>
                            <span className={styles.navIcon}>📩</span>
                            <span className={styles.navText}>Applications</span>
                            {counts.pending > 0 && (
                                <span className={styles.navBadge}>{counts.pending}</span>
                            )}
                        </a>
                        {hasRole(userRoll, ShowAdminPageTo) && (
                            <a href="#Management" className={styles.navItem} onClick={(e) => { e.preventDefault(); router.push('/Management'); }}>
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

                {/* Main Content */}
                <div className={styles.mainContent}>
                    <header className={styles.header}>
                        <div className={styles.headerLeft}>
                            <button className={styles.menuToggle} onClick={() => setSidebarOpen(!sidebarOpen)}>☰</button>
                            <div>
                                <h1 className={styles.pageTitle}>Applications</h1>
                                <p className={styles.pageSubtitle}>
                                    Received queries &amp; complaints
                                    <span className={styles.subtitleIcon}>📩</span>
                                </p>
                            </div>
                        </div>
                        <div className={styles.headerRight}>
                            <button
                                className={styles.newRequestBtn}
                                onClick={() => window.open('/portal/request', '_blank')}
                            >
                                + New Request / نئی درخواست
                            </button>
                            <div className={styles.profileBlock}>
                                <div className={styles.profileAvatar}>{userInitial}</div>
                                <span className={styles.profileRole}>{userRoll.split(',').map(r => r.trim()).join(' · ')}</span>
                            </div>
                        </div>
                    </header>

                    <div className={styles.pageBody}>
                        {/* Filter Tabs */}
                        <div className={styles.filterRow}>
                            {['all', 'pending', 'reviewed', 'resolved'].map(tab => (
                                <button
                                    key={tab}
                                    className={`${styles.filterTab} ${filter === tab ? styles.filterTabActive : ''}`}
                                    onClick={() => setFilter(tab)}
                                >
                                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                                    <span className={styles.filterCount}>{counts[tab]}</span>
                                </button>
                            ))}
                        </div>

                        {/* Table */}
                        {loading ? (
                            <div className={styles.loadingWrap}>
                                <p className={styles.loadingText}>Loading applications...</p>
                            </div>
                        ) : filtered.length === 0 ? (
                            <div className={styles.emptyWrap}>
                                <div className={styles.emptyIcon}>📭</div>
                                <p className={styles.emptyText}>No applications found.</p>
                            </div>
                        ) : (
                            <div className={styles.tableWrap}>
                                <table className={styles.table}>
                                    <thead>
                                        <tr>
                                            <th>#</th>
                                            <th>Name</th>
                                            <th>Phone</th>
                                            <th>Type</th>
                                            <th>Subject</th>
                                            <th>Status</th>
                                            <th>Date</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {filtered.map((app, idx) => (
                                            <tr key={app.id} className={styles.tableRow}>
                                                <td className={styles.tdNum}>{idx + 1}</td>
                                                <td className={styles.tdName}>{app.full_name}</td>
                                                <td>{app.phone}</td>
                                                <td>
                                                    <span className={typeBadgeClass(app.type)}>
                                                        {app.type}
                                                    </span>
                                                </td>
                                                <td className={styles.tdSubject}>{app.subject}</td>
                                                <td>
                                                    <span className={`${styles.badge} ${statusBadgeClass(app.status)}`}>
                                                        {app.status}
                                                    </span>
                                                </td>
                                                <td className={styles.tdDate}>{formatDate(app.submitted_at)}</td>
                                                <td>
                                                    <div className={styles.actionBtns}>
                                                        <button
                                                            className={styles.viewBtn}
                                                            onClick={() => setSelected(app)}
                                                            title="View"
                                                        >
                                                            👁️
                                                        </button>
                                                        {hasRole(userRoll, ShowAdminPageTo) && (
                                                            <button
                                                                className={styles.deleteBtn}
                                                                onClick={() => setDeleteConfirmId(app.id)}
                                                                title="Delete"
                                                            >
                                                                🗑️
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </main>

            {/* View Modal */}
            {selected && (
                <div className={styles.modalOverlay} onClick={() => setSelected(null)}>
                    <div className={styles.modal} onClick={e => e.stopPropagation()}>
                        <button className={styles.modalClose} onClick={() => setSelected(null)}>✕</button>

                        <div className={styles.modalHeader}>
                            <span className={typeBadgeClass(selected.type)}>
                                {selected.type}
                            </span>
                            <h2 className={styles.modalTitle}>{selected.subject}</h2>
                            <p className={styles.modalDate}>{formatDate(selected.submitted_at)}</p>
                        </div>

                        <div className={styles.modalGrid}>

                            {/* ── Common ── */}
                            <div className={styles.modalField}>
                                <span className={styles.modalFieldLabel}>Full Name / اپنا نام</span>
                                <span className={styles.modalFieldValue}>{selected.full_name || '-'}</span>
                            </div>
                            <div className={styles.modalField}>
                                <span className={styles.modalFieldLabel}>Role / تعلق</span>
                                <span className={styles.modalFieldValue}>{selected.role || '-'}</span>
                            </div>

                            {/* ── Student Fields ── */}
                            {selected.role === 'Student' && (<>
                                <div className={styles.modalField}>
                                    <span className={styles.modalFieldLabel}>Father's Name / والد کا نام</span>
                                    <span className={styles.modalFieldValue}>{selected.father_name || '-'}</span>
                                </div>
                                <div className={styles.modalField}>
                                    <span className={styles.modalFieldLabel}>Shift / شفٹ</span>
                                    <span className={styles.modalFieldValue}>{selected.session || '-'}</span>
                                </div>
                                <div className={styles.modalField}>
                                    <span className={styles.modalFieldLabel}>Class / درجہ</span>
                                    <span className={styles.modalFieldValue}>{selected.class_name || '-'}</span>
                                </div>
                                <div className={styles.modalField}>
                                    <span className={styles.modalFieldLabel}>Resident / رہائش</span>
                                    <span className={styles.modalFieldValue}>{selected.resident || '-'}</span>
                                </div>
                                <div className={styles.modalField}>
                                    <span className={styles.modalFieldLabel}>Roll Number / رول نمبر</span>
                                    <span className={styles.modalFieldValue}>{selected.roll_number || '-'}</span>
                                </div>
                            </>)}

                            {/* ── Teacher Fields ── */}
                            {selected.role === 'Teacher' && (<>
                                <div className={styles.modalField}>
                                    <span className={styles.modalFieldLabel}>Shift / شفٹ</span>
                                    <span className={styles.modalFieldValue}>{selected.session || '-'}</span>
                                </div>
                            </>)}

                            {/* ── Parent/Guardian Fields ── */}
                            {selected.role === 'Parent/Guardian' && (<>
                                <div className={styles.modalField}>
                                    <span className={styles.modalFieldLabel}>Phone / موبائل نمبر</span>
                                    <span className={styles.modalFieldValue}>{selected.phone || '-'}</span>
                                </div>
                                <div className={styles.modalField}>
                                    <span className={styles.modalFieldLabel}>Relationship / رشتہ</span>
                                    <span className={styles.modalFieldValue}>{selected.relationship || '-'}</span>
                                </div>
                                <div className={styles.modalField}>
                                    <span className={styles.modalFieldLabel}>Child's Name / بچے کا نام</span>
                                    <span className={styles.modalFieldValue}>{selected.child_name || '-'}</span>
                                </div>
                                <div className={styles.modalField}>
                                    <span className={styles.modalFieldLabel}>Child's Class / بچے کا درجہ</span>
                                    <span className={styles.modalFieldValue}>{selected.child_class || '-'}</span>
                                </div>
                                <div className={styles.modalField}>
                                    <span className={styles.modalFieldLabel}>Child's Shift / بچے کی شفٹ</span>
                                    <span className={styles.modalFieldValue}>{selected.child_session || '-'}</span>
                                </div>
                            </>)}

                            {/* ── Other Fields ── */}
                            {selected.role === 'Other' && (<>
                                <div className={styles.modalField}>
                                    <span className={styles.modalFieldLabel}>Phone / موبائل نمبر</span>
                                    <span className={styles.modalFieldValue}>{selected.phone || '-'}</span>
                                </div>
                            </>)}

                            {/* ── Status ── */}
                            <div className={styles.modalField}>
                                <span className={styles.modalFieldLabel}>Status</span>
                                <span className={`${styles.badge} ${statusBadgeClass(selected.status)}`}>
                                    {selected.status}
                                </span>
                            </div>
                            <div className={styles.modalField}>
                                <span className={styles.modalFieldLabel}>Submitted At</span>
                                <span className={styles.modalFieldValue}>{formatDate(selected.submitted_at)}</span>
                            </div>
                        </div>

                        <div className={styles.modalMessageLabel}>Message</div>
                        <p className={styles.modalMessage}>{selected.message}</p>

                        <div className={styles.modalActions}>
                            <span className={styles.modalActionsLabel}>Update Status:</span>
                            {['pending', 'reviewed', 'resolved'].map(s => (
                                <button
                                    key={s}
                                    className={`${styles.statusBtn} ${selected.status === s ? styles.statusBtnActive : ''}`}
                                    onClick={() => handleStatusChange(selected.id, s)}
                                    disabled={statusUpdating === selected.id || selected.status === s}
                                >
                                    {s}
                                </button>
                            ))}
                            {hasRole(userRoll, ShowAdminPageTo) && (
                                <button
                                    className={styles.modalDeleteBtn}
                                    onClick={() => { setDeleteConfirmId(selected.id); setSelected(null); }}
                                >
                                    Delete
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirm Modal */}
            {deleteConfirmId && (
                <div className={styles.modalOverlay} onClick={() => setDeleteConfirmId(null)}>
                    <div className={styles.confirmModal} onClick={e => e.stopPropagation()}>
                        <div className={styles.confirmIcon}>⚠️</div>
                        <h3 className={styles.confirmTitle}>Delete Application?</h3>
                        <p className={styles.confirmText}>This action cannot be undone.</p>
                        <div className={styles.confirmBtns}>
                            <button className={styles.cancelBtn} onClick={() => setDeleteConfirmId(null)}>Cancel</button>
                            <button className={styles.confirmDeleteBtn} onClick={() => handleDelete(deleteConfirmId)}>Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </SessionGuard>
    );
}
