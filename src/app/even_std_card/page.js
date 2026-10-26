'use client';

import { useRef, useState, useEffect, Suspense } from 'react';
import cardStyles from '../EveningStudents/GenerateCard/GenerateCard.module.css';
import styles from './EvenStdCard.module.css';

const CLASSES = [
  { value: 'Darasat', label: 'Darasat (دراسات)', urdu: 'درجہ دراسات' },
  { value: 'Oula', label: 'Oula (اولی)', urdu: 'درجہ اولی' },
  { value: 'Sania', label: 'Sania (ثانیہ)', urdu: 'درجہ ثانیہ' },
  { value: 'Salisa', label: 'Salisa (ثالثہ)', urdu: 'درجہ ثالثہ' },
  { value: 'Rabia', label: 'Rabia (رابعہ)', urdu: 'درجہ رابعہ' },
  { value: 'Khamisa', label: 'Khamisa (خامسہ)', urdu: 'درجہ خامسہ' },
  { value: 'Sadisa', label: 'Sadisa (سادسہ)', urdu: 'درجہ سادسہ' },
  { value: 'Sabia', label: 'Sabia (سابعہ)', urdu: 'درجہ سابعہ' },
  { value: 'Dorah', label: 'Dorah (دورہ)', urdu: 'دورہ حدیث' },
];

// Placeholder photo drawn as a PNG data URL — html2canvas can't paint SVG images
// and a remote placeholder would taint the canvas, so neither works for downloads.
let placeholderCache = '';
const getPhotoPlaceholder = () => {
  if (placeholderCache || typeof document === 'undefined') return placeholderCache;
  const c = document.createElement('canvas');
  c.width = 200; c.height = 240;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 200, 240);
  ctx.fillStyle = '#94a3b8';
  ctx.beginPath(); ctx.arc(100, 90, 40, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(100, 240, 70, 80, 0, Math.PI, 0); ctx.fill();
  placeholderCache = c.toDataURL('image/png');
  return placeholderCache;
};

// DB dates arrive as UTC ISO strings — shift to local time before taking the date part
const toLocalDate = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d)) return '';
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split('T')[0];
};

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

export default function EvenStdCardLayout() {
  const [pageActive, setPageActive] = useState(null);

  useEffect(() => {
    const minDelay = new Promise(resolve => setTimeout(resolve, 1200));
    Promise.all([
      fetch('/portal/api/admin/page-settings').then(r => r.json()).catch(() => null),
      minDelay,
    ]).then(([data]) => {
      if (data && data.success) {
        const p = data.data.find(pg => pg.page_name === 'EvenStdCard');
        setPageActive(p ? p.is_active === 1 : true);
      } else setPageActive(true);
    });
  }, []);

  if (pageActive === null) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4f8' }}>
      <img src="/portal/1203.gif" alt="Loading..." style={{ width: "50%", height: "50%", objectFit: 'contain' }} />
    </div>
  );
  if (!pageActive) return <PageUnavailableScreen />;
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <EvenStdCard />
    </Suspense>
  );
}

function EvenStdCard() {
  const [rollSuffix, setRollSuffix] = useState('');
  const [selectedClass, setSelectedClass] = useState('Oula');
  const [student, setStudent] = useState(null);
  const [language, setLanguage] = useState('english');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState('');
  const [photoError, setPhotoError] = useState(false);
  const captureRef = useRef(null);
  const fitRef = useRef(null);
  const scaleRef = useRef(null);
  const [fit, setFit] = useState({ scale: 1, height: 'auto' });

  // Cards are a fixed 480px wide; on narrow screens shrink them to fit instead of overflowing
  useEffect(() => {
    if (!student) return;
    const outer = fitRef.current, inner = captureRef.current;
    if (!outer || !inner) return;
    const update = () => {
      const scale = Math.min(1, outer.clientWidth / inner.offsetWidth);
      setFit({ scale, height: scale < 1 ? `${inner.offsetHeight * scale}px` : 'auto' });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(outer);
    ro.observe(inner);
    return () => ro.disconnect();
  }, [student, language]);

  // Downloads must capture the cards at full size, so lift the fit-to-screen scale while capturing
  const atFullSize = async (fn) => {
    const el = scaleRef.current;
    const prev = el.style.transform;
    el.style.transform = 'none';
    try {
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      return await fn();
    } finally {
      el.style.transform = prev;
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!rollSuffix.trim()) { setError('Please enter a roll number.'); return; }
    const rollNumber = `JAM-E-${rollSuffix.trim()}`;
    setError('');
    setStudent(null);
    setLoading(true);
    try {
      const res = await fetch(`/portal/api/even_std_card?roll_number=${encodeURIComponent(rollNumber)}&std_class=${selectedClass}`);
      const json = await res.json();
      if (json.success) {
        setPhotoError(false);
        setStudent(json.data);
      } else {
        setError(json.error || 'Student not found.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const captureCard = async (el, scale) => {
    const html2canvas = (await import('html2canvas')).default;
    return html2canvas(el, { scale, useCORS: true, backgroundColor: '#ffffff', logging: false });
  };

  const handleDownloadPDF = async () => {
    setExporting('pdf');
    try {
      const jsPDF = (await import('jspdf')).jsPDF;
      const cardFormat = [85.6, 53.98]; // standard CR-80 card size (mm), landscape
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: cardFormat });
      const cards = captureRef.current.querySelectorAll('[data-card]');
      const canvases = await atFullSize(async () => {
        const out = [];
        for (const card of cards) out.push(await captureCard(card, 3));
        return out;
      });
      canvases.forEach((canvas, i) => {
        if (i > 0) pdf.addPage(cardFormat, 'landscape');
        const pageWidth = pdf.internal.pageSize.getWidth();
        const imgHeight = (canvas.height * pageWidth) / canvas.width;
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, pageWidth, imgHeight);
      });
      pdf.save(`student-card-${student.roll_number}.pdf`);
    } finally {
      setExporting('');
    }
  };

  const handleDownloadJPG = async () => {
    setExporting('jpg');
    try {
      const canvas = await atFullSize(() => captureCard(captureRef.current, 2));
      await new Promise(resolve => canvas.toBlob(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `student-card-${student.roll_number}.jpg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        resolve();
      }, 'image/jpeg', 0.95));
    } finally {
      setExporting('');
    }
  };

  const classEntry = student ? CLASSES.find(c => c.value === student.std_class) : null;
  const photoSrc = student?.std_picture && !photoError ? `/portal${student.std_picture}` : getPhotoPlaceholder();
  const card = student ? {
    roll_number: student.roll_number,
    std_name: student.std_name || '',
    std_fname: student.std_fname || '',
    std_name_urdu: student.std_name_urdu || student.std_name || '',
    std_fname_urdu: student.std_fname_urdu || student.std_fname || '',
    std_age: student.std_age || '',
    std_class: student.std_class || '',
    std_class_urdu: student.std_class_urdu || classEntry?.urdu || student.std_class || '',
    std_fphone: student.std_fphone || '',
    std_fcurrentaddress: student.std_fcurrentaddress || '',
    std_Address_urdu: student.std_Address_urdu || student.std_fcurrentaddress || '',
    std_Issue_date: toLocalDate(student.std_Issue_date),
    std_Exp_date: toLocalDate(student.std_Exp_date),
  } : null;

  const photo = (
    <div className={cardStyles.photoWrap}>
      <img src={photoSrc} alt="student" className={cardStyles.studentPhoto} onError={() => setPhotoError(true)} />
      {card?.roll_number && <span className={cardStyles.rollBadge}>#{card.roll_number}</span>}
    </div>
  );

  const infoRows = (rows, rtl) => (
    <table className={`${cardStyles.infoTable} ${rtl ? cardStyles.infoTableRtl : ''}`}>
      <tbody>
        {rows.map(([label, field]) => (
          <tr key={field} className={cardStyles.infoRow}>
            {rtl ? (
              <>
                <td className={cardStyles.infoValue}>{card[field]}</td>
                <td className={cardStyles.infoLabel}><p>{':' + label}</p></td>
              </>
            ) : (
              <>
                <td className={cardStyles.infoLabel}>{label}</td>
                <td className={cardStyles.infoValue}>
                  {field === 'std_age' && card[field] ? `${card[field]} Years` : card[field]}
                </td>
              </>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div className={styles.page}>

      {/* ── Search Panel ────────────────────────────────────── */}
      <section className={`${styles.panel} ${styles.noPrint}`}>
        <div className={styles.header}>
          <img src="/portal/jamia_ali_logo.png" alt="Jamia Ali Logo" className={styles.logo} />
          <h1 className={styles.title}>Student ID Card</h1>
          <p className={styles.subtitle}>Evening Students — apna darja aur roll number darj karein</p>
        </div>

        <form className={styles.form} onSubmit={handleGenerate}>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="cardClass">Class (Darja)</label>
            <select
              id="cardClass"
              className={styles.select}
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
            >
              {CLASSES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="cardRoll">Roll Number</label>
            <div className={styles.rollGroup}>
              <span className={styles.rollPrefix}>JAM-E-</span>
              <input
                id="cardRoll"
                className={styles.rollInput}
                type="text"
                inputMode="numeric"
                placeholder="e.g. 1001"
                maxLength={6}
                value={rollSuffix}
                onChange={(e) => setRollSuffix(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          </div>

          <button className={styles.submitBtn} type="submit" disabled={loading}>
            {loading && <span className={styles.spinner} />}
            {loading ? 'Searching...' : 'Generate Card'}
          </button>
          {error && <p className={styles.error}>{error}</p>}
        </form>
      </section>

      {/* ── ID Card ──────────────────────────────────────────── */}
      {card && (
        <div className={styles.cardArea}>
          <div className={`${styles.langToggle} ${styles.noPrint}`}>
            <button
              onClick={() => setLanguage('english')}
              className={`${styles.langBtn} ${language === 'english' ? styles.langBtnActive : ''}`}
            >
              English
            </button>
            <button
              onClick={() => setLanguage('urdu')}
              className={`${styles.langBtn} ${language === 'urdu' ? styles.langBtnActive : ''}`}
            >
              اردو
            </button>
          </div>

          <div ref={fitRef} className={styles.cardFit} style={{ height: fit.height }}>
            <div ref={scaleRef} className={styles.cardScale} style={{ transform: `scale(${fit.scale})` }}>
            <div ref={captureRef} className={styles.cardsCapture}>
              <div className={cardStyles.cardsStack}>
                {language === 'english' ? (
                  <>
                    <div data-card className={cardStyles.idCard}>
                      <img src="/portal/FormTopImg-01.jpg" alt="Form Top" className={cardStyles.bannerImg} />
                      <h3 className={cardStyles.cardTitle}>Student ID Card</h3>
                      <div className={cardStyles.infoBlock}>
                        {photo}
                        {infoRows([
                          ['Student Name:', 'std_name'],
                          ['Father/Gurdian:', 'std_fname'],
                          ['Age:', 'std_age'],
                          ['Class:', 'std_class'],
                        ], false)}
                      </div>
                    </div>

                    <div data-card className={cardStyles.idCard}>
                      <h3 className={cardStyles.cardTitle}>Card Details</h3>
                      {infoRows([
                        ['Roll Number:', 'roll_number'],
                        ['Contact:', 'std_fphone'],
                        ['Address:', 'std_fcurrentaddress'],
                        ['Issue Date:', 'std_Issue_date'],
                        ['Expire Date:', 'std_Exp_date'],
                      ], false)}
                    </div>
                  </>
                ) : (
                  <>
                    <div data-card className={cardStyles.idCard}>
                      <img src="/portal/FormTopImg-01.jpg" alt="Form Top" className={cardStyles.bannerImg} />
                      <h3 className={cardStyles.cardTitle}>Student ID Card</h3>
                      <div className={cardStyles.infoBlock}>
                        {infoRows([
                          ['طالب علم کا نام', 'std_name_urdu'],
                          ['والد کا نام', 'std_fname_urdu'],
                          ['عمر', 'std_age'],
                          ['کلاس', 'std_class_urdu'],
                        ], true)}
                        {photo}
                      </div>
                    </div>

                    <div data-card className={cardStyles.idCard}>
                      <h3 className={cardStyles.cardTitle}>تفصیلات</h3>
                      {infoRows([
                        ['رول نمبر', 'roll_number'],
                        ['رابطہ نمبر', 'std_fphone'],
                        ['پتہ', 'std_Address_urdu'],
                        ['میعاد شروع', 'std_Issue_date'],
                        ['میعاد ختم', 'std_Exp_date'],
                      ], true)}
                    </div>
                  </>
                )}
              </div>
            </div>
            </div>
          </div>

          <div className={`${styles.downloadRow} ${styles.noPrint}`}>
            <button className={`${styles.dlBtn} ${styles.dlBtnPrimary}`} onClick={handleDownloadJPG} disabled={!!exporting}>
              {exporting === 'jpg' && <span className={styles.spinner} />}
              {exporting === 'jpg' ? 'Saving...' : 'Download JPG'}
            </button>
            <button className={styles.dlBtn} onClick={handleDownloadPDF} disabled={!!exporting}>
              {exporting === 'pdf' && <span className={styles.spinner} />}
              {exporting === 'pdf' ? 'Saving...' : 'Download PDF'}
            </button>
          </div>
          <p className={`${styles.hint} ${styles.noPrint}`}>
            Card mein koi ghalti ho to madarsa office se rabta karein.
          </p>
        </div>
      )}
    </div>
  );
}
