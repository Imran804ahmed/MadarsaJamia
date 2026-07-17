'use client';
import styles from './ApplyPage.module.css';
import { useState, useEffect } from 'react';

function PageUnavailableScreen() {
    return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4f8', padding: '24px' }}>
            <div style={{ background: '#fff', borderRadius: '20px', padding: '48px 32px', textAlign: 'center', maxWidth: '460px', boxShadow: '0 4px 32px rgba(0,0,0,0.10)' }}>
                <div style={{ fontSize: '60px', marginBottom: '20px' }}>🔒</div>
                <h2 style={{ fontSize: '1.3rem', color: '#1e293b', marginBottom: '10px', fontWeight: 700 }}>Yeh Sahfa Filhal Band Hai</h2>
                <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.7, margin: 0 }}>
                    Yeh sahfa abhi publicly available nahi hai.<br />Baad mein dobara koshish karein.
                </p>
                <p style={{ direction: 'rtl', color: '#1c7f62', fontSize: '0.9rem', fontWeight: 600, marginTop: '12px', marginBottom: 0 }}>
                    یہ صفحہ ابھی دستیاب نہیں ہے۔ بعد میں کوشش کریں۔
                </p>
            </div>
        </div>
    );
}

const CLASSES = ['Nazra', 'Hifz', 'Al-Rawza Al-Arabiya', 'Oula', 'Sania', 'Salisa', 'Rabia', 'Khamisa', 'Sadisa', 'Sabia', 'Dorah', 'Darasat'];

const ROLES = [
    { value: 'Student',         icon: '📖', urdu: 'Talib-ul-Ilm',    english: 'Student' },
    { value: 'Teacher',         icon: '👨‍🏫', urdu: 'Ustad',           english: 'Teacher / Staff' },
    { value: 'Parent/Guardian', icon: '👨‍👦', urdu: 'Walid / Sarpast', english: 'Parent / Guardian' },
    { value: 'Other',           icon: '👤', urdu: 'Digar / دیگر',    english: 'Other' },
];

const EMPTY_FORM = {
    full_name:    '',
    father_name:  '',
    phone:        '',
    role:         '',
    session:      '',
    class_name:   '',
    roll_number:  '',
    resident:     '',
    teach_subject:'',
    child_name:   '',
    child_class:  '',
    child_session:'',
    relationship: '',
    type:         'Query',
    subject:      '',
    message:      '',
    _hp:          '', // honeypot — must stay empty
};

export default function ApplyPage() {
    const [formData, setFormData]   = useState(EMPTY_FORM);
    const [loading, setLoading]     = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError]         = useState('');
    const [pageActive, setPageActive] = useState(null);

    useEffect(() => {
        fetch('/portal/api/admin/page-settings')
            .then(r => r.json())
            .then(data => {
                if (data.success) {
                    const p = data.data.find(pg => pg.page_name === 'RequestForm');
                    setPageActive(p ? p.is_active === 1 : true);
                } else setPageActive(true);
            })
            .catch(() => setPageActive(true));
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const selectRole = (role) => {
        setFormData({
            ...EMPTY_FORM,
            full_name: formData.full_name,
            phone: ['Student', 'Teacher'].includes(role) ? '' : formData.phone,
            role,
        });
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.role) { setError('Please select your role first.'); return; }
        setLoading(true);
        setError('');
        try {
            const res = await fetch('/portal/api/applications', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });
            const data = await res.json();
            if (data.success) { setSubmitted(true); }
            else if (data.error === 'rate_limit') {
                setError('Aap ne bahut zyada darkhwast submit ki hain. 1 ghante baad dobara koshish karein.\nآپ نے بہت زیادہ درخواستیں جمع کی ہیں۔ 1 گھنٹے بعد دوبارہ کوشش کریں۔');
            } else if (data.error === 'duplicate') {
                setError('Aapki darkhwast pehle se jama ho chuki hai. 24 ghante baad dobara koshish karein.\nآپ کی درخواست پہلے سے جمع ہو چکی ہے۔ 24 گھنٹے بعد دوبارہ کوشش کریں۔');
            } else {
                setError(data.error || 'Something went wrong. Please try again.');
            }
        } catch {
            setError('Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleReset = () => {
        setSubmitted(false);
        setFormData(EMPTY_FORM);
        setError('');
    };

    if (pageActive === null) return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4f8' }}>
            <img src="/portal/1203.gif" alt="Loading..." style={{ width: "50%", height: "50%", objectFit: 'contain' }} />
        </div>
    );
    if (!pageActive) return <PageUnavailableScreen />;

    /* ── Success Screen ───────────────────────────────────────────── */
    if (submitted) {
        return (
            <div className={styles.page}>
                <div className={styles.card}>
                    <div className={styles.successIcon}>✅</div>
                    <h2 className={styles.successTitle}>
                        Darkhwast Jama Ho Gayi!<br />
                        <span style={{fontSize:'0.9em', fontWeight:700, color:'#1c7f62'}}>درخواست جمع ہو گئی!</span>
                    </h2>
                    <p className={styles.successMsg}>
                        Jazak Allah Khair, <strong>{formData.full_name}</strong>.
                        Aapki <strong>{formData.type}</strong> hamein mil gayi hai.
                        Hum jald se jald jawab denge.<br />
                        <span style={{direction:'rtl', display:'block', marginTop:'8px', color:'#1c7f62', fontWeight:600}}>
                            جزاک اللہ خیر، <strong>{formData.full_name}</strong>۔
                            آپ کی <strong>{formData.type}</strong> ہمیں مل گئی ہے۔
                            ہم جلد از جلد جواب دیں گے۔
                        </span>
                    </p>
                    <button className={styles.newBtn} onClick={handleReset}>
                        Nayi Darkhwast Dain / نئی درخواست دیں
                    </button>
                </div>
            </div>
        );
    }

    const role = formData.role;

    /* ── Main Form ────────────────────────────────────────────────── */
    return (
        <div className={styles.page}>
            <div className={styles.card}>

                {/* Header */}
                <div className={styles.header}>
                    <div className={styles.logo}>📚</div>
                    <h1 className={styles.title}>Jamia Ali Madarsa</h1>
                    <p className={styles.subtitle}>Darkhwast / Query / Shikayat Form<br />درخواست / سوال / شکایت فارم</p>
                   
                </div>

                <form className={styles.form} onSubmit={handleSubmit}>
                    {/* Honeypot — hidden from humans, bots fill it */}
                    <input
                        type="text"
                        name="_hp"
                        value={formData._hp}
                        onChange={handleChange}
                        style={{ display: 'none' }}
                        tabIndex={-1}
                        autoComplete="off"
                        aria-hidden="true"
                    />

                    {/* ── Role Cards ──────────────────────────────────── */}
                    <div className={styles.sectionLabel}>Apna Taaluq Muntakhab Karein (Select Your Role)</div>
                    <div className={styles.roleCards}>
                        {ROLES.map(r => (
                            <button
                                key={r.value}
                                type="button"
                                className={`${styles.roleCard} ${role === r.value ? styles.roleCardActive : ''}`}
                                onClick={() => selectRole(r.value)}
                            >
                                <span className={styles.roleIcon}>{r.icon}</span>
                                <span className={styles.roleUrdu}>{r.urdu}</span>
                                <span className={styles.roleEnglish}>{r.english}</span>
                            </button>
                        ))}
                    </div>

                    {!role && (
                        <p className={styles.roleHint}>
                            Upar se apna taaluq chunain taakay mutaalliqah khanat zahir hon.
                        </p>
                    )}
                    {!role && error && <p className={styles.errorMsg}>{error}</p>}

                    {/* ── Fields after role is selected ───────────────── */}
                    {role && (
                        <>
                            {/* ── Personal Info ─────────────────────────────── */}
                            <div className={styles.sectionLabel}>
                                {role === 'Student'         && '📖 Talib-ul-Ilm ki Malumat'}
                                {role === 'Teacher'         && '👨‍🏫 Ustad ki Malumat'}
                                {role === 'Parent/Guardian' && '👨‍👦 Sarpast ki Malumat'}
                                {role === 'Other'           && '👤 Zaati Malumat'}
                            </div>

                            {/* Student: Full Name + Father's Name (2 col) */}
                            {role === 'Student' && (
                                <div className={styles.row}>
                                    <div className={styles.field}>
                                        <label className={styles.label}>
                                            Full Name / اپنا نام <span className={styles.req}>*</span>
                                        </label>
                                        <input className={styles.input} type="text" name="full_name"
                                            placeholder="e.g. Muhammad Ahmad"
                                            value={formData.full_name} onChange={handleChange} required />
                                    </div>
                                    <div className={styles.field}>
                                        <label className={styles.label}>
                                            Father's Name / والد کا نام <span className={styles.req}>*</span>
                                        </label>
                                        <input className={styles.input} type="text" name="father_name"
                                            placeholder="e.g. Muhammad Usman"
                                            value={formData.father_name} onChange={handleChange} required />
                                    </div>
                                </div>
                            )}

                            {/* Parent/Guardian: Guardian's Name + Relationship (2 col) */}
                            {role === 'Parent/Guardian' && (
                                <div className={styles.row}>
                                    <div className={styles.field}>
                                        <label className={styles.label}>
                                            Guardian's Name / سرپرست کا نام <span className={styles.req}>*</span>
                                        </label>
                                        <input className={styles.input} type="text" name="full_name"
                                            placeholder="e.g. Muhammad Ahmad"
                                            value={formData.full_name} onChange={handleChange} required />
                                    </div>
                                    <div className={styles.field}>
                                        <label className={styles.label}>
                                            Relationship / رشتہ <span className={styles.req}>*</span>
                                        </label>
                                        <select className={styles.input} name="relationship"
                                            value={formData.relationship} onChange={handleChange} required>
                                            <option value="">-- Muntakhab Karein --</option>
                                            <option value="Father">Walid (Father)</option>
                                            <option value="Mother">Walida (Mother)</option>
                                            <option value="Guardian">Sarpast (Guardian)</option>
                                        </select>
                                    </div>
                                </div>
                            )}

                            {/* Teacher / Other: Full Name full width */}
                            {(role === 'Teacher' || role === 'Other') && (
                                <div className={styles.field}>
                                    <label className={styles.label}>
                                        Full Name / اپنا نام <span className={styles.req}>*</span>
                                    </label>
                                    <input className={styles.input} type="text" name="full_name"
                                        placeholder="e.g. Muhammad Ahmad"
                                        value={formData.full_name} onChange={handleChange} required />
                                </div>
                            )}

                            {/* Phone: Parent/Guardian + Other only — full width */}
                            {(role === 'Parent/Guardian' || role === 'Other') && (
                                <div className={styles.field}>
                                    <label className={styles.label}>
                                        Phone Number / موبائل نمبر <span className={styles.req}>*</span>
                                    </label>
                                    <input className={styles.input} type="tel" name="phone"
                                        placeholder="e.g. 03001234567"
                                        value={formData.phone} onChange={handleChange} required />
                                </div>
                            )}

                            {/* ── Student Fields ─────────────────────────────── */}
                            {role === 'Student' && (
                                <>
                                    <div className={styles.sectionLabel}>Madarsa Malumat (Student Info)</div>

                                    {/* Shift + Class (2 col) */}
                                    <div className={styles.row}>
                                        <div className={styles.field}>
                                            <label className={styles.label}>
                                                Shift / شفٹ <span className={styles.req}>*</span>
                                            </label>
                                            <select className={styles.input} name="session"
                                                value={formData.session} onChange={handleChange} required>
                                                <option value="">-- Shift Muntakhab Karein --</option>
                                                <option value="Morning">Subah (Morning)</option>
                                                <option value="Evening">Sham (Evening)</option>
                                            </select>
                                        </div>
                                        <div className={styles.field}>
                                            <label className={styles.label}>
                                                Class / درجہ <span className={styles.req}>*</span>
                                            </label>
                                            <select className={styles.input} name="class_name"
                                                value={formData.class_name} onChange={handleChange} required>
                                                <option value="">-- Darjah Muntakhab Karein --</option>
                                                {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
                                            </select>
                                        </div>
                                    </div>

                                    {/* Resident + Roll Number (2 col) */}
                                    <div className={styles.row}>
                                        <div className={styles.field}>
                                            <label className={styles.label}>
                                                Resident / رہائش <span className={styles.req}>*</span>
                                            </label>
                                            <select className={styles.input} name="resident"
                                                value={formData.resident} onChange={handleChange} required>
                                                <option value="">-- Muntakhab Karein / Select --</option>
                                                <option value="Resident">Resident / مقیم</option>
                                                <option value="Non-Resident">Non-Resident / غیر مقیم</option>
                                            </select>
                                        </div>
                                        <div className={styles.field}>
                                            <label className={styles.label}>Roll Number / رول نمبر (Optional)</label>
                                            <input className={styles.input} type="text" name="roll_number"
                                                placeholder="e.g. JAM-M-1023"
                                                value={formData.roll_number} onChange={handleChange} />
                                        </div>
                                    </div>
                                </>
                            )}

                            {/* ── Teacher Fields ─────────────────────────────── */}
                            {role === 'Teacher' && (
                                <>
                                    <div className={styles.sectionLabel}>Madarsa Malumat (Teacher Info)</div>
                                    {/* Shift full width */}
                                    <div className={styles.field}>
                                        <label className={styles.label}>
                                            Shift / شفٹ <span className={styles.req}>*</span>
                                        </label>
                                        <select className={styles.input} name="session"
                                            value={formData.session} onChange={handleChange} required>
                                            <option value="">-- Shift Muntakhab Karein --</option>
                                            <option value="Morning">Subah (Morning)</option>
                                            <option value="Evening">Sham (Evening)</option>
                                            <option value="Both">Subah aur Sham (Both)</option>
                                        </select>
                                    </div>
                                </>
                            )}

                            {/* ── Parent/Guardian Fields ──────────────────────── */}
                            {role === 'Parent/Guardian' && (
                                <>
                                    <div className={styles.sectionLabel}>Bachay ki Malumat (Child's Info)</div>

                                    {/* Child Name + Child Class (2 col) */}
                                    <div className={styles.row}>
                                        <div className={styles.field}>
                                            <label className={styles.label}>
                                                Child's Name / بچے کا نام <span className={styles.req}>*</span>
                                            </label>
                                            <input className={styles.input} type="text" name="child_name"
                                                placeholder="e.g. Abdullah"
                                                value={formData.child_name} onChange={handleChange} required />
                                        </div>
                                        <div className={styles.field}>
                                            <label className={styles.label}>
                                                Child's Class / بچے کا درجہ <span className={styles.req}>*</span>
                                            </label>
                                            <select className={styles.input} name="child_class"
                                                value={formData.child_class} onChange={handleChange} required>
                                                <option value="">-- Darjah Muntakhab Karein --</option>
                                                {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
                                            </select>
                                        </div>
                                    </div>

                                    {/* Child Shift full width */}
                                    <div className={styles.field}>
                                        <label className={styles.label}>
                                            Child's Shift / بچے کی شفٹ <span className={styles.req}>*</span>
                                        </label>
                                        <select className={styles.input} name="child_session"
                                            value={formData.child_session} onChange={handleChange} required>
                                            <option value="">-- Shift Muntakhab Karein --</option>
                                            <option value="Morning">Subah (Morning)</option>
                                            <option value="Evening">Sham (Evening)</option>
                                        </select>
                                    </div>
                                </>
                            )}

                            {/* ── Application Details ─────────────────────────── */}
                            <div className={styles.sectionLabel}>Darkhwast ki Tafseelat</div>

                            {/* Type + Subject (2 col) */}
                            <div className={styles.row}>
                                <div className={styles.field}>
                                    <label className={styles.label}>
                                        Type / نوعِ درخواست <span className={styles.req}>*</span>
                                    </label>
                                    <select className={styles.input} name="type"
                                        value={formData.type} onChange={handleChange} required>
                                        <option value="Query">Query (Sawal)</option>
                                        <option value="Complaint">Complaint (Shikayat)</option>
                                        <option value="Suggestion">Suggestion (Mashwara)</option>
                                    </select>
                                </div>
                                <div className={styles.field}>
                                    <label className={styles.label}>
                                        Subject / موضوع <span className={styles.req}>*</span>
                                    </label>
                                    <input className={styles.input} type="text" name="subject"
                                        placeholder="e.g. Fee Maafi, Sawal, Tajweez..."
                                        value={formData.subject} onChange={handleChange} required />
                                </div>
                            </div>

                            {/* Message full width */}
                            <div className={styles.field}>
                                <label className={styles.label}>
                                    Message / تفصیلی بیان <span className={styles.req}>*</span>
                                </label>
                                <textarea
                                    className={`${styles.input} ${styles.textarea}`}
                                    name="message"
                                    placeholder="Apni baat tafseeli taur par likhain..."
                                    value={formData.message} onChange={handleChange}
                                    rows={5} required
                                />
                            </div>

                            {error && <p className={styles.errorMsg}>{error}</p>}

                            <button className={styles.submitBtn} type="submit" disabled={loading}>
                                {loading ? 'Jama Ho Rahi Hai...' : 'Darkhwast Jama Karain (Submit)'}
                            </button>
                        </>
                    )}
                </form>
            </div>
        </div>
    );
}
