'use client';

import { useRef, useState, useEffect, Suspense } from 'react';
import styles from './EvenStdResult.module.css';

let html2canvasModule = null;
let fontLoadPromise = null;
if (typeof window !== 'undefined') {
  import('html2canvas').then(m => { html2canvasModule = m.default; });
}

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

const CLASS_SUBJECTS = {
  Darasat: [['subj1', 'ترجمہ'], ['subj2', 'علم الصرف'], ['subj3', 'علم النحو'], ['subj4', 'معارف الحدیث'], ['subj5', 'الطریقۃ العصریہ/تعلیم الاسلام'], ['subj6', 'بہشتی زیور']],
  Oula: [['subj1', 'علم الصرف'], ['subj2', 'اجراء الصرف'], ['subj3', 'تعلیم النحو'], ['subj4', 'الطریقۃ العصریہ'], ['subj5', 'تدریب النحو'], ['subj6', 'الفقہ المیسر']],
  Sania: [['subj1', 'تفسیر القرآن'], ['subj2', 'قدوری اول'], ['subj3', 'فوائد مکیہ / تجوید / املا / خوشخطی'], ['subj4', 'علم الصیغہ'], ['subj5', 'ہدایۃ النحو'], ['subj6', 'تیسیر المنطق'], ['subj7', 'القراءة الراشدہ / معلم الانشاء']],
  Salisa: [['subj1', 'کافیہ'], ['subj2', 'قدوری ثانی'], ['subj3', 'اصول الشاشی'], ['subj4', 'تفسیر القرآن'], ['subj5', 'نفحۃ العرب'], ['subj6', 'شرح التہذیب'], ['subj7', 'ریاض الصالحین']],
  Rabia: [['subj1', 'تفسیر القرآن'], ['subj2', 'کنز جلد ثانی'], ['subj3', 'مقامات'], ['subj4', 'قطبی'], ['subj5', 'نور الانوار'], ['subj6', 'شرح جامی'], ['subj7', 'کنز جلد اول']],
  Khamisa: [['subj1', 'تفسیر القرآن'], ['subj2', 'ہدایہ جلد اول'], ['subj3', 'مختصر المعانی اول'], ['subj4', 'دیوان متنبی'], ['subj5', 'مختصر المعانی ثانی'], ['subj6', 'انتباھات مفیدہ'], ['subj7', 'حسامی']],
  Sadisa: [['subj1', 'کتاب الآثار'], ['subj2', 'توضیح'], ['subj3', 'ہدایہ جلد ثانی'], ['subj4', 'جلالین جلد اول'], ['subj5', 'جلالین جلد ثانی'], ['subj6', 'شرح العقائد و فہم فلکیات'], ['subj7', 'دیوان حماسہ']],
  Sabia: [['subj1', 'تفسیر بیضاوی'], ['subj2', 'ہدایہ جلد سوم'], ['subj3', 'مشکوۃ جلد دوم'], ['subj4', 'التبیان / آئینہ قادیانیت'], ['subj5', 'نخبۃ الفکر / تیسیر مصطلح الحدیث'], ['subj6', 'مشکوۃ جلد اول'], ['subj7', 'ہدایہ جلد چہارم']],
  Dorah: [['subj1', 'بخاری اول'], ['subj2', 'بخاری ثانی'], ['subj3', 'ترمذی اول'], ['subj4', 'ترمذی ثانی'], ['subj5', 'مسلم'], ['subj6', 'سنن نسائی و ابن ماجہ'], ['subj7', 'سنن ابو داؤد'], ['subj8', 'طحاوی شریف']],
};

const RESIDENT_URDU = { Resident: 'رہائشی', 'Non-Resident': 'غیر رہائشی' };

const EXAM_LABELS = {
  yak: { title: 'یک ماہی نتیجہ', short: 'یک ماہی' },
  sah: { title: 'سہ ماہی نتیجہ', short: 'سہ ماہی' },
  shash: { title: 'ششماہی نتیجہ', short: 'ششماہی' },
};

const getGrade = (pct) => {
  if (pct === null || isNaN(pct)) return null;
  if (pct >= 80) return { label: 'ممتاز', color: '#15803d', bg: '#dcfce7' };
  if (pct >= 60) return { label: 'جید جدا', color: '#1d4ed8', bg: '#dbeafe' };
  if (pct >= 50) return { label: 'جید', color: '#0369a1', bg: '#e0f2fe' };
  if (pct >= 40) return { label: 'مقبول', color: '#b45309', bg: '#fef3c7' };
  return { label: 'راسب', color: '#b91c1c', bg: '#fee2e2' };
};

const buildExamSets = (std_class) => {
  const base = CLASS_SUBJECTS[std_class] || [];
  const isDorah = std_class === 'Dorah';
  const sahStart = isDorah ? 9 : 8;
  const shashStart = isDorah ? 17 : 15;
  return {
    yak: base.map(([f, n]) => [f, n, 50]),
    sah: base.map(([, n], i) => [`subj${sahStart + i}`, n, 100]),
    shash: base.map(([, n], i) => [`subj${shashStart + i}`, n, 100]),
  };
};

const calcSetStats = (set, marks) => {
  let obtained = 0, total = 0, hasAny = false;
  for (const [field, , max] of set) {
    const v = marks[field];
    const maxNum = Number(max);
    total += maxNum;
    if (v != null && v !== '' && !isNaN(Number(v))) { obtained += Number(v); hasAny = true; }
  }
  const pct = hasAny ? Math.round((obtained / total) * 100) : null;
  return { obtained: hasAny ? obtained : '-', total, pct };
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

export default function EvenStdResultLayout() {
  const [pageActive, setPageActive] = useState(null);
  const [examType, setExamType] = useState('yak');

  useEffect(() => {
    const minDelay = new Promise(resolve => setTimeout(resolve, 1200));
    Promise.all([
      fetch('/portal/api/admin/page-settings').then(r => r.json()).catch(() => null),
      minDelay,
    ]).then(([data]) => {
      if (data && data.success) {
        const p = data.data.find(pg => pg.page_name === 'EvenStdResult');
        setPageActive(p ? p.is_active === 1 : true);
        if (p?.result_exam_type) setExamType(p.result_exam_type);
      } else setPageActive(true);
    });
  }, []);

  if (pageActive === null) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4f8' }}>
      <img src="/portal/1203.gif" alt="Loading..." style={{  width: "50%", height: "50%", objectFit: 'contain' }} />
    </div>
  );
  if (!pageActive) return <PageUnavailableScreen />;
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <EvenStdResult examType={examType} />
    </Suspense>
  );
}

function EvenStdResult({ examType }) {
  const [rollSuffix, setRollSuffix] = useState('');
  const [selectedClass, setSelectedClass] = useState('Oula');
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const reportRef = useRef(null);
  const [exporting, setExporting] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [skippedSubjs, setSkippedSubjs] = useState({});
  const [subjMaxMarks, setSubjMaxMarks] = useState({});

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!rollSuffix.trim()) { setError('Please enter a roll number.'); return; }
    const rollNumber = `JAM-E-${rollSuffix.trim()}`;
    setError('');
    setStudent(null);
    setLoading(true);
    try {
      const [stdRes, settRes] = await Promise.all([
        fetch(`/portal/api/even_std_result?roll_number=${rollNumber}&std_class=${selectedClass}`),
        fetch(`/portal/api/even_class_settings?std_class=${selectedClass}&exam_type=${examType}`),
      ]);
      const json = await stdRes.json();
      const settJson = await settRes.json();
      setSkippedSubjs(settJson.success && settJson.data ? settJson.data.skipped_subjs ?? {} : {});
      setSubjMaxMarks(settJson.success && settJson.data ? settJson.data.subject_max_marks ?? {} : {});
      if (json.success) {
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

  const loadUrduFonts = async () => {
    if (typeof document === 'undefined') return;
    if (document.getElementById('result-fonts-b64')) { await document.fonts.ready; return; }
    if (!fontLoadPromise) {
      fontLoadPromise = (async () => {
        const fontFiles = [
          { family: 'Jameel', url: '/portal/fonts/Jameel%20Noori%20Nastaleeq%20Regular.ttf' },
          { family: 'Faiz', url: '/portal/fonts/Faiz%20Lahori%20Nastaleeq%20Regular.ttf' },
        ];
        const encoded = await Promise.all(fontFiles.map(async ({ family, url }) => {
          const res = await fetch(url);
          const bytes = new Uint8Array(await res.arrayBuffer());
          let binary = '';
          const CHUNK = 8192;
          for (let i = 0; i < bytes.length; i += CHUNK) {
            binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
          }
          return { family, b64: btoa(binary) };
        }));
        const style = document.createElement('style');
        style.id = 'result-fonts-b64';
        style.textContent = encoded.map(({ family, b64 }) => `
          @font-face { font-family: '${family}';
            src: url('data:font/truetype;base64,${b64}') format('truetype');
            font-weight: 100 900; font-style: normal; }`).join('');
        document.head.appendChild(style);
        await document.fonts.ready;
        await document.fonts.load('800 1em Jameel');
        await document.fonts.load('800 1em Faiz');
      })();
    }
    await fontLoadPromise;
  };

  const handleDownloadJPG = async () => {
    if (!reportRef.current) return;
    setExporting(true);
    await loadUrduFonts();
    try {
      const el = reportRef.current;
      const CAPTURE_W = 559;
      const prev = { width: el.style.width, overflow: el.style.overflow };
      el.style.width = `${CAPTURE_W}px`;
      el.style.overflow = 'visible';
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const h2c = html2canvasModule ?? (await import('html2canvas')).default;
      const canvas = await h2c(el, {
        scale: 2, useCORS: true, allowTaint: false,
        logging: false, backgroundColor: '#ffffff',
        windowWidth: 1024, width: CAPTURE_W,
      });
      el.style.width = prev.width;
      el.style.overflow = prev.overflow;
      await new Promise(resolve => canvas.toBlob(blob => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `result-${student.roll_number}.jpg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        resolve();
      }, 'image/jpeg', 0.92));
    } finally {
      setExporting(false);
    }
  };

  useEffect(() => { loadUrduFonts(); }, []);

  useEffect(() => {
    if (student) setPhotoError(false);
  }, [student]);

  const classEntry = CLASSES.find(c => c.value === selectedClass);
  const examSets = student ? buildExamSets(student.std_class) : null;

  return (
    <div className={styles.page}>

      {/* ── Search Card ─────────────────────────────────────── */}
      <div className={styles.searchCard}>
        <div className={styles.searchHeader}>
          <img src="/portal/jamia_ali_logo.png" alt="Jamia Ali Logo" className={styles.searchLogo} />
          <div className={styles.searchTitleBlock}>
            <h1 className={styles.searchTitle}>Jamia Ali Madarsa</h1>
            <p className={styles.searchSubtitle}>Islamic Educational Institution — Evening Students</p>
          </div>
        </div>

        <form className={styles.searchForm} onSubmit={handleGenerate}>
          <div className={styles.formRow}>

            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Class (Darja)</label>
              <select
                className={styles.formSelect}
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
              >
                {CLASSES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>

            <div className={styles.formGroup}>
              <label className={styles.formLabel}>Roll Number</label>
              <div className={styles.rollInputWrapper}>
                <span className={styles.rollPrefix}>JAM-E-</span>
                <input
                  className={styles.rollSuffixInput}
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 1001"
                  maxLength={6}
                  value={rollSuffix}
                  onChange={(e) => setRollSuffix(e.target.value.replace(/\D/g, ''))}
                />
              </div>
            </div>

            <button className={styles.generateBtn} type="submit" disabled={loading}>
              {loading ? <span className={styles.btnSpinner} /> : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              )}
              {loading ? 'Searching...' : 'Generate Result'}
            </button>
          </div>
          {error && <p className={styles.errorMsg}>{error}</p>}
        </form>
      </div>

      {/* ── Result Report ────────────────────────────────────── */}
      {student && examSets && (
        <div className={styles.resultWrapper}>
          <div className={styles.resultActions}>
            <button className={styles.downloadBtn} onClick={handleDownloadJPG} disabled={exporting}>
              {exporting ? <span className={styles.btnSpinner} /> : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
              )}
              {exporting ? 'Saving...' : 'Download JPG'}
            </button>
          </div>

          <div ref={reportRef} className={styles.report}>
            {/* Header */}
            <div className={styles.reportHeader}>
              <div className={styles.reportLogoRow}>
                <div className={styles.reportTitleBlock}>
                  <span className={styles.reportInstName}>Jamia Ali Madarsa</span>
                  <span className={styles.reportInstSub}>Islamic Educational Institution</span>
                </div>
                <img src="/portal/jamia_ali_white_logo.png" alt="Logo" className={styles.reportLogo} />
              </div>
              <div className={styles.reportTitleRow}>
                <span className={styles.reportTitle} lang="ur" dir="rtl">{EXAM_LABELS[examType]?.title || EXAM_LABELS.yak.title}</span>
                <span className={styles.reportDept}>Evening Shift Student Result</span>
              </div>
            </div>

            {/* Student Info */}
            <div className={styles.studentInfo}>
              <div className={styles.studentPhoto}>
                {student.std_picture && !photoError ? (
                  <img
                    src={`/portal${student.std_picture}`}
                    alt="Student"
                    className={styles.photoImg}
                    onError={() => setPhotoError(true)}
                  />
                ) : (
                  <div className={styles.photoPlaceholder}>
                    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </div>
                )}
              </div>
              <div className={styles.studentDetails} lang="ur" dir="rtl">
                <div className={styles.infoGrid}>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>طالب علم کا نام</span>
                    <span className={styles.infoValue}>{student.std_name_urdu || student.std_name}</span>
                  </div>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>والد کا نام</span>
                    <span className={styles.infoValue}>{student.std_fname_urdu || student.std_fname}</span>
                  </div>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>درجہ</span>
                    <span className={styles.infoValue}>{classEntry?.urdu || student.std_class}</span>
                  </div>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>رول نمبر</span>
                    <span className={styles.infoValue}>{student.roll_number}</span>
                  </div>
                  <div className={styles.infoItem}>
                    <span className={styles.infoLabel}>رہائشی</span>
                    <span className={styles.infoValue}>{RESIDENT_URDU[student.std_resident] || student.std_resident || 'N/A'}</span>
                  </div>
                  {student.std_fphone && (
                    <div className={styles.infoItem}>
                      <span className={styles.infoLabel}>فون نمبر</span>
                      <span className={styles.infoValue}>{student.std_fphone}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Exam Table — selected exam period only */}
            {(() => {
              const set = (examSets[examType] || examSets.yak)
                .filter(([field]) => !skippedSubjs[field])
                .map(([field, name, defaultMax]) => {
                  const custom = subjMaxMarks[field];
                  const max = (custom != null && custom !== '' && !isNaN(Number(custom))) ? Number(custom) : defaultMax;
                  return [field, name, max];
                });
              const { obtained, total, pct } = calcSetStats(set, student);
              const overallGrade = getGrade(pct);
              return (
                <div className={styles.examCard}>
                  <div className={styles.examCardHeader} lang="ur" dir="rtl">{EXAM_LABELS[examType]?.short || EXAM_LABELS.yak.short}</div>
                  <div className={styles.examTableHead} lang="ur" dir="rtl">
                    <span>مضمون</span>
                    <span>کل نمبر</span>
                    <span>حاصل شدہ نمبر</span>
                    <span>فیصد</span>
                    <span>نتیجہ</span>
                  </div>
                  {set.map(([field, urduName, max]) => {
                    const mark = student[field];
                    const val = (mark != null && mark !== '') ? Number(mark) : null;
                    const pctV = val !== null ? Math.round((val / max) * 100) : null;
                    const rowGr = getGrade(pctV);
                    return (
                      <div key={field} className={styles.examTableRow} lang="ur" dir="rtl">
                        <span className={styles.subjCell}>{urduName}</span>
                        <span className={styles.maxCell}>{max}</span>
                        <span className={styles.markCell}>{val !== null ? val : '-'}</span>
                        <span className={styles.pctCell}>{pctV !== null ? `${pctV}%` : '-'}</span>
                        <span className={styles.rowGradeCell}>
                          {rowGr ? (
                            <span className={styles.rowGradeBadge} style={{ background: rowGr.bg, color: rowGr.color }}>
                              {rowGr.label}
                            </span>
                          ) : '-'}
                        </span>
                      </div>
                    );
                  })}
                  <div className={styles.examTotalRow} lang="ur" dir="rtl">
                    <span className={styles.totalLabel}>مجموعی</span>
                    <span className={styles.totalMax}>{total}</span>
                    <span className={styles.totalObtained}>{obtained}</span>
                    <span className={styles.totalPct}>{pct !== null ? `${pct}%` : '-'}</span>
                    <span className={styles.totalGradeCell}>
                      {overallGrade ? (
                        <span className={styles.rowGradeBadge} style={{ background: overallGrade.bg, color: overallGrade.color }}>
                          {overallGrade.label}
                        </span>
                      ) : '-'}
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Footer */}
            <div className={styles.reportFooter}>
              <span lang="ur" dir="rtl" className={styles.reportFooterText}>جامعہ علی مدرسہ</span>
              <span className={styles.reportFooterDivider}>|</span>
              <span className={styles.reportFooterText}>Evening Students Result</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
