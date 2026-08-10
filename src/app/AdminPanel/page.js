'use client';
import styles from './AdminPanel.module.css';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useEffect, Suspense } from 'react';
import SessionGuard from "../components/SessionGuard";
import { ShowAdminPageTo } from '../utils/constants';
import { getAuthHeaders } from '../utils/getAuthHeaders.js';

const EyeIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
    </svg>
);

const EyeOffIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
);

// ── Subject Settings Constants ──────────────────────────────
const SUBJ_CLASSES = [
    { value: 'AlRawza', label: 'Al-Rawza — الروضة' },
    { value: 'Oula', label: 'Oula — اولی' }, { value: 'Sania', label: 'Sania — ثانیہ' },
    { value: 'Salisa', label: 'Salisa — ثالثہ' }, { value: 'Rabia', label: 'Rabia — رابعہ' },
    { value: 'Khamisa', label: 'Khamisa — خامسہ' }, { value: 'Sadisa', label: 'Sadisa — سادسہ' },
    { value: 'Sabia', label: 'Sabia — سابعہ' }, { value: 'Dorah', label: 'Dorah — دورہ' },
];
const SUBJ_EXAMS = [
    { value: 'yak', label: 'یک ماہی', maxMarks: 50 },
    { value: 'sah', label: 'سہ ماہی', maxMarks: 100 },
    { value: 'shash', label: 'ششماہی', maxMarks: 100 },
];
const CLASS_SUBJECTS_MORN = {
    AlRawza: ['الحوارات السهلة','دروس اللغة العربية','متن الاربعين , تحسين الخط','العربية للناشئين','روضة الادب','قرآنی عربی','القاموس المصور'],
    Oula: ['جمال القرآن','ارشاد الصرف','تمرین النحو','اقناع الضمیر','تمرین الصرف','الطریقۃ العصریہ','الفقہ المیسر'],
    Sania: ['تفسیر القرآن','علم الصیغہ','فوائد مکیہ / تجوید / املا / خوشخطی','قدوری اول','ہدایۃ النحو','القراءة الراشدہ / معلم الانشاء','تیسیر المنطق'],
    Salisa: ['تفسیر القرآن','قدوری ثانی','اصول الشاشی','کافیہ','نفحۃ العرب','شرح مائۃ عبد الرسول','شرح التہذیب'],
    Rabia: ['تفسیر القرآن','کنز جلد اول','مقامات','کنز جلد ثانی','نور الانوار','شرح جامی','قطبی'],
    Khamisa: ['تفسیر القرآن','ہدایہ جلد اول','مختصر المعانی اول','دیوان متنبی','مختصر المعانی ثانی','انتباھات مفیدہ','حسامی'],
    Sadisa: ['جلالین جلد اول','توضیح','ہدایہ جلد ثانی','کتاب الآثار','جلالین جلد ثانی','شرح العقائد و فہم فلکیات','دیوان حماسہ'],
    Sabia: ['تفسیر بیضاوی','ہدایہ جلد سوم','مشکوۃ جلد دوم','التبیان / آئینہ قادیانیت','نخبۃ الفکر / تیسیر مصطلح الحدیث','ہدایہ جلد چہارم','مشکوۃ جلد اول'],
    Dorah: ['ترمذی ثانی','بخاری اول','سنن نسائی و ابن ماجہ','بخاری ثانی','سنن ابو داؤد','مسلم','ترمذی اول','طحاوی شریف'],
};
const CLASS_SUBJECTS_EVEN = {
    Oula: ['علم الصرف','اجراء الصرف','تعلیم النحو','الطریقۃ العصریہ','تدریب النحو','الفقہ المیسر'],
    Sania: ['تفسیر القرآن','قدوری اول','فوائد مکیہ / تجوید / املا / خوشخطی','علم الصیغہ','ہدایۃ النحو','تیسیر المنطق','القراءة الراشدہ / معلم الانشاء'],
    Salisa: ['کافیہ','قدوری ثانی','اصول الشاشی','تفسیر القرآن','نفحۃ العرب','شرح التہذیب','شرح مائۃ عبد الرسول'],
    Rabia: ['تفسیر القرآن','کنز جلد ثانی','مقامات','قطبی','نور الانوار','شرح جامی','کنز جلد اول'],
    Khamisa: ['تفسیر القرآن','ہدایہ جلد اول','مختصر المعانی اول','دیوان متنبی','مختصر المعانی ثانی','انتباھات مفیدہ','حسامی'],
    Sadisa: ['کتاب الآثار','توضیح','ہدایہ جلد ثانی','جلالین جلد اول','جلالین جلد ثانی','شرح العقائد و فہم فلکیات','دیوان حماسہ'],
    Sabia: ['تفسیر بیضاوی','ہدایہ جلد سوم','مشکوۃ جلد دوم','التبیان / آئینہ قادیانیت','نخبۃ الفکر / تیسیر مصطلح الحدیث','مشکوۃ جلد اول','ہدایہ جلد چہارم'],
    Dorah: ['بخاری اول','بخاری ثانی','ترمذی اول','ترمذی ثانی','مسلم','سنن نسائی و ابن ماجہ','سنن ابو داؤد','طحاوی شریف'],
};
// Extra subject added to some classes' سہ ماہی (sah) exam only, right after that class's
// normal sah subjects — this pushes that class's ششماہی (shash) numbering one column later.
const EXTRA_SAH_SUBJECTS_MORN = {
    AlRawza: 'مضمون نویسی / اردو املا',
    Sania: 'مضمون نویسی / اردو املا', Salisa: 'مضمون نویسی / اردو املا', Rabia: 'مضمون نویسی / اردو املا',
    Khamisa: 'مضمون نویسی / اردو املا', Sadisa: 'مضمون نویسی / اردو املا', Sabia: 'مضمون نویسی / اردو املا', Dorah: 'مضمون نویسی / اردو املا',
};

const getAdminSubjects = (cls, exam, session) => {
    const map = session === 'evening' ? CLASS_SUBJECTS_EVEN : CLASS_SUBJECTS_MORN;
    const names = map[cls] || [];
    const isDorah = cls === 'Dorah';
    const sahStart = isDorah ? 9 : 8;
    const hasExtraSah = session !== 'evening' && !!EXTRA_SAH_SUBJECTS_MORN[cls];
    const extraSahField = `subj${sahStart + names.length}`;
    const shashStart = hasExtraSah ? sahStart + names.length + 1 : (isDorah ? 17 : 15);
    const starts = { yak: 1, sah: sahStart, shash: shashStart };
    const defaultMax = exam === 'yak' ? 50 : 100;
    const subjects = names.map((n, i) => ({ field: `subj${starts[exam] + i}`, name: n }));
    if (hasExtraSah && exam === 'sah') {
        subjects.push({ field: extraSahField, name: EXTRA_SAH_SUBJECTS_MORN[cls] });
    }
    return { subjects, defaultMax };
};

const ALL_ROLES = ['admin', 'editorMorn', 'editorEven', 'editorHifz', 'editorFin', 'editorApp', 'editorAlGhaffar'];

const EMPTY_FORM = {
    user_name: '',
    email_id: '',
    password: '',
    user_roll: '',
    session_status: '0',
};

const EMPTY_EDIT = {
    id: null,
    user_name: '',
    email_id: '',
    password: '',
    user_roll: '',
    session_status: '0',
};

export default function AdminPanelPage() {
    return (
        <Suspense fallback={<div>Loading...</div>}>
            <AdminPanelInner />
        </Suspense>
    );
}

function AdminPanelInner() {
    const router = useRouter();
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [formData, setFormData] = useState(EMPTY_FORM);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [showAddPassword, setShowAddPassword] = useState(false);
    const [showEditPassword, setShowEditPassword] = useState(false);

    // Edit modal state
    const [editData, setEditData] = useState(EMPTY_EDIT);
    const [editSubmitting, setEditSubmitting] = useState(false);
    const [editError, setEditError] = useState('');
    const [showEditModal, setShowEditModal] = useState(false);

    const [currentUserEmail, setCurrentUserEmail] = useState('');
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [userName, setUserName] = useState('User');
    const [userInitial, setUserInitial] = useState('A');
    const [userRoll, setUserRoll] = useState('admin');

    // ── Subject Settings State ──────────────────────────────
    const searchParams = useSearchParams();
    const [activeSection, setActiveSection] = useState(() => searchParams.get('section') === 'subjects' ? 'subjects' : 'users');
    const [subjSession, setSubjSession] = useState('');
    const [subjClass, setSubjClass] = useState('Oula');
    const [subjExam, setSubjExam] = useState('yak');
    const [subjSettings, setSubjSettings] = useState({ skipped_subjs: {}, subject_names: {}, subject_max_marks: {} });
    const [subjLoading, setSubjLoading] = useState(false);
    const [subjSaveStatus, setSubjSaveStatus] = useState(null);

    useEffect(() => {
        const localData = localStorage.getItem('userDetails');
        if (localData) {
            try {
                const parsed = JSON.parse(localData);
                if (parsed.email_id) setCurrentUserEmail(parsed.email_id);
                if (parsed.user_name) {
                    setUserName(parsed.user_name);
                    setUserInitial(parsed.user_name.charAt(0).toUpperCase());
                }
                if (parsed.user_roll) setUserRoll(parsed.user_roll);
            } catch { }
        }
        fetchUsers();
    }, []);

    useEffect(() => { if (subjSession) loadSubjSettings(subjClass, subjExam, subjSession); }, [subjClass, subjExam, subjSession]);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const res = await fetch('/portal/api/admin/users');
            const data = await res.json();
            if (data.success) setUsers(data.data);
        } catch {
            setError('Failed to load users.');
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleRoleToggle = (role) => {
        setFormData(prev => {
            const roles = prev.user_roll ? prev.user_roll.split(',').map(r => r.trim()).filter(Boolean) : [];
            const next = roles.includes(role) ? roles.filter(r => r !== role) : [...roles, role];
            return { ...prev, user_roll: next.join(',') };
        });
    };

    const handleEditRoleToggle = (role) => {
        setEditData(prev => {
            const roles = prev.user_roll ? prev.user_roll.split(',').map(r => r.trim()).filter(Boolean) : [];
            const next = roles.includes(role) ? roles.filter(r => r !== role) : [...roles, role];
            return { ...prev, user_roll: next.join(',') };
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        if (!formData.user_roll) {
            setError('Please select at least one role.');
            return;
        }
        setSubmitting(true);
        try {
            const res = await fetch('/portal/api/admin/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ...formData, session_status: Number(formData.session_status) }),
            });
            const data = await res.json();
            if (data.success) {
                setSuccess('User added successfully.');
                setFormData(EMPTY_FORM);
                setShowForm(false);
                fetchUsers();
            } else {
                setError(data.error || 'Failed to add user.');
            }
        } catch {
            setError('Network error. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const openEdit = (u) => {
        setEditData({
            id: u.id,
            user_name: u.user_name,
            email_id: u.email_id,
            password: '',
            user_roll: u.user_roll,
            session_status: String(u.session_status),
        });
        setEditError('');
        setShowEditModal(true);
    };

    const handleEditChange = (e) => {
        setEditData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        setEditError('');
        if (!editData.user_roll) {
            setEditError('Please select at least one role.');
            return;
        }
        setEditSubmitting(true);
        try {
            const payload = {
                id: editData.id,
                email_id: editData.email_id,
                user_roll: editData.user_roll,
                session_status: Number(editData.session_status),
            };
            if (editData.password.trim()) payload.password = editData.password.trim();
            // if password was cleared entirely, keep existing (don't send blank)

            const res = await fetch('/portal/api/admin/users', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (data.success) {
                setSuccess('User updated successfully.');
                setShowEditModal(false);
                setEditData(EMPTY_EDIT);
                fetchUsers();
            } else {
                setEditError(data.error || 'Failed to update user.');
            }
        } catch {
            setEditError('Network error. Please try again.');
        } finally {
            setEditSubmitting(false);
        }
    };

    const closeEditModal = () => {
        setShowEditModal(false);
        setEditData(EMPTY_EDIT);
        setEditError('');
        setShowEditPassword(false);
    };

    const handleToggleActive = async (id, email, currentActive) => {
        if (email === currentUserEmail) {
            alert('You cannot deactivate your own account.');
            return;
        }
        const newActive = currentActive === 1 ? 0 : 1;
        const action = newActive === 1 ? 'activate' : 'deactivate';
        if (!confirm(`Are you sure you want to ${action} this user?`)) return;
        setError('');
        setSuccess('');
        try {
            const res = await fetch('/portal/api/admin/users', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, is_active: newActive }),
            });
            const data = await res.json();
            if (data.success) {
                setSuccess(`User ${action}d successfully.`);
                fetchUsers();
            } else {
                setError(data.error || `Failed to ${action} user.`);
            }
        } catch {
            setError('Network error. Please try again.');
        }
    };

    const handleDelete = async (id, email) => {
        if (email === currentUserEmail) {
            alert('You cannot delete your own account.');
            return;
        }
        if (!confirm('Are you sure you want to delete this user?')) return;
        setError('');
        setSuccess('');
        try {
            const res = await fetch('/portal/api/admin/users', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id }),
            });
            const data = await res.json();
            if (data.success) {
                setSuccess('User deleted successfully.');
                fetchUsers();
            } else {
                setError(data.error || 'Failed to delete user.');
            }
        } catch {
            setError('Network error. Please try again.');
        }
    };

    const getSubjApi = (session) => session === 'evening' ? '/portal/api/even_class_settings' : '/portal/api/morn_class_settings';

    const loadSubjSettings = async (cls, exam, session = subjSession) => {
        setSubjLoading(true);
        const apiLabel = session === 'evening' ? 'even_class_settings' : 'morn_class_settings';
        try {
            const res = await fetch(`${getSubjApi(session)}?std_class=${cls}&exam_type=${exam}`, { headers: getAuthHeaders() });
            const json = await res.json();
            console.log(`[${apiLabel} GET]`, json);
            setSubjSettings(json.success && json.data ? json.data : { skipped_subjs: {}, subject_names: {}, subject_max_marks: {} });
        } catch (err) {
            console.error(`[${apiLabel} GET error]`, err);
            setSubjSettings({ skipped_subjs: {}, subject_names: {}, subject_max_marks: {} });
        }
        finally { setSubjLoading(false); }
    };

    const saveSubjSettings = async () => {
        setSubjSaveStatus('saving');
        const apiLabel = subjSession === 'evening' ? 'even_class_settings' : 'morn_class_settings';
        try {
            const res = await fetch(getSubjApi(subjSession), {
                method: 'PUT',
                headers: getAuthHeaders(),
                body: JSON.stringify({ std_class: subjClass, exam_type: subjExam, ...subjSettings }),
            });
            const json = await res.json();
            console.log(`[${apiLabel} PUT]`, json);
            setSubjSaveStatus(json.success ? 'saved' : 'error');
        } catch (err) {
            console.error(`[${apiLabel} PUT error]`, err);
            setSubjSaveStatus('error');
        }
        finally { setTimeout(() => setSubjSaveStatus(null), 2500); }
    };

    const toggleSubjSkip = (field) => {
        setSubjSettings(prev => {
            const next = { ...prev.skipped_subjs, [field]: !prev.skipped_subjs[field] };
            if (!next[field]) delete next[field];
            return { ...prev, skipped_subjs: next };
        });
    };

    const updateSubjName = (field, val) => setSubjSettings(prev => ({ ...prev, subject_names: { ...prev.subject_names, [field]: val } }));
    const updateSubjMax = (field, val) => setSubjSettings(prev => {
        const newMax = { ...prev.subject_max_marks };
        if (val === '' || isNaN(Number(val))) { delete newMax[field]; }
        else { newMax[field] = Number(val); }
        return { ...prev, subject_max_marks: newMax };
    });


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
                        <a href="#" className={`${styles.navItem} ${activeSection === 'users' ? styles.active : ''}`} onClick={(e) => { e.preventDefault(); setActiveSection('users'); }}>
                            <span className={styles.navIcon}>🛡️</span>
                            <span className={styles.navText}>Admin Panel</span>
                        </a>
                        <a href="#" className={`${styles.navItem} ${activeSection === 'subjects' ? styles.active : ''}`} onClick={(e) => { e.preventDefault(); setActiveSection('subjects'); }}>
                            <span className={styles.navIcon}>📖</span>
                            <span className={styles.navText}>Subject Settings</span>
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
                                <h1 className={styles.pageTitle}>Admin Panel</h1>
                                <p className={styles.pageSubtitle}>Manage system users</p>
                            </div>
                        </div>
                        <div className={styles.headerRight}>
                            <div className={styles.profileBlock}>
                                <div className={styles.profileAvatar}>{userInitial}</div>
                                <span className={styles.profileRole}>{userRoll.split(',').map(r => r.trim()).join(' · ')}</span>
                            </div>
                        </div>
                    </header>

                    <div className={styles.content}>
                        {error && <div className={styles.alertError}>{error}</div>}
                        {success && <div className={styles.alertSuccess}>{success}</div>}

                        {/* ── Subject Settings Panel ─────────────────────── */}
                        {activeSection === 'subjects' && (() => {
                            const sessionSelected = !!subjSession;
                            const { subjects, defaultMax } = getAdminSubjects(subjClass, subjExam, subjSession);
                            const allSkipped = subjects.every(({ field }) => subjSettings.skipped_subjs?.[field]);
                            return (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                                    <div className={styles.sectionHeader}>
                                        <h2 className={styles.sectionTitle}>
                                            Subject Settings
                                            {sessionSelected && ` — ${subjSession === 'evening' ? 'Evening (شام)' : 'Morning (صبح)'}`}
                                        </h2>
                                    </div>

                                    {/* Filter Box */}
                                    <div className={styles.formCard}>
                                        <div className={styles.subjFilterRow}>
                                            <div className={styles.subjFilterGroup}>
                                                <label className={styles.label}>Session</label>
                                                <select
                                                    className={styles.select}
                                                    value={subjSession}
                                                    onChange={e => {
                                                        const val = e.target.value;
                                                        setSubjSession(val);
                                                        setSubjSettings({ skipped_subjs: {}, subject_names: {}, subject_max_marks: {} });
                                                        if (val) setSubjLoading(true);
                                                    }}
                                                >
                                                    <option value="">— Select Session —</option>
                                                    <option value="morning">Morning — صبح</option>
                                                    <option value="evening">Evening — شام</option>
                                                </select>
                                            </div>
                                            <div className={styles.subjFilterGroup}>
                                                <label className={styles.label}>Class</label>
                                                <div className={styles.subjNavRow}>
                                                    <button
                                                        className={styles.subjNavBtn}
                                                        disabled={!sessionSelected || SUBJ_CLASSES.findIndex(c => c.value === subjClass) === 0}
                                                        onClick={() => {
                                                            setSubjLoading(true);
                                                            const idx = SUBJ_CLASSES.findIndex(c => c.value === subjClass);
                                                            if (idx > 0) setSubjClass(SUBJ_CLASSES[idx - 1].value);
                                                        }}
                                                    >&#8592;</button>
                                                    <select className={styles.select} value={subjClass} disabled={!sessionSelected} onChange={e => { setSubjLoading(true); setSubjClass(e.target.value); }}>
                                                        {SUBJ_CLASSES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                                                    </select>
                                                    <button
                                                        className={styles.subjNavBtn}
                                                        disabled={!sessionSelected || SUBJ_CLASSES.findIndex(c => c.value === subjClass) === SUBJ_CLASSES.length - 1}
                                                        onClick={() => {
                                                            setSubjLoading(true);
                                                            const idx = SUBJ_CLASSES.findIndex(c => c.value === subjClass);
                                                            if (idx < SUBJ_CLASSES.length - 1) setSubjClass(SUBJ_CLASSES[idx + 1].value);
                                                        }}
                                                    >&#8594;</button>
                                                </div>
                                            </div>
                                            <div className={styles.subjFilterGroup}>
                                                <label className={styles.label}>Exam Type</label>
                                                <div className={styles.subjNavRow}>
                                                    <button
                                                        className={styles.subjNavBtn}
                                                        disabled={!sessionSelected || SUBJ_EXAMS.findIndex(e => e.value === subjExam) === 0}
                                                        onClick={() => {
                                                            setSubjLoading(true);
                                                            const idx = SUBJ_EXAMS.findIndex(e => e.value === subjExam);
                                                            if (idx > 0) setSubjExam(SUBJ_EXAMS[idx - 1].value);
                                                        }}
                                                    >&#8592;</button>
                                                    <select className={styles.select} value={subjExam} disabled={!sessionSelected} onChange={e => { setSubjLoading(true); setSubjExam(e.target.value); }}>
                                                        {SUBJ_EXAMS.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
                                                    </select>
                                                    <button
                                                        className={styles.subjNavBtn}
                                                        disabled={!sessionSelected || SUBJ_EXAMS.findIndex(e => e.value === subjExam) === SUBJ_EXAMS.length - 1}
                                                        onClick={() => {
                                                            setSubjLoading(true);
                                                            const idx = SUBJ_EXAMS.findIndex(e => e.value === subjExam);
                                                            if (idx < SUBJ_EXAMS.length - 1) setSubjExam(SUBJ_EXAMS[idx + 1].value);
                                                        }}
                                                    >&#8594;</button>
                                                </div>
                                            </div>
                                            <button
                                                className={styles.subjSkipAllBtn}
                                                disabled={!sessionSelected}
                                                onClick={() => {
                                                    const next = allSkipped ? {} : Object.fromEntries(subjects.map(({ field }) => [field, true]));
                                                    setSubjSettings(prev => ({ ...prev, skipped_subjs: next }));
                                                }}
                                            >
                                                {allSkipped ? 'Include All' : 'Skip All'}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Subject Cards */}
                                    {!sessionSelected ? (
                                        <p className={styles.loadingText}>Please select a session to view and edit subject settings.</p>
                                    ) : subjLoading ? (
                                        <p className={styles.loadingText}>Loading subjects...</p>
                                    ) : (
                                        <div className={styles.subjCardsGrid}>
                                            {subjects.map(({ field, name }, idx) => {
                                                const isSkipped = !!subjSettings.skipped_subjs?.[field];
                                                const customName = subjSettings.subject_names?.[field] ?? '';
                                                const customMax = subjSettings.subject_max_marks?.[field] ?? '';
                                                return (
                                                    <div key={field} className={`${styles.subjCard} ${isSkipped ? styles.skippedCard : ''}`}>
                                                        <div className={styles.subjCardTop}>
                                                            <div className={`${styles.subjCardNum} ${isSkipped ? styles.skippedNum : ''}`}>
                                                                {idx + 1}
                                                            </div>
                                                            <input
                                                                type="text"
                                                                lang="ur"
                                                                dir="rtl"
                                                                value={customName || name}
                                                                onChange={e => updateSubjName(field, e.target.value)}
                                                                className={`${styles.subjCardNameInput} ${customName ? styles.customName : ''}`}
                                                                disabled={isSkipped}
                                                            />
                                                        </div>
                                                        <div className={styles.subjCardBottom}>
                                                            <div className={styles.subjMaxRow}>
                                                                <span className={styles.subjMaxLabel}>Max</span>
                                                                <input
                                                                    type="number"
                                                                    min="1"
                                                                    value={customMax}
                                                                    placeholder={String(defaultMax)}
                                                                    onChange={e => updateSubjMax(field, e.target.value)}
                                                                    className={styles.subjMaxInput}
                                                                    disabled={isSkipped}
                                                                />
                                                            </div>
                                                            <button
                                                                className={`${styles.subjToggleBtn} ${isSkipped ? styles.skipped : styles.included}`}
                                                                onClick={() => toggleSubjSkip(field)}
                                                            >
                                                                {isSkipped ? '✕ Skipped' : '✓ Include'}
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {/* Save Bar */}
                                    <div className={styles.subjSaveBar}>
                                        <button
                                            className={styles.subjResetBtn}
                                            disabled={!sessionSelected}
                                            onClick={() => setSubjSettings({ skipped_subjs: {}, subject_names: {}, subject_max_marks: {} })}
                                        >
                                            Reset
                                        </button>
                                        <button
                                            className={`${styles.subjSaveBtn} ${subjSaveStatus === 'saved' ? styles.saved : subjSaveStatus === 'error' ? styles.error : ''}`}
                                            onClick={saveSubjSettings}
                                            disabled={!sessionSelected || subjSaveStatus === 'saving'}
                                        >
                                            {subjSaveStatus === 'saving' ? 'Saving...' : subjSaveStatus === 'saved' ? '✓ Saved' : subjSaveStatus === 'error' ? '✗ Error' : 'Save Settings'}
                                        </button>
                                    </div>
                                </div>
                            );
                        })()}

                        {/* ── Users Panel ────────────────────────────────── */}
                        {activeSection === 'users' && <div>
                        <div className={styles.sectionHeader}>
                            <h2 className={styles.sectionTitle}>System Users</h2>
                            <button
                                className={styles.addBtn}
                                onClick={() => { setShowForm(!showForm); setError(''); setSuccess(''); }}
                            >
                                {showForm ? '✕ Cancel' : '+ Add New User'}
                            </button>
                        </div>

                        {showForm && (
                            <div className={styles.formCard}>
                                <h3 className={styles.formTitle}>Add New User</h3>
                                <form onSubmit={handleSubmit} className={styles.form}>
                                    <div className={styles.formGrid}>
                                        <div className={styles.formGroup}>
                                            <label className={styles.label}>Full Name</label>
                                            <input type="text" name="user_name" value={formData.user_name} onChange={handleChange} placeholder="e.g. Imran Ahmed" className={styles.input} required />
                                        </div>
                                        <div className={styles.formGroup}>
                                            <label className={styles.label}>Email Address</label>
                                            <input type="email" name="email_id" value={formData.email_id} onChange={handleChange} placeholder="e.g. user@jamiaali.com" className={styles.input} required />
                                        </div>
                                        <div className={styles.formGroup}>
                                            <label className={styles.label}>Password</label>
                                            <div className={styles.passwordWrapper}>
                                                <input
                                                    type={showAddPassword ? 'text' : 'password'}
                                                    name="password"
                                                    value={formData.password}
                                                    onChange={handleChange}
                                                    placeholder="e.g. Pass@1234"
                                                    className={styles.input}
                                                    required
                                                />
                                                <button type="button" className={styles.eyeBtn} onClick={() => setShowAddPassword(p => !p)} tabIndex={-1}>
                                                    {showAddPassword ? <EyeOffIcon /> : <EyeIcon />}
                                                </button>
                                            </div>
                                        </div>
                                        <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                                            <label className={styles.label}>Roles (select one or more)</label>
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '6px' }}>
                                                {ALL_ROLES.map(role => {
                                                    const checked = formData.user_roll.split(',').map(r => r.trim()).includes(role);
                                                    return (
                                                        <label key={role} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', padding: '6px 12px', border: `2px solid ${checked ? '#4f46e5' : '#d1d5db'}`, borderRadius: '8px', background: checked ? '#eef2ff' : '#fff', fontWeight: checked ? '600' : '400', transition: 'all 0.15s' }}>
                                                            <input
                                                                type="checkbox"
                                                                checked={checked}
                                                                onChange={() => handleRoleToggle(role)}
                                                                style={{ accentColor: '#4f46e5' }}
                                                            />
                                                            {role}
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                        <div className={styles.formGroup}>
                                            <label className={styles.label}>Session Guard</label>
                                            <select name="session_status" value={formData.session_status} onChange={handleChange} className={styles.select}>
                                                <option value="0">OFF (0)</option>
                                                <option value="1">ON (1)</option>
                                            </select>
                                        </div>
                                    </div>
                                    <button type="submit" className={styles.submitBtn} disabled={submitting}>
                                        {submitting ? 'Adding...' : 'Add User'}
                                    </button>
                                </form>
                            </div>
                        )}

                        <div className={styles.tableCard}>
                            {loading ? (
                                <p className={styles.loadingText}>Loading users...</p>
                            ) : (
                                <div className={styles.tableWrapper}>
                                    <table className={styles.table}>
                                        <thead>
                                            <tr>
                                                <th className={styles.th}>#</th>
                                                <th className={styles.th}>Name</th>
                                                <th className={styles.th}>Email</th>
                                                <th className={styles.th}>Role</th>
                                                <th className={styles.th}>Session Guard</th>
                                                <th className={styles.th}>Status</th>
                                                <th className={styles.th}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {users.length === 0 ? (
                                                <tr>
                                                    <td colSpan={7} className={styles.emptyRow}>No users found.</td>
                                                </tr>
                                            ) : (
                                                users.map((u) => (
                                                    <tr key={u.id} className={styles.tr}>
                                                        <td className={styles.td}>{u.id}</td>
                                                        <td className={styles.td}>
                                                            <div className={styles.userCell}>
                                                                <div className={styles.userAvatar}>{u.user_name.charAt(0).toUpperCase()}</div>
                                                                {u.user_name}
                                                            </div>
                                                        </td>
                                                        <td className={styles.td}>{u.email_id}</td>
                                                        <td className={styles.td}>
                                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                                                                {(u.user_roll || '').split(',').map(r => r.trim()).filter(Boolean).map(role => (
                                                                    <span key={role} className={`${styles.roleBadge} ${styles['role_' + role]}`}>
                                                                        {role}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </td>
                                                        <td className={styles.td}>
                                                            <span className={u.session_status === 1 ? styles.badgeOn : styles.badgeOff}>
                                                                {u.session_status === 1 ? 'ON' : 'OFF'}
                                                            </span>
                                                        </td>
                                                        <td className={styles.td}>
                                                            <div className={styles.toggleCell}>
                                                                <label
                                                                    className={styles.toggleSwitch}
                                                                    title={u.email_id === currentUserEmail ? "Cannot deactivate your own account" : (u.is_active === 1 ? "Click to deactivate" : "Click to activate")}
                                                                >
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={u.is_active === 1}
                                                                        onChange={() => handleToggleActive(u.id, u.email_id, u.is_active)}
                                                                        disabled={u.email_id === currentUserEmail}
                                                                    />
                                                                    <span className={styles.toggleSlider}></span>
                                                                </label>
                                                                <span className={u.is_active === 1 ? styles.activeLabel : styles.inactiveLabel}>
                                                                    {u.is_active === 1 ? 'Active' : 'Inactive'}
                                                                </span>
                                                            </div>
                                                        </td>
                                                        <td className={styles.td}>
                                                            <div className={styles.actionBtns}>
                                                                <button
                                                                    className={styles.editBtn}
                                                                    onClick={() => openEdit(u)}
                                                                >
                                                                    Edit
                                                                </button>
                                                                <button
                                                                    className={styles.deleteBtn}
                                                                    onClick={() => handleDelete(u.id, u.email_id)}
                                                                    disabled={u.email_id === currentUserEmail}
                                                                    title={u.email_id === currentUserEmail ? "Cannot delete your own account" : "Delete user"}
                                                                >
                                                                    Delete
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                        </div>}

                    </div>
                </div>
            </main>

            {/* Edit Modal */}
            {showEditModal && (
                <div className={styles.modalOverlay} onClick={closeEditModal}>
                    <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <h3 className={styles.modalTitle}>Edit User — {editData.user_name}</h3>
                            <button className={styles.modalClose} onClick={closeEditModal}>✕</button>
                        </div>

                        {editError && <div className={styles.alertError}>{editError}</div>}

                        <form onSubmit={handleEditSubmit} className={styles.form}>
                            <div className={styles.formGrid}>
                                <div className={styles.formGroup}>
                                    <label className={styles.label}>Email Address</label>
                                    <input
                                        type="email"
                                        name="email_id"
                                        value={editData.email_id}
                                        onChange={handleEditChange}
                                        className={styles.input}
                                        required
                                    />
                                </div>
                                <div className={styles.formGroup}>
                                    <label className={styles.label}>Password</label>
                                    <div className={styles.passwordWrapper}>
                                        <input
                                            type={showEditPassword ? 'text' : 'password'}
                                            name="password"
                                            value={editData.password}
                                            onChange={handleEditChange}
                                            placeholder="Leave blank to keep current password"
                                            className={styles.input}
                                        />
                                        <button type="button" className={styles.eyeBtn} onClick={() => setShowEditPassword(p => !p)} tabIndex={-1}>
                                            {showEditPassword ? <EyeOffIcon /> : <EyeIcon />}
                                        </button>
                                    </div>
                                </div>
                                <div className={styles.formGroup} style={{ gridColumn: '1 / -1' }}>
                                    <label className={styles.label}>Roles (select one or more)</label>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '6px' }}>
                                        {ALL_ROLES.map(role => {
                                            const checked = editData.user_roll.split(',').map(r => r.trim()).includes(role);
                                            return (
                                                <label key={role} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', padding: '6px 12px', border: `2px solid ${checked ? '#4f46e5' : '#d1d5db'}`, borderRadius: '8px', background: checked ? '#eef2ff' : '#fff', fontWeight: checked ? '600' : '400', transition: 'all 0.15s' }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() => handleEditRoleToggle(role)}
                                                        style={{ accentColor: '#4f46e5' }}
                                                    />
                                                    {role}
                                                </label>
                                            );
                                        })}
                                    </div>
                                </div>
                                <div className={styles.formGroup}>
                                    <label className={styles.label}>Session Guard</label>
                                    <select
                                        name="session_status"
                                        value={editData.session_status}
                                        onChange={handleEditChange}
                                        className={styles.select}
                                    >
                                        <option value="0">OFF (0)</option>
                                        <option value="1">ON (1)</option>
                                    </select>
                                </div>
                            </div>
                            <div className={styles.modalFooter}>
                                <button type="button" className={styles.cancelBtn} onClick={closeEditModal}>
                                    Cancel
                                </button>
                                <button type="submit" className={styles.submitBtn} disabled={editSubmitting}>
                                    {editSubmitting ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </SessionGuard>
    );
}
