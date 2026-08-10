'use client';

import { useRef, useState, useEffect, Suspense } from 'react';
import styles from './MornStdResult.module.css';

// Kick off the dynamic import immediately so it's ready before the user clicks
let html2canvasModule = null;
let fontLoadPromise = null;
if (typeof window !== 'undefined') {
  import('html2canvas').then(m => { html2canvasModule = m.default; });
}

const CLASSES = [
  { value: 'AlRawza', label: 'Al-Rawza Al-Arabiya', urdu: 'الروضة العربية' },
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
  AlRawza: [['subj1', 'الحوارات السهلة'], ['subj2', 'دروس اللغة العربية'], ['subj3', 'متن الاربعين , تحسين الخط'], ['subj4', 'العربية للناشئين'], ['subj5', 'روضة الادب'], ['subj6', 'قرآنی عربی'], ['subj7', 'القاموس المصور']],
  Oula: [['subj1', 'جمال القرآن'], ['subj2', 'ارشاد الصرف'], ['subj3', 'تمرین النحو'], ['subj4', 'اقناع الضمیر'], ['subj5', 'تمرین الصرف'], ['subj6', 'الطریقۃ العصریہ'], ['subj7', 'الفقہ المیسر']],
  Sania: [['subj1', 'تفسیر القرآن'], ['subj2', 'علم الصیغہ'], ['subj3', 'فوائد مکیہ / تجوید / املا / خوشخطی'], ['subj4', 'قدوری اول'], ['subj5', 'ہدایۃ النحو'], ['subj6', 'القراءة الراشدہ / معلم الانشاء'], ['subj7', 'تیسیر المنطق']],
  Salisa: [['subj1', 'تفسیر القرآن'], ['subj2', 'قدوری ثانی'], ['subj3', 'اصول الشاشی'], ['subj4', 'کافیہ'], ['subj5', 'نفحۃ العرب'], ['subj6', 'شرح مائۃ عبد الرسول'], ['subj7', 'شرح التہذیب']],
  Rabia: [['subj1', 'تفسیر القرآن'], ['subj2', 'کنز جلد اول'], ['subj3', 'مقامات'], ['subj4', 'کنز جلد ثانی'], ['subj5', 'نور الانوار'], ['subj6', 'شرح جامی'], ['subj7', 'قطبی']],
  Khamisa: [['subj1', 'تفسیر القرآن'], ['subj2', 'ہدایہ جلد اول'], ['subj3', 'مختصر المعانی اول'], ['subj4', 'دیوان متنبی'], ['subj5', 'مختصر المعانی ثانی'], ['subj6', 'انتباھات مفیدہ'], ['subj7', 'حسامی']],
  Sadisa: [['subj1', 'جلالین جلد اول'], ['subj2', 'توضیح'], ['subj3', 'ہدایہ جلد ثانی'], ['subj4', 'کتاب الآثار'], ['subj5', 'جلالین جلد ثانی'], ['subj6', 'شرح العقائد و فہم فلکیات'], ['subj7', 'دیوان حماسہ']],
  Sabia: [['subj1', 'تفسیر بیضاوی'], ['subj2', 'ہدایہ جلد سوم'], ['subj3', 'مشکوۃ جلد دوم'], ['subj4', 'التبیان / آئینہ قادیانیت'], ['subj5', 'نخبۃ الفکر / تیسیر مصطلح الحدیث'], ['subj6', 'ہدایہ جلد چہارم'], ['subj7', 'مشکوۃ جلد اول']],
  Dorah: [['subj1', 'ترمذی ثانی'], ['subj2', 'بخاری اول'], ['subj3', 'سنن نسائی و ابن ماجہ'], ['subj4', 'بخاری ثانی'], ['subj5', 'سنن ابو داؤد'], ['subj6', 'مسلم'], ['subj7', 'ترمذی اول'], ['subj8', 'طحاوی شریف']],
};

// Extra subject added to some classes' سہ ماہی (sah) exam only, right after that class's
// normal sah subjects — this pushes that class's ششماہی (shash) numbering one column later.
const EXTRA_SAH_SUBJECTS = {
  Sania: 'مضمون نویسی / اردو املا', Salisa: 'مضمون نویسی / اردو املا', Rabia: 'مضمون نویسی / اردو املا',
  Khamisa: 'مضمون نویسی / اردو املا', Sadisa: 'مضمون نویسی / اردو املا', Sabia: 'مضمون نویسی / اردو املا', Dorah: 'مضمون نویسی / اردو املا',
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
  const extraSah = EXTRA_SAH_SUBJECTS[std_class];
  const extraSahField = `subj${sahStart + base.length}`;
  const shashStart = extraSah ? sahStart + base.length + 1 : (isDorah ? 17 : 15);
  const sah = base.map(([, n], i) => [`subj${sahStart + i}`, n, 100]).concat(extraSah ? [[extraSahField, extraSah, 100]] : []);
  return {
    yak: base.map(([f, n]) => [f, n, 50]),
    sah,
    shash: base.map(([, n], i) => [`subj${shashStart + i}`, n, 100]),
  };
};

const calcSetStats = (set, marks) => {
  let obtained = 0, total = 0, hasAny = false;
  for (const [field, , max] of set) {
    const v = marks[field];
    total += max;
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

export default function MornStdResultLayout() {
  const [pageActive, setPageActive] = useState(null);
  const [examType, setExamType] = useState('yak');

  useEffect(() => {
    fetch('/portal/api/admin/page-settings')
      .then(r => r.json())
      .then(data => {
        if (data.success) {
          const p = data.data.find(pg => pg.page_name === 'MornStdResult');
          setPageActive(p ? p.is_active === 1 : true);
          if (p?.result_exam_type) setExamType(p.result_exam_type);
        } else setPageActive(true);
      })
      .catch(() => setPageActive(true));
  }, []);

  if (pageActive === null) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f0f4f8' }}>
      <img src="/portal/1203.gif" alt="Loading..." style={{ width: "50%", height: "50%", objectFit: 'contain' }} />
    </div>
  );
  if (!pageActive) return <PageUnavailableScreen />;
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <MornStdResult examType={examType} />
    </Suspense>
  );
}

function MornStdResult({ examType }) {
  const [rollSuffix, setRollSuffix] = useState('');
  const [selectedClass, setSelectedClass] = useState('Oula');
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const reportRef = useRef(null);
  const [exporting, setExporting] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const [skippedSubjs, setSkippedSubjs] = useState({});

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!rollSuffix.trim()) { setError('Please enter a roll number.'); return; }
    const rollNumber = `JAM-M-${rollSuffix.trim()}`;
    setError('');
    setStudent(null);
    setLoading(true);
    try {
      const [stdRes, settRes] = await Promise.all([
        fetch(`/portal/api/morn_std_result?roll_number=${rollNumber}&std_class=${selectedClass}`),
        fetch(`/portal/api/morn_class_settings?std_class=${selectedClass}&exam_type=${examType}`),
      ]);
      const json = await stdRes.json();
      const settJson = await settRes.json();
      setSkippedSubjs(settJson.success && settJson.data ? settJson.data.skipped_subjs ?? {} : {});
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
        // Use a desktop windowWidth so mobile CSS breakpoints (≤768px, ≤480px) don't apply
        windowWidth: 1024, width: CAPTURE_W,
      });
      el.style.width = prev.width;
      el.style.overflow = prev.overflow;
      // Use Blob URL — works on Android & iOS; plain a.click() with data URL fails on mobile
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
            <p className={styles.searchSubtitle}>Islamic Educational Institution — Morning Students</p>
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
                <span className={styles.rollPrefix}>JAM-M-</span>
                <input
                  className={styles.rollSuffixInput}
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 1002"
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
                <span className={styles.reportDept}>Morning Shift Student Result</span>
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
              const set = (examSets[examType] || examSets.yak).filter(([field]) => !skippedSubjs[field]);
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
              <span className={styles.reportFooterText}>Morning Students Result</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
