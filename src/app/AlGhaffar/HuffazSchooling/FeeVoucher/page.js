'use client';
import styles from './FeeVoucher.module.css';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import SessionGuard from '../../../components/SessionGuard';
import { getAuthHeaders } from '../../../utils/getAuthHeaders.js';

export default function FeeVoucherLayout() {
    return (
        <Suspense>
            <FeeVoucher />
        </Suspense>
    );
}

const MONTHS = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
];
const YEARS = ['2023', '2024', '2025', '2026', '2027'];
const FEE_TYPES = [
    'Monthly Fee / ماہانہ فیس',
    'Registration Fee / داخلہ فیس',
    'Exam Fee / امتحانی فیس',
    'Book Fee / کتابی فیس',
    'Stationary Fee / اسٹیشنری فیس',
    'Late Fee / تاخیر فیس',
    'Other / دیگر',
];
const PAYMENT_METHODS = [
    { value: 'Cash', label: 'Cash' },
    { value: 'FK Faysal Account (1482)', label: 'Faysal Account (1482)' },
    { value: 'Meezan Account (4157)',    label: 'Meezan Account (4157)' },
    { value: 'Cheque',                  label: 'Cheque' },
];

function FeeVoucher() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const rollParam = searchParams.get('roll');

    const [student, setStudent] = useState(null);
    const [loadingStudent, setLoadingStudent] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [popup, setPopup] = useState({ visible: false, message: '', type: 'success' });
    const [savedVoucherNo, setSavedVoucherNo] = useState('');
    const [saved, setSaved] = useState(false);
    const [feeHistory, setFeeHistory] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [filterYear, setFilterYear] = useState('');
    const [editRecord, setEditRecord] = useState(null);
    const [editForm, setEditForm] = useState({});
    const [isUpdating, setIsUpdating] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [downloadRecord, setDownloadRecord] = useState(null);
    const [downloadingId, setDownloadingId] = useState(null);
    const [reportVisible, setReportVisible] = useState(false);
    const [generatingReport, setGeneratingReport] = useState(false);

    const today = new Date().toISOString().split('T')[0];
    const currentMonth = MONTHS[new Date().getMonth()];
    const currentYear = String(new Date().getFullYear());

    const [form, setForm] = useState({
        fee_type: FEE_TYPES[0],
        fee_month: currentMonth,
        fee_year: currentYear,
        fee_amount: '',
        payment_method: 'Cash',
        voucher_date: today,
        receiver: '',
        remarks: '',
    });

    useEffect(() => {
        if (!rollParam) return;
        const stored = sessionStorage.getItem('feeVoucherStudent');
        if (stored) {
            try {
                const p = JSON.parse(stored);
                if (p.roll_number === rollParam) { setStudent(p); fetchFeeHistory(rollParam); return; }
            } catch (_) {}
        }
        fetchStudent(rollParam);
    }, [rollParam]);

    const fetchFeeHistory = async (roll, year = '') => {
        setHistoryLoading(true);
        try {
            const params = new URLSearchParams({ roll_number: roll });
            if (year) params.set('year', year);
            const res = await fetch(`/portal/api/huffaz_schooling_fees?${params}`, { headers: getAuthHeaders() });
            const json = await res.json();
            setFeeHistory(json.data ?? []);
        } catch (err) { console.error(err); }
        finally { setHistoryLoading(false); }
    };

    const fetchStudent = async (roll) => {
        setLoadingStudent(true);
        try {
            const res = await fetch(
                `/portal/api/huffaz_schooling_stds?roll_number=${encodeURIComponent(roll)}`,
                { headers: getAuthHeaders() }
            );
            const json = await res.json();
            if (json.data?.length > 0) setStudent(json.data[0]);
        } catch (err) { console.error(err); }
        finally { setLoadingStudent(false); }
        fetchFeeHistory(roll);
    };

    const handleGenerateReport = async () => {
        setGeneratingReport(true);
        setReportVisible(true);
        await new Promise((r) => setTimeout(r, 400));
        try {
            const html2canvas = (await import('html2canvas')).default;
            const { jsPDF } = await import('jspdf');
            const el = document.getElementById('feeReportSheet');
            if (!el) return;
            const canvas = await html2canvas(el, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
            const imgData = canvas.toDataURL('image/jpeg', 0.93);
            const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
            const pdfW = pdf.internal.pageSize.getWidth();
            const pdfH = pdf.internal.pageSize.getHeight();
            const imgH = (canvas.height * pdfW) / canvas.width;
            let remaining = imgH;
            let pos = 0;
            pdf.addImage(imgData, 'JPEG', 0, pos, pdfW, imgH);
            remaining -= pdfH;
            while (remaining > 0) {
                pos -= pdfH;
                pdf.addPage();
                pdf.addImage(imgData, 'JPEG', 0, pos, pdfW, imgH);
                remaining -= pdfH;
            }
            pdf.save(`FeeReport-${student?.roll_number}-${filterYear || 'All'}-${new Date().toLocaleDateString('en-GB').replace(/\//g, '-')}.pdf`);
        } catch (err) {
            showPopup('Report generation failed', 'error');
        } finally {
            setReportVisible(false);
            setGeneratingReport(false);
        }
    };

    const handleDownloadReceipt = async (rec) => {
        setDownloadingId(rec.id);
        setDownloadRecord(rec);
        await new Promise((r) => setTimeout(r, 350));
        try {
            const html2canvas = (await import('html2canvas')).default;
            const el = document.getElementById('historyVoucherSheet');
            if (!el) return;
            const canvas = await html2canvas(el, { scale: 3, useCORS: true, backgroundColor: '#ffffff' });
            const img = canvas.toDataURL('image/jpeg', 0.95);
            const a = document.createElement('a');
            a.href = img;
            a.download = `FeeVoucher-${rec.roll_number}-${rec.fee_month}-${rec.fee_year}-${rec.voucher_no}.jpg`;
            a.click();
        } catch (err) {
            showPopup('Download failed', 'error');
        } finally {
            setDownloadRecord(null);
            setDownloadingId(null);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('کیا آپ واقعی یہ ریکارڈ حذف کرنا چاہتے ہیں؟')) return;
        setDeletingId(id);
        try {
            const res = await fetch('/portal/api/huffaz_schooling_fees', {
                method: 'DELETE',
                headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ id }),
            });
            const result = await res.json();
            if (result.success) {
                showPopup('Record deleted successfully!');
                fetchFeeHistory(student.roll_number, filterYear);
            } else {
                showPopup(result.error || 'Delete failed', 'error');
            }
        } catch (err) {
            showPopup('Something went wrong', 'error');
        } finally {
            setDeletingId(null);
        }
    };

    const handleEditOpen = (rec) => {
        setEditRecord(rec);
        setEditForm({
            fee_type:       rec.fee_type       || '',
            fee_month:      rec.fee_month      || '',
            fee_year:       rec.fee_year       || '',
            fee_amount:     rec.fee_amount     || '',
            payment_method: rec.payment_method || '',
            voucher_date:   rec.voucher_date   ? rec.voucher_date.split('T')[0] : '',
            receiver:       rec.receiver       || '',
            remarks:        rec.remarks        || '',
        });
    };

    const handleEditChange = (e) => {
        const { name, value } = e.target;
        setEditForm((p) => ({ ...p, [name]: value }));
    };

    const handleEditAmount = (e) => {
        let v = e.target.value.replace(/[^\d]/g, '');
        v = v.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        setEditForm((p) => ({ ...p, fee_amount: v }));
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        setIsUpdating(true);
        try {
            const res = await fetch('/portal/api/huffaz_schooling_fees', {
                method: 'PUT',
                headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: editRecord.id, ...editForm }),
            });
            const result = await res.json();
            if (result.success) {
                showPopup('Record updated successfully!');
                setEditRecord(null);
                fetchFeeHistory(student.roll_number, filterYear);
            } else {
                showPopup(result.error || 'Update failed', 'error');
            }
        } catch (err) {
            showPopup('Something went wrong', 'error');
        } finally {
            setIsUpdating(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((p) => ({ ...p, [name]: value }));
    };

    const handleAmount = (e) => {
        let v = e.target.value.replace(/[^\d]/g, '');
        v = v.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
        setForm((p) => ({ ...p, fee_amount: v }));
    };

    const showPopup = (message, type = 'success') => {
        setPopup({ visible: true, message, type });
        setTimeout(() => setPopup((p) => ({ ...p, visible: false })), 2800);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!student) return;
        setIsSubmitting(true);
        try {
            const payload = {
                roll_number: student.roll_number,
                std_name: student.std_name,
                std_fname: student.std_fname,
                ...form,
            };
            const res = await fetch('/portal/api/huffaz_schooling_fees', {
                method: 'POST',
                headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const result = await res.json();
            if (result.success) {
                setSavedVoucherNo(result.voucher_no);
                setSaved(true);
                showPopup(`Voucher ${result.voucher_no} saved successfully!`);
                fetchFeeHistory(student.roll_number, filterYear);
                setTimeout(() => handleSaveJPG(result.voucher_no), 600);
            } else {
                throw new Error(result.error || 'Save failed');
            }
        } catch (err) {
            showPopup(err.message || 'Something went wrong', 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSavePDF = async () => {
        const html2canvas = (await import('html2canvas')).default;
        const { jsPDF } = await import('jspdf');
        const el = document.getElementById('feeVoucherSheet');
        const canvas = await html2canvas(el, { scale: 3, useCORS: true, backgroundColor: '#ffffff' });
        const img = canvas.toDataURL('image/jpeg', 0.95);
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [88, 180] });
        const pw = pdf.internal.pageSize.getWidth();
        const ih = (canvas.height * pw) / canvas.width;
        pdf.addImage(img, 'JPEG', 0, 0, pw, ih);
        pdf.save(`FeeVoucher-${student?.roll_number}-${form.fee_month}-${form.fee_year}.pdf`);
    };

    const handleSaveJPG = async (vno) => {
        const html2canvas = (await import('html2canvas')).default;
        const el = document.getElementById('feeVoucherSheet');
        const canvas = await html2canvas(el, { scale: 3, useCORS: true, backgroundColor: '#ffffff' });
        const img = canvas.toDataURL('image/jpeg', 0.95);
        const a = document.createElement('a');
        a.href = img;
        a.download = `FeeVoucher-${student?.roll_number}-${form.fee_month}-${form.fee_year}.jpg`;
        a.click();
    };

    /* ── Derived display values for live voucher ── */
    const displayVoucherNo = savedVoucherNo || 'HGS-FEE-••••';
    const displayDate = form.voucher_date
        ? new Date(form.voucher_date).toLocaleDateString('en-GB')
        : '─';
    const avatarLetter = student?.std_name?.[0]?.toUpperCase() ?? '?';
    const feeTypeShort = form.fee_type.split('/')[0].trim();

    /* ─────── RENDER ─────── */
    if (loadingStudent) {
        return (
            <div className={styles.loadingShell}>
                <div className={styles.loadingCard}>
                    <div className={styles.spinner}></div>
                    <p className={styles.loadingText}>Loading student details…</p>
                </div>
            </div>
        );
    }

    return (
        <SessionGuard>
            {/* Popup */}
            {popup.visible && (
                <div className={styles.popupOverlay}>
                    <div className={`${styles.popupBox} ${popup.type === 'error' ? styles.errorBox : styles.successBox}`}>
                        <div className={styles.popupIcon}>{popup.type === 'success' ? '✅' : '❌'}</div>
                        <p className={styles.popupMessage}>{popup.message}</p>
                    </div>
                </div>
            )}

            {/* ── Edit Modal ── */}
            {editRecord && (
                <div className={styles.modalOverlay} onClick={() => setEditRecord(null)}>
                    <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <div>
                                <p className={styles.modalKicker}>{editRecord.voucher_no}</p>
                                <h3 className={styles.modalTitle}>Edit Record / ریکارڈ تبدیل کریں</h3>
                            </div>
                            <button className={styles.modalClose} onClick={() => setEditRecord(null)}>✕</button>
                        </div>
                        <form onSubmit={handleEditSubmit}>
                            <div className={styles.modalBody}>
                                <div className={styles.editGrid}>
                                    <div className={styles.DevInputField}>
                                        <label className={styles.InputLabel}>Fee Type</label>
                                        <select className={styles.InputField} name="fee_type" value={editForm.fee_type} onChange={handleEditChange} required>
                                            {FEE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                                        </select>
                                    </div>
                                    <div className={styles.DevInputField}>
                                        <label className={styles.InputLabel}>Month</label>
                                        <select className={styles.InputField} name="fee_month" value={editForm.fee_month} onChange={handleEditChange} required>
                                            {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                                        </select>
                                    </div>
                                    <div className={styles.DevInputField}>
                                        <label className={styles.InputLabel}>Year</label>
                                        <select className={styles.InputField} name="fee_year" value={editForm.fee_year} onChange={handleEditChange} required>
                                            {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                                        </select>
                                    </div>
                                    <div className={styles.DevInputField}>
                                        <label className={styles.InputLabel}>Date</label>
                                        <input type="date" className={styles.InputField} name="voucher_date" value={editForm.voucher_date} onChange={handleEditChange} required />
                                    </div>
                                    <div className={styles.DevInputField}>
                                        <label className={styles.InputLabel}>Amount (Rs.)</label>
                                        <div className={styles.InputWrapper}>
                                            <span className={styles.InputPrefix}>Rs.</span>
                                            <input type="text" className={`${styles.InputField} ${styles.withPrefix}`} name="fee_amount" value={editForm.fee_amount} onChange={handleEditAmount} required />
                                        </div>
                                    </div>
                                    <div className={styles.DevInputField}>
                                        <label className={styles.InputLabel}>Payment Method</label>
                                        <select className={styles.InputField} name="payment_method" value={editForm.payment_method} onChange={handleEditChange} required>
                                            {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                                        </select>
                                    </div>
                                    <div className={styles.DevInputField}>
                                        <label className={styles.InputLabel}>Received By</label>
                                        <select className={styles.InputField} name="receiver" value={editForm.receiver} onChange={handleEditChange} required>
                                            <option value="" disabled>Select receiver</option>
                                            <option value="Aqeel Ahmed">Aqeel Ahmed</option>
                                            <option value="Manzoor Ahmed">Manzoor Ahmed</option>
                                            <option value="Imran Ahmed">Imran Ahmed</option>
                                        </select>
                                    </div>
                                    <div className={`${styles.DevInputField} ${styles.editSpanFull}`}>
                                        <label className={styles.InputLabel}>Remarks (Optional)</label>
                                        <textarea className={styles.InputField} name="remarks" value={editForm.remarks} onChange={handleEditChange} />
                                    </div>
                                </div>
                            </div>
                            <div className={styles.modalFooter}>
                                <button type="button" className={styles.modalCancelBtn} onClick={() => setEditRecord(null)}>Cancel</button>
                                <button type="submit" className={styles.modalSaveBtn} disabled={isUpdating}>
                                    {isUpdating ? <><span className={styles.fvSpinner}></span> Saving…</> : '💾 Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ── Hidden Voucher for History Download ── */}
            {downloadRecord && student && (
                <div style={{ position: 'fixed', left: '-9999px', top: 0, zIndex: -1 }}>
                    <div id="historyVoucherSheet" className={styles.voucherSheet} style={{ width: '340px' }}>
                        <div className={styles.voucherHeader}>
                            <img src="/portal/jamia_ali_white_logo.png" alt="Jamia Ali Logo" className={styles.voucherLogo} />
                            <div className={styles.voucherDivider}></div>
                            <p className={styles.voucherInstitution}>Al-Ghaffar Jamia Sub Branch</p>
                            <p className={styles.voucherBranch}>Huffaz Schooling System — جامعہ الغفار</p>
                            <div className={styles.voucherTitleBadge}>Fee Receipt &nbsp;/&nbsp; فیس رسید</div>
                        </div>
                        <div className={styles.voucherMeta}>
                            <div className={styles.voucherMetaCell}>
                                <span className={styles.voucherMetaKey}>Voucher No</span>
                                <span className={styles.voucherMetaVal}>{downloadRecord.voucher_no}</span>
                            </div>
                            <div className={styles.voucherMetaCell}>
                                <span className={styles.voucherMetaKey}>Date / تاریخ</span>
                                <span className={styles.voucherMetaVal}>{downloadRecord.voucher_date ? new Date(downloadRecord.voucher_date).toLocaleDateString('en-GB') : '─'}</span>
                            </div>
                        </div>
                        <div className={styles.voucherBody}>
                            <div className={styles.voucherSection}>
                                <div className={styles.voucherSectionHeader}>
                                    <span className={styles.voucherSectionDot}></span>
                                    <p className={styles.voucherSectionTitle}>Student Information / طالب علم</p>
                                </div>
                                <table className={styles.voucherTable}>
                                    <tbody>
                                        <tr><td className={styles.tdKey}>Roll No</td><td className={styles.tdVal}>{student.roll_number}</td></tr>
                                        <tr><td className={styles.tdKey}>Name / نام</td><td className={styles.tdVal}>{student.std_name}</td></tr>
                                        <tr><td className={styles.tdKey}>Father / والد</td><td className={styles.tdVal}>{student.std_fname}</td></tr>
                                        <tr><td className={styles.tdKey}>Status</td><td className={styles.tdVal}>{student.std_resident}</td></tr>
                                    </tbody>
                                </table>
                            </div>
                            <div className={styles.voucherSection}>
                                <div className={styles.voucherSectionHeader}>
                                    <span className={styles.voucherSectionDot}></span>
                                    <p className={styles.voucherSectionTitle}>Fee Details / فیس تفصیل</p>
                                </div>
                                <table className={styles.voucherTable}>
                                    <tbody>
                                        <tr><td className={styles.tdKey}>Fee Type</td><td className={styles.tdVal}>{downloadRecord.fee_type?.split('/')[0].trim()}</td></tr>
                                        <tr><td className={styles.tdKey}>Period / مدت</td><td className={styles.tdVal}>{downloadRecord.fee_month} {downloadRecord.fee_year}</td></tr>
                                        <tr><td className={styles.tdKey}>Payment / ادائیگی</td><td className={styles.tdVal}>{downloadRecord.payment_method}</td></tr>
                                    </tbody>
                                </table>
                            </div>
                            <div className={styles.voucherAmountBox}>
                                <div className={styles.voucherAmountLabel}>Amount Received / وصول شدہ رقم</div>
                                <div className={styles.voucherAmountValue}>Rs.&nbsp;{downloadRecord.fee_amount}/-</div>
                                <div className={styles.voucherAmountSub}>{downloadRecord.fee_month} {downloadRecord.fee_year} — {downloadRecord.fee_type?.split('/')[0].trim()}</div>
                            </div>
                            {downloadRecord.remarks && (
                                <div className={styles.voucherRemarks}>
                                    <div className={styles.voucherRemarksLabel}>Note / نوٹ</div>
                                    {downloadRecord.remarks}
                                </div>
                            )}
                        </div>
                        <div className={styles.voucherSignSection}>
                            <div className={styles.signatureBox}>
                                <div className={styles.signatureLine}></div>
                                <div className={styles.signatureName}>{downloadRecord.receiver || '─'}</div>
                                <div className={styles.signatureLabel}>Received By / وصول کنندہ</div>
                            </div>
                        </div>
                        <div className={styles.voucherFooterNote}>
                            This is a computer-generated receipt.<br />
                            No physical stamp or signature required.
                        </div>
                    </div>
                </div>
            )}

            {/* ── Hidden Report Sheet ── */}
            {reportVisible && student && (
                <div style={{ position: 'fixed', left: '-9999px', top: 0, zIndex: -1 }}>
                    <div id="feeReportSheet" style={{ width: '794px', background: '#fff', fontFamily: '"Segoe UI", Arial, sans-serif', color: '#0f172a' }}>

                        {/* Report Header */}
                        <div style={{ background: 'linear-gradient(135deg, #042f20 0%, #064e3b 50%, #0f766e 100%)', padding: '28px 36px 22px', display: 'flex', alignItems: 'center', gap: '20px' }}>
                            <img src="/portal/jamia_ali_white_logo.png" alt="Logo" style={{ height: '52px', width: 'auto', filter: 'brightness(0) invert(1)' }} />
                            <div style={{ flex: 1 }}>
                                <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: '10px', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: '4px' }}>Al-Ghaffar Jamia Sub Branch — Huffaz Schooling System</div>
                                <div style={{ color: '#fff', fontSize: '20px', fontWeight: 900, lineHeight: 1.2 }}>Fee Payment Report / فیس ادائیگی رپورٹ</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: '10px', fontWeight: 700 }}>Generated On</div>
                                <div style={{ color: '#fff', fontSize: '13px', fontWeight: 800 }}>{new Date().toLocaleDateString('en-GB')}</div>
                                {filterYear && <div style={{ marginTop: '4px', background: 'rgba(255,255,255,0.15)', borderRadius: '6px', padding: '3px 10px', color: '#fff', fontSize: '11px', fontWeight: 800 }}>Year: {filterYear}</div>}
                            </div>
                        </div>

                        {/* Student Info */}
                        <div style={{ background: '#f0fdf4', borderBottom: '2px solid #d1fae5', padding: '14px 36px', display: 'flex', gap: '32px', flexWrap: 'wrap' }}>
                            {[
                                ['Roll No', student.roll_number],
                                ['Student Name / نام', student.std_name],
                                ['Father Name / والد', student.std_fname],
                                ['Phone', student.std_fphone || '─'],
                                ['Status', student.std_resident],
                            ].map(([label, value]) => (
                                <div key={label}>
                                    <div style={{ fontSize: '9px', fontWeight: 800, color: '#0f766e', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{label}</div>
                                    <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>{value}</div>
                                </div>
                            ))}
                        </div>

                        {/* Table */}
                        <div style={{ padding: '20px 36px' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                                <thead>
                                    <tr style={{ background: '#064e3b' }}>
                                        {['#', 'Voucher No', 'Fee Type', 'Month / Year', 'Amount', 'Payment Method', 'Date', 'Receiver', 'Remarks'].map((h) => (
                                            <th key={h} style={{ padding: '9px 10px', color: '#fff', fontWeight: 800, fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: 'left', whiteSpace: 'nowrap' }}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {feeHistory.map((rec, i) => (
                                        <tr key={rec.id} style={{ background: i % 2 === 0 ? '#ffffff' : '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                                            <td style={{ padding: '8px 10px', color: '#94a3b8', fontWeight: 700 }}>{feeHistory.length - i}</td>
                                            <td style={{ padding: '8px 10px', color: '#047857', fontWeight: 800 }}>{rec.voucher_no}</td>
                                            <td style={{ padding: '8px 10px' }}>{rec.fee_type?.split('/')[0].trim()}</td>
                                            <td style={{ padding: '8px 10px', fontWeight: 700 }}>{rec.fee_month} {rec.fee_year}</td>
                                            <td style={{ padding: '8px 10px', fontWeight: 800, color: '#064e3b' }}>Rs. {rec.fee_amount}</td>
                                            <td style={{ padding: '8px 10px' }}>{rec.payment_method}</td>
                                            <td style={{ padding: '8px 10px', whiteSpace: 'nowrap' }}>{rec.voucher_date ? new Date(rec.voucher_date).toLocaleDateString('en-GB') : '─'}</td>
                                            <td style={{ padding: '8px 10px' }}>{rec.receiver || '─'}</td>
                                            <td style={{ padding: '8px 10px', color: '#64748b', maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{rec.remarks || '─'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Summary */}
                        <div style={{ margin: '0 36px 28px', background: 'linear-gradient(135deg, #064e3b, #0f766e)', borderRadius: '12px', padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <div style={{ display: 'flex', gap: '40px' }}>
                                <div>
                                    <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Total Vouchers</div>
                                    <div style={{ color: '#fff', fontSize: '22px', fontWeight: 900 }}>{feeHistory.length}</div>
                                </div>
                                <div>
                                    <div style={{ color: 'rgba(255,255,255,0.65)', fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Total Amount Paid</div>
                                    <div style={{ color: '#fff', fontSize: '22px', fontWeight: 900 }}>
                                        Rs. {feeHistory.reduce((s, r) => s + (parseInt(r.fee_amount?.replace(/,/g, '') || 0, 10)), 0).toLocaleString()}
                                    </div>
                                </div>
                            </div>
                            <div style={{ textAlign: 'right', color: 'rgba(255,255,255,0.7)', fontSize: '11px' }}>
                                <div>Huffaz Schooling System</div>
                                <div>Al-Ghaffar Jamia Sub Branch</div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div style={{ borderTop: '1px solid #e2e8f0', padding: '10px 36px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#94a3b8', fontSize: '10px' }}>
                            <span>This is a computer-generated report. No signature required.</span>
                            <span>Printed: {new Date().toLocaleString('en-GB')}</span>
                        </div>

                    </div>
                </div>
            )}

            <main className={styles.pageShell}>

                {/* ── Top Bar ── */}
                <div className={styles.topBar}>
                    <div className={styles.topBarLeft}>
                        <p className={styles.breadcrumb}>
                            Al-Ghaffar <span>›</span> Huffaz Schooling <span>›</span> Fee Voucher
                        </p>
                        <h1 className={styles.heading}>Fee Voucher &nbsp;/&nbsp; فیس وصولی رسید</h1>
                        <p className={styles.subtitle}>Student ki fees درج کریں اور PDF / JPG بنائیں</p>
                    </div>
                    <button className={styles.backButton} onClick={() => router.push('/AlGhaffar/HuffazSchooling')}>
                        ← Back to Students
                    </button>
                </div>

                {/* ── Student Banner ── */}
                {student ? (
                    <div className={styles.studentBanner}>
                        <div className={styles.studentCard}>
                            <div className={styles.studentAvatar}>{avatarLetter}</div>
                            <div className={styles.studentCardInfo}>
                                <div className={styles.infoItem}>
                                    <span className={styles.infoLabel}>Roll No</span>
                                    <span className={styles.infoValue}>{student.roll_number}</span>
                                </div>
                                <div className={styles.infoItem}>
                                    <span className={styles.infoLabel}>Student Name</span>
                                    <span className={styles.infoValue}>{student.std_name}</span>
                                </div>
                                <div className={styles.infoItem}>
                                    <span className={styles.infoLabel}>Father Name</span>
                                    <span className={styles.infoValue}>{student.std_fname}</span>
                                </div>
                                <div className={styles.infoItem}>
                                    <span className={styles.infoLabel}>Phone</span>
                                    <span className={styles.infoValue}>{student.std_fphone || '─'}</span>
                                </div>
                                <div className={styles.infoItem}>
                                    <span className={styles.infoLabel}>Age</span>
                                    <span className={styles.infoValue}>{student.std_age || '─'}</span>
                                </div>
                            </div>
                            <span className={styles.residentBadge}>{student.std_resident}</span>
                        </div>
                    </div>
                ) : !loadingStudent && (
                    <div className={styles.studentBanner}>
                        <div className={styles.emptyCard}>Student not found. Please go back and select a student.</div>
                    </div>
                )}

                {/* ── Fee History ── */}
                {student && (
                    <div className={styles.historySection}>
                        <div className={styles.historyCard}>
                            <div className={styles.historyHeader}>
                                <div className={styles.historyHeaderLeft}>
                                    <span className={styles.historyIcon}>📋</span>
                                    <div>
                                        <p className={styles.historyKicker}>Fee Records</p>
                                        <h3 className={styles.historyTitle}>Payment History / فیس ادائیگی کی تاریخ</h3>
                                    </div>
                                </div>
                                <div className={styles.historyFilters}>
                                    <select
                                        className={styles.historyYearSelect}
                                        value={filterYear}
                                        onChange={(e) => {
                                            setFilterYear(e.target.value);
                                            fetchFeeHistory(student.roll_number, e.target.value);
                                        }}
                                    >
                                        <option value="">All Years</option>
                                        {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                                    </select>
                                    <span className={styles.historyCount}>{feeHistory.length} records</span>
                                    <button
                                        className={styles.reportBtn}
                                        onClick={handleGenerateReport}
                                        disabled={generatingReport || feeHistory.length === 0}
                                        title="Download full PDF report"
                                    >
                                        {generatingReport
                                            ? <><span className={styles.fvSpinner}></span> Generating…</>
                                            : <>📊 Full Report</>}
                                    </button>
                                </div>
                            </div>

                            {historyLoading ? (
                                <div className={styles.historyLoading}>
                                    <div className={styles.spinner}></div>
                                </div>
                            ) : feeHistory.length === 0 ? (
                                <div className={styles.historyEmpty}>
                                    <span>📭</span>
                                    <p>کوئی فیس ریکارڈ نہیں ملا</p>
                                </div>
                            ) : (
                                <>
                                    {/* Desktop table */}
                                    <div className={styles.historyTableWrap}>
                                        <table className={styles.historyTable}>
                                            <thead>
                                                <tr>
                                                    <th>#</th>
                                                    <th>Voucher No</th>
                                                    <th>Fee Type</th>
                                                    <th>Month / Year</th>
                                                    <th>Amount</th>
                                                    <th>Payment</th>
                                                    <th>Date</th>
                                                    <th>Receiver</th>
                                                    <th>Remarks</th>
                                                    <th>Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {feeHistory.map((rec, i) => (
                                                    <tr key={rec.id}>
                                                        <td className={styles.htdSerial}>{feeHistory.length - i}</td>
                                                        <td><span className={styles.voucherTag}>{rec.voucher_no}</span></td>
                                                        <td>{rec.fee_type?.split('/')[0].trim()}</td>
                                                        <td className={styles.htdMonth}>{rec.fee_month} {rec.fee_year}</td>
                                                        <td className={styles.htdAmount}>Rs. {rec.fee_amount}</td>
                                                        <td>{rec.payment_method}</td>
                                                        <td>{rec.voucher_date ? new Date(rec.voucher_date).toLocaleDateString('en-GB') : '─'}</td>
                                                        <td>{rec.receiver || '─'}</td>
                                                        <td className={styles.htdRemarks}>{rec.remarks || '─'}</td>
                                                        <td>
                                                            <div className={styles.htdActions}>
                                                                <button className={styles.htdBtn} title="Edit" onClick={() => handleEditOpen(rec)}>✏️</button>
                                                                <button className={`${styles.htdBtn} ${styles.htdBtnDown}`} title="Download Receipt" disabled={downloadingId === rec.id} onClick={() => handleDownloadReceipt(rec)}>
                                                                    {downloadingId === rec.id ? '…' : '📥'}
                                                                </button>
                                                                <button className={`${styles.htdBtn} ${styles.htdBtnDel}`} title="Delete" disabled={deletingId === rec.id} onClick={() => handleDelete(rec.id)}>
                                                                    {deletingId === rec.id ? '…' : '🗑️'}
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* Mobile cards */}
                                    <div className={styles.historyMobileList}>
                                        {feeHistory.map((rec, i) => (
                                            <div key={rec.id} className={styles.historyMobileCard}>
                                                <div className={styles.hmcTop}>
                                                    <span className={styles.voucherTag}>{rec.voucher_no}</span>
                                                    <span className={styles.htdAmount}>Rs. {rec.fee_amount}</span>
                                                </div>
                                                <div className={styles.hmcRow}>
                                                    <span className={styles.hmcLabel}>Month</span>
                                                    <span className={styles.hmcVal}>{rec.fee_month} {rec.fee_year}</span>
                                                </div>
                                                <div className={styles.hmcRow}>
                                                    <span className={styles.hmcLabel}>Type</span>
                                                    <span className={styles.hmcVal}>{rec.fee_type?.split('/')[0].trim()}</span>
                                                </div>
                                                <div className={styles.hmcRow}>
                                                    <span className={styles.hmcLabel}>Payment</span>
                                                    <span className={styles.hmcVal}>{rec.payment_method}</span>
                                                </div>
                                                <div className={styles.hmcRow}>
                                                    <span className={styles.hmcLabel}>Date</span>
                                                    <span className={styles.hmcVal}>{rec.voucher_date ? new Date(rec.voucher_date).toLocaleDateString('en-GB') : '─'}</span>
                                                </div>
                                                <div className={styles.hmcRow}>
                                                    <span className={styles.hmcLabel}>Receiver</span>
                                                    <span className={styles.hmcVal}>{rec.receiver || '─'}</span>
                                                </div>
                                                {rec.remarks && (
                                                    <div className={styles.hmcRemarks}>{rec.remarks}</div>
                                                )}
                                                <div className={styles.hmcActions}>
                                                    <button className={styles.htdBtn} onClick={() => handleEditOpen(rec)}>✏️ Edit</button>
                                                    <button className={`${styles.htdBtn} ${styles.htdBtnDown}`} disabled={downloadingId === rec.id} onClick={() => handleDownloadReceipt(rec)}>
                                                        {downloadingId === rec.id ? '…' : '📥 Download'}
                                                    </button>
                                                    <button className={`${styles.htdBtn} ${styles.htdBtnDel}`} disabled={deletingId === rec.id} onClick={() => handleDelete(rec.id)}>
                                                        {deletingId === rec.id ? '…' : '🗑️ Delete'}
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Summary bar */}
                                    <div className={styles.historySummary}>
                                        <span>Total Paid:</span>
                                        <strong>
                                            Rs. {feeHistory.reduce((sum, r) => sum + (parseInt(r.fee_amount?.replace(/,/g, '') || 0, 10)), 0).toLocaleString()}
                                        </strong>
                                        <span style={{ marginLeft: 'auto' }}>{feeHistory.length} voucher{feeHistory.length !== 1 ? 's' : ''}</span>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                )}

                {/* ── Main Layout ── */}
                {student && (
                    <div className={styles.mainLayout}>

                        {/* ────── FORM ────── */}
                        <div className={styles.formCard}>
                            <div className={styles.formCardHeader}>
                                <div>
                                    <p className={styles.formCardKicker}>Fee Entry</p>
                                    <h2 className={styles.formCardTitle}>Fee Details / فیس کی تفصیل</h2>
                                </div>
                                <span className={styles.formTypeBadge}>{feeTypeShort}</span>
                            </div>

                            <form onSubmit={handleSubmit}>
                                <div className={styles.formBody}>

                                    {/* Section 1: Fee Info */}
                                    <div className={styles.formSection}>
                                        <div className={styles.formSectionHeader}>
                                            <div className={styles.formSectionIcon}>📋</div>
                                            <p className={styles.formSectionTitle}>Fee Information</p>
                                        </div>

                                        <div className={styles.formGrid3}>
                                            <div className={`${styles.DevInputField} ${styles.span3}`}>
                                                <label className={styles.InputLabel}>Fee Type / فیس قسم *</label>
                                                <select className={styles.InputField} name="fee_type" value={form.fee_type} onChange={handleChange} required>
                                                    {FEE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                                                </select>
                                            </div>

                                            <div className={styles.DevInputField}>
                                                <label className={styles.InputLabel}>Month / مہینہ *</label>
                                                <select className={styles.InputField} name="fee_month" value={form.fee_month} onChange={handleChange} required>
                                                    {MONTHS.map((m) => <option key={m} value={m}>{m}</option>)}
                                                </select>
                                            </div>

                                            <div className={styles.DevInputField}>
                                                <label className={styles.InputLabel}>Year / سال *</label>
                                                <select className={styles.InputField} name="fee_year" value={form.fee_year} onChange={handleChange} required>
                                                    {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                                                </select>
                                            </div>

                                            <div className={styles.DevInputField}>
                                                <label className={styles.InputLabel}>Date / تاریخ *</label>
                                                <input type="date" className={styles.InputField} name="voucher_date" value={form.voucher_date} onChange={handleChange} required />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Section 2: Payment */}
                                    <div className={styles.formSection}>
                                        <div className={styles.formSectionHeader}>
                                            <div className={styles.formSectionIcon}>💳</div>
                                            <p className={styles.formSectionTitle}>Payment Details</p>
                                        </div>

                                        <div className={styles.formGrid2}>
                                            <div className={styles.DevInputField}>
                                                <label className={styles.InputLabel}>Amount (Rs.) / رقم *</label>
                                                <div className={styles.InputWrapper}>
                                                    <span className={styles.InputPrefix}>Rs.</span>
                                                    <input
                                                        type="text"
                                                        className={`${styles.InputField} ${styles.withPrefix}`}
                                                        placeholder="1,500"
                                                        name="fee_amount"
                                                        value={form.fee_amount}
                                                        onChange={handleAmount}
                                                        required
                                                    />
                                                </div>
                                            </div>

                                            <div className={styles.DevInputField}>
                                                <label className={styles.InputLabel}>Payment Method / ادائیگی *</label>
                                                <select className={styles.InputField} name="payment_method" value={form.payment_method} onChange={handleChange} required>
                                                    {PAYMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
                                                </select>
                                            </div>

                                            <div className={`${styles.DevInputField} ${styles.span2}`}>
                                                <label className={styles.InputLabel}>Received By / وصول کنندہ *</label>
                                                <select className={styles.InputField} name="receiver" value={form.receiver} onChange={handleChange} required>
                                                    <option value="" disabled>Select receiver</option>
                                                    <option value="Aqeel Ahmed">Aqeel Ahmed</option>
                                                    <option value="Ubaid Ur Rehman">Ubaid Ur Rehman</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Section 3: Remarks */}
                                    <div className={styles.formSection}>
                                        <div className={styles.formSectionHeader}>
                                            <div className={styles.formSectionIcon}>📝</div>
                                            <p className={styles.formSectionTitle}>Additional Notes</p>
                                        </div>
                                        <div className={styles.DevInputField}>
                                            <label className={styles.InputLabel}>Remarks / نوٹ (Optional)</label>
                                            <textarea className={styles.InputField} name="remarks" placeholder="Any additional notes or comments…" value={form.remarks} onChange={handleChange} />
                                        </div>
                                    </div>
                                </div>

                                <div className={styles.formFooter}>
                                    <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
                                        {isSubmitting ? (
                                            <>
                                                <span className={styles.fvSpinner}></span>
                                                Saving…
                                            </>
                                        ) : (
                                            <>💾 Save &amp; Generate Voucher</>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>

                        {/* ────── LIVE PREVIEW PANEL ────── */}
                        <div className={styles.previewPanel}>

                            <div className={styles.previewCard}>
                                <div className={styles.previewCardHeader}>
                                    <p className={styles.previewCardTitle}>Live Preview</p>
                                    <span className={styles.liveBadge}>
                                        <span className={styles.liveDot}></span>
                                        Live
                                    </span>
                                </div>
                                <div className={styles.previewScroller}>

                                    {/* ════ VOUCHER SHEET ════ */}
                                    <div id="feeVoucherSheet" className={styles.voucherSheet}>

                                        {/* Header */}
                                        <div className={styles.voucherHeader}>
                                            <img
                                                src="/portal/jamia_ali_white_logo.png"
                                                alt="Jamia Ali Logo"
                                                className={styles.voucherLogo}
                                            />
                                            <div className={styles.voucherDivider}></div>
                                            <p className={styles.voucherInstitution}>Al-Ghaffar Jamia Sub Branch</p>
                                            <p className={styles.voucherBranch}>Huffaz Schooling System — جامعہ الغفار</p>
                                            <div className={styles.voucherTitleBadge}>
                                                Fee Receipt &nbsp;/&nbsp; فیس رسید
                                            </div>
                                        </div>

                                        {/* Meta Bar */}
                                        <div className={styles.voucherMeta}>
                                            <div className={styles.voucherMetaCell}>
                                                <span className={styles.voucherMetaKey}>Voucher No</span>
                                                <span className={styles.voucherMetaVal}>{displayVoucherNo}</span>
                                            </div>
                                            <div className={styles.voucherMetaCell}>
                                                <span className={styles.voucherMetaKey}>Date / تاریخ</span>
                                                <span className={styles.voucherMetaVal}>{displayDate}</span>
                                            </div>
                                        </div>

                                        {/* Body */}
                                        <div className={styles.voucherBody}>

                                            {/* Student Info */}
                                            <div className={styles.voucherSection}>
                                                <div className={styles.voucherSectionHeader}>
                                                    <span className={styles.voucherSectionDot}></span>
                                                    <p className={styles.voucherSectionTitle}>Student Information / طالب علم</p>
                                                </div>
                                                <table className={styles.voucherTable}>
                                                    <tbody>
                                                        <tr>
                                                            <td className={styles.tdKey}>Roll No</td>
                                                            <td className={styles.tdVal}>{student.roll_number}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className={styles.tdKey}>Name / نام</td>
                                                            <td className={styles.tdVal}>{student.std_name}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className={styles.tdKey}>Father / والد</td>
                                                            <td className={styles.tdVal}>{student.std_fname}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className={styles.tdKey}>Status</td>
                                                            <td className={styles.tdVal}>{student.std_resident}</td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </div>

                                            {/* Fee Details */}
                                            <div className={styles.voucherSection}>
                                                <div className={styles.voucherSectionHeader}>
                                                    <span className={styles.voucherSectionDot}></span>
                                                    <p className={styles.voucherSectionTitle}>Fee Details / فیس تفصیل</p>
                                                </div>
                                                <table className={styles.voucherTable}>
                                                    <tbody>
                                                        <tr>
                                                            <td className={styles.tdKey}>Fee Type</td>
                                                            <td className={styles.tdVal}>{feeTypeShort}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className={styles.tdKey}>Period / مدت</td>
                                                            <td className={styles.tdVal}>{form.fee_month} {form.fee_year}</td>
                                                        </tr>
                                                        <tr>
                                                            <td className={styles.tdKey}>Payment / ادائیگی</td>
                                                            <td className={styles.tdVal}>{form.payment_method}</td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </div>

                                            {/* Amount */}
                                            <div className={styles.voucherAmountBox}>
                                                <div className={styles.voucherAmountLabel}>Amount Received / وصول شدہ رقم</div>
                                                <div className={styles.voucherAmountValue}>
                                                    Rs.&nbsp;{form.fee_amount || '0'}/-
                                                </div>
                                                <div className={styles.voucherAmountSub}>
                                                    {form.fee_month} {form.fee_year} &mdash; {feeTypeShort}
                                                </div>
                                            </div>

                                            {/* Remarks */}
                                            {form.remarks && (
                                                <div className={styles.voucherRemarks}>
                                                    <div className={styles.voucherRemarksLabel}>Note / نوٹ</div>
                                                    {form.remarks}
                                                </div>
                                            )}
                                        </div>

                                        {/* Signatures */}
                                        <div className={styles.voucherSignSection}>
                                            <div className={styles.signatureBox}>
                                                <div className={styles.signatureLine}></div>
                                                <div className={styles.signatureName}>{form.receiver || '─'}</div>
                                                <div className={styles.signatureLabel}>Received By / وصول کنندہ</div>
                                            </div>
                                        </div>

                                        {/* Footer Note */}
                                        <div className={styles.voucherFooterNote}>
                                            This is a computer-generated receipt.<br />
                                            No physical stamp or signature required.
                                        </div>

                                    </div>
                                    {/* ════ END VOUCHER SHEET ════ */}

                                </div>
                            </div>

                            {/* Export Buttons */}
                            <div className={styles.exportCard}>
                                <p className={styles.exportTitle}>Export / Download</p>
                                <div className={styles.exportRow}>
                                    <button className={styles.pdfButton} type="button" onClick={handleSavePDF}>
                                        📄 Save PDF
                                    </button>
                                    <button className={styles.jpgButton} type="button" onClick={() => handleSaveJPG(savedVoucherNo)}>
                                        🖼️ Save JPG
                                    </button>
                                    <button className={styles.printButton} type="button" onClick={() => window.print()}>
                                        🖨️ Print
                                    </button>
                                </div>
                            </div>

                        </div>
                        {/* ────── END PREVIEW PANEL ────── */}

                    </div>
                )}
            </main>
        </SessionGuard>
    );
}
