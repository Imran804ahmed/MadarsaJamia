'use client';

import { useEffect, useState, useRef, Suspense } from 'react';

let _html2canvas = null;
let _jsPDF = null;
import { useRouter, useSearchParams } from 'next/navigation';
import SessionGuard from '../../components/SessionGuard';
import { ShowMornPageTo } from '../../utils/constants';
import styles from './CombinedResult.module.css';

const CLASS_SUBJECTS = {
  Oula: ['ارشاد الصرف', 'جمال القرآن', 'تمرین النحو', 'اقناع الضمیر', 'تمرین الصرف', 'الفقہ المیسر', 'الطریقۃ العصریہ'],
  Sania: ['تفسیر القرآن', 'قدوری اول', 'فوائد مکیہ / تجوید / املا / خوشخطی', 'علم الصیغہ', 'ہدایۃ النحو', 'تیسیر المنطق', 'القراءة الراشدہ / معلم الانشاء'],
  Salisa: ['کافیہ', 'قدوری ثانی', 'اصول الشاشی', 'تفسیر القرآن', 'نفحۃ العرب', 'شرح التہذیب', 'شرح مائۃ عبد الرسول'],
  Rabia: ['تفسیر القرآن', 'کنز جلد ثانی', 'مقامات', 'قطبی', 'نور الانوار', 'شرح جامی', 'کنز جلد اول'],
  Khamisa: ['تفسیر القرآن', 'ہدایہ جلد اول', 'مختصر المعانی اول', 'دیوان متنبی', 'مختصر المعانی ثانی', 'انتباھات مفیدہ', 'حسامی'],
  Sadisa: ['کتاب الآثار', 'توضیح', 'ہدایہ جلد ثانی', 'جلالین جلد اول', 'جلالین جلد ثانی', 'شرح العقائد و فہم فلکیات', 'دیوان حماسہ'],
  Sabia: ['تفسیر بیضاوی', 'ہدایہ جلد سوم', 'مشکوۃ جلد دوم', 'التبیان / آئینہ قادیانیت', 'نخبۃ الفکر / تیسیر مصطلح الحدیث', 'مشکوۃ جلد اول', 'ہدایہ جلد چہارم'],
  Dorah: ['بخاری اول', 'بخاری ثانی', 'ترمذی اول', 'ترمذی ثانی', 'مسلم', 'سنن نسائی و ابن ماجہ', 'سنن ابو داؤد', 'طحاوی شریف'],
};

const EXAM_TYPES = [
  { value: 'yak', label: 'یک ماہی', maxMarks: 50 },
  { value: 'sah', label: 'سہ ماہی', maxMarks: 100 },
  { value: 'shash', label: 'ششماہی', maxMarks: 100 },
];

const CLASSES = [
  { value: 'Oula', label: 'Oula (اولی)', urdu: 'درجہ اولی' },
  { value: 'Sania', label: 'Sania (ثانیہ)', urdu: 'درجہ ثانیہ' },
  { value: 'Salisa', label: 'Salisa (ثالثہ)', urdu: 'درجہ ثالثہ' },
  { value: 'Rabia', label: 'Rabia (رابعہ)', urdu: 'درجہ رابعہ' },
  { value: 'Khamisa', label: 'Khamisa (خامسہ)', urdu: 'درجہ خامسہ' },
  { value: 'Sadisa', label: 'Sadisa (سادسہ)', urdu: 'درجہ سادسہ' },
  { value: 'Sabia', label: 'Sabia (سابعہ)', urdu: 'درجہ سابعہ' },
  { value: 'Dorah', label: 'Dorah (دورہ)', urdu: 'دورہ حدیث' },
];

// Column labels for both languages
const COL_LABELS = {
  en: { serial: '#', roll: 'Roll No.', name: 'Name', father: "Father's Name", total: 'Total', percent: '%', grade: 'Grade', position: 'Position', save: 'Save', delete: 'Delete', view: 'View', edit: 'Edit', card: 'Card' },
  ur: { serial: '#', roll: 'رول نمبر', name: 'نام', father: 'والد کا نام', total: 'مجموعی', percent: 'فیصد', grade: 'نتیجہ', position: 'مقام', save: 'محفوظ', delete: 'حذف', view: 'دیکھیں', edit: 'ترمیم', card: 'کارڈ' },
};

const FIXED_COLS = [
  { key: 'serial' }, { key: 'roll' }, { key: 'name' }, { key: 'father' },
  { key: 'total' }, { key: 'percent' }, { key: 'grade' }, { key: 'position' }, { key: 'save' }, { key: 'delete' }, { key: 'view' }, { key: 'edit' }, { key: 'card' },
];

const DEFAULT_COLS = { serial: true, roll: true, name: true, father: true, total: true, percent: true, grade: true, position: true, save: true, delete: true, view: true, edit: true, card: true };

const YAK_SUBJECTS = {
  Rabia: ['تفسیر القرآن', 'کنز جلد ثانی', 'مقامات', 'دورس البلاغۃ', 'نور الانوار', 'شرح جامی', 'کنز جلد اول'],
  Salisa: ['کافیہ', 'قدوری ثانی', 'اصول الشاشی', 'تفسیر القرآن', 'نفحۃ العرب', 'شرح التہذیب', 'ریاض الصالحین'],
};

function getExamSubjects(std_class, examType) {
  const baseNames = (examType === 'yak' && YAK_SUBJECTS[std_class]) ? YAK_SUBJECTS[std_class] : (CLASS_SUBJECTS[std_class] || []);
  const isDorah = std_class === 'Dorah';
  const starts = { yak: 1, sah: isDorah ? 9 : 8, shash: isDorah ? 17 : 15 };
  const maxMarks = examType === 'yak' ? 50 : 100;
  const start = starts[examType] ?? 1;
  const subjects = baseNames.map((urduName, i) => ({ field: `subj${start + i}`, urduName }));
  return { subjects, maxMarks };
}

const getGrade = (pct) => {
  if (pct === null) return null;
  if (pct >= 80) return { urdu: 'ممتاز', color: '#15803d', bg: '#dcfce7' };
  if (pct >= 60) return { urdu: 'جید جدا', color: '#1d4ed8', bg: '#dbeafe' };
  if (pct >= 50) return { urdu: 'جید', color: '#0369a1', bg: '#e0f2fe' };
  if (pct >= 40) return { urdu: 'مقبول', color: '#b45309', bg: '#fef3c7' };
  return { urdu: 'راسب', color: '#b91c1c', bg: '#fee2e2' };
};

const calcTotal = (student, subjects, edits) => {
  const rowEdits = edits[student.roll_number] ?? {};
  let sum = 0, hasAny = false;
  for (const { field } of subjects) {
    const v = field in rowEdits ? rowEdits[field] : student[field];
    const n = Number(v);
    if (v != null && v !== '' && !isNaN(n)) { sum += n; hasAny = true; }
  }
  return hasAny ? sum : null;
};

export default function CombinedResultLayout() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <CombinedResult />
    </Suspense>
  );
}

function CombinedResult() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const colPickerRef = useRef(null);
  const subjSettingsRef = useRef(null);

  const [selectedClass, setSelectedClass] = useState(searchParams.get('class') || 'Oula');
  const [selectedExam, setSelectedExam] = useState('yak');
  const [lang, setLang] = useState('en'); // 'en' | 'ur'
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [edits, setEdits] = useState({});
  const [savingRows, setSavingRows] = useState(new Set());
  const [deletingRows, setDeletingRows] = useState(new Set());
  const [rowStatus, setRowStatus] = useState({});
  const [visibleCols, setVisibleCols] = useState(DEFAULT_COLS);
  const [visibleSubjs, setVisibleSubjs] = useState({});
  const [subjectMaxMarks, setSubjectMaxMarks] = useState({});
  const [subjectNames, setSubjectNames] = useState({});
  const [skippedSubjs, setSkippedSubjs] = useState({});
  const [colPickerOpen, setColPickerOpen] = useState(false);
  const [subjSettingsOpen, setSubjSettingsOpen] = useState(false);
  const [nameSaveStatus, setNameSaveStatus] = useState(null);
  const [exporting, setExporting] = useState(null); // null | 'pdf' | 'jpg'

  const exportRef = useRef(null);
  const exportMode = exporting !== null;
  const isUrdu = lang === 'ur';

  // Exact same font-loading approach as ViewProfile: fetch TTFs, convert to base64,
  // inject as data: @font-face into the document head. html2canvas clones the head
  // so the data: URL is available in the clone without any network fetch.
  const loadUrduFonts = async () => {
    if (typeof document === 'undefined') return;
    if (document.getElementById('report-fonts-b64')) {
      await document.fonts.ready;
      return;
    }
    const fontFiles = [
      { family: 'Jameel', url: '/portal/fonts/Jameel%20Noori%20Nastaleeq%20Regular.ttf' },
      { family: 'Faiz', url: '/portal/fonts/Faiz%20Lahori%20Nastaleeq%20Regular.ttf' },
    ];
    const encoded = await Promise.all(
      fontFiles.map(async ({ family, url }) => {
        const res = await fetch(url);
        const bytes = new Uint8Array(await res.arrayBuffer());
        let binary = '';
        for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
        return { family, b64: btoa(binary) };
      })
    );
    const style = document.createElement('style');
    style.id = 'report-fonts-b64';
    style.textContent = encoded.map(({ family, b64 }) => `
      @font-face {
        font-family: '${family}';
        src: url('data:font/truetype;base64,${b64}') format('truetype');
        font-weight: 100 900;
        font-style: normal;
      }`).join('');
    document.head.appendChild(style);
    await document.fonts.ready;
    await document.fonts.load('800 1em Jameel');
    await document.fonts.load('800 1em Faiz');
  };

  const captureCanvas = async () => {
    if (!_html2canvas) _html2canvas = (await import('html2canvas')).default;
    const el = exportRef.current;
    const CAPTURE_W = 1200;
    const prev = { width: el.style.width, overflow: el.style.overflow };
    el.style.width = `${CAPTURE_W}px`;
    el.style.overflow = 'visible';
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    try {
      return await _html2canvas(el, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        logging: false,
        backgroundColor: '#ffffff',
        windowWidth: CAPTURE_W,
        width: CAPTURE_W,
      });
    } finally {
      el.style.width = prev.width;
      el.style.overflow = prev.overflow;
    }
  };

  const handleSavePDF = async () => {
    if (!exportRef.current) return;
    setExporting('pdf');
    await loadUrduFonts();
    try {
      const canvas = await captureCanvas();
      if (!_jsPDF) _jsPDF = (await import('jspdf')).jsPDF;
      const pdf = new _jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      const pgW = pdf.internal.pageSize.getWidth();
      const pgH = pdf.internal.pageSize.getHeight();
      const mg = 8;
      const printW = pgW - mg * 2;
      const mmPerPx = printW / canvas.width;
      const printH = canvas.height * mmPerPx;
      const cntH = pgH - mg * 2;

      if (printH <= cntH) {
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', mg, mg, printW, printH);
      } else {
        const pxPerPage = Math.floor(cntH / mmPerPx);
        let y = 0;
        while (y < canvas.height) {
          if (y > 0) pdf.addPage('a4', 'landscape');
          const slicePx = Math.min(pxPerPage, canvas.height - y);
          const tmp = document.createElement('canvas');
          tmp.width = canvas.width;
          tmp.height = slicePx;
          tmp.getContext('2d').drawImage(canvas, 0, y, canvas.width, slicePx, 0, 0, canvas.width, slicePx);
          pdf.addImage(tmp.toDataURL('image/jpeg', 0.92), 'JPEG', mg, mg, printW, slicePx * mmPerPx);
          y += slicePx;
        }
      }
      pdf.save(`result-${selectedClass}-${selectedExam}.pdf`);
    } finally {
      setExporting(null);
    }
  };

  const handleSaveJPG = async () => {
    if (!exportRef.current) return;
    setExporting('jpg');
    await loadUrduFonts();
    try {
      const canvas = await captureCanvas();
      const a = document.createElement('a');
      a.download = `result-${selectedClass}-${selectedExam}.jpg`;
      a.href = canvas.toDataURL('image/jpeg', 0.95);
      a.click();
    } finally {
      setExporting(null);
    }
  };

  useEffect(() => {
    const handler = (e) => {
      if (colPickerRef.current && !colPickerRef.current.contains(e.target)) setColPickerOpen(false);
      if (subjSettingsRef.current && !subjSettingsRef.current.contains(e.target)) setSubjSettingsOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    setEdits({}); setRowStatus({}); setVisibleSubjs({}); setSubjectMaxMarks({}); setSkippedSubjs({}); setNameSaveStatus(null);
    try { const s = localStorage.getItem(`jamia_subjectNames_${selectedClass}_${selectedExam}`); setSubjectNames(s ? JSON.parse(s) : {}); } catch { setSubjectNames({}); }
  }, [selectedClass]);

  useEffect(() => {
    setVisibleSubjs({}); setSubjectMaxMarks({}); setSkippedSubjs({}); setNameSaveStatus(null);
    try { const s = localStorage.getItem(`jamia_subjectNames_${selectedClass}_${selectedExam}`); setSubjectNames(s ? JSON.parse(s) : {}); } catch { setSubjectNames({}); }
  }, [selectedExam]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/portal/api/morn_combined_result?std_class=${selectedClass}`);
        const json = await res.json();
        setStudents(json.success ? (json.data ?? []) : []);
      } catch (err) {
        console.error(err);
        setStudents([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedClass]);

  const { subjects, maxMarks } = getExamSubjects(selectedClass, selectedExam);
  const getSubjMax = (field) => {
    const v = subjectMaxMarks[field];
    return (v != null && v !== '' && !isNaN(Number(v))) ? Number(v) : maxMarks;
  };
  const toggleSkipSubj = (field) => setSkippedSubjs(prev => ({ ...prev, [field]: !prev[field] }));
  const getSubjName = (field, urduName) => subjectNames[field] || urduName;
  const saveSubjectNames = () => {
    try {
      localStorage.setItem(`jamia_subjectNames_${selectedClass}_${selectedExam}`, JSON.stringify(subjectNames));
      setNameSaveStatus('saved');
      setTimeout(() => setNameSaveStatus(null), 2000);
    } catch { setNameSaveStatus('error'); }
  };
  const activeSubjects = subjects.filter(({ field }) => !skippedSubjs[field]);
  const totalMax = activeSubjects.reduce((sum, { field }) => sum + getSubjMax(field), 0);

  const isSubjVisible = (field) => visibleSubjs[field] !== false;
  const visibleSubjects = subjects.filter(({ field }) => isSubjVisible(field) && !skippedSubjs[field]);

  const withTotals = students.map((s) => {
    const total = calcTotal(s, activeSubjects, edits);
    const pct = total !== null ? Math.round((total / totalMax) * 100) : null;
    return { ...s, _total: total, _pct: pct };
  });

  const sorted = [...withTotals].sort((a, b) => {
    if (a._total === null && b._total === null) return 0;
    if (a._total === null) return 1;
    if (b._total === null) return -1;
    return b._total - a._total;
  });
  const rankMap = {};
  for (let i = 0; i < sorted.length; i++) {
    const s = sorted[i];
    if (s._total === null) {
      rankMap[s.roll_number] = '-';
    } else if (i > 0 && sorted[i - 1]._total !== null && s._total === sorted[i - 1]._total) {
      rankMap[s.roll_number] = rankMap[sorted[i - 1].roll_number];
    } else {
      rankMap[s.roll_number] = i + 1;
    }
  }

  const rankedStudents = withTotals
    .map((s) => ({ ...s, _rank: rankMap[s.roll_number] ?? '-' }))
    .sort((a, b) => Number(a.roll_number) - Number(b.roll_number));

  const POSITION_LABELS = ['اول', 'دوم', 'سوم'];
  const positionMap = (() => {
    const map = {};
    const mumtaz = [...rankedStudents]
      .filter(s => s._pct !== null && s._pct >= 80)
      .sort((a, b) => b._pct - a._pct);
    let rank = 0;
    for (let i = 0; i < mumtaz.length; i++) {
      if (i === 0 || mumtaz[i]._pct < mumtaz[i - 1]._pct) rank = i + 1;
      map[mumtaz[i].roll_number] = rank <= 3 ? POSITION_LABELS[rank - 1] : '-';
    }
    return map;
  })();

  const passCount = rankedStudents.filter((s) => s._pct !== null && s._pct >= 40).length;
  const failCount = rankedStudents.filter((s) => s._pct !== null && s._pct < 40).length;
  const dirtyCount = Object.keys(edits).length;
  const ratedTotal = passCount + failCount;
  const passRate = ratedTotal > 0 ? Math.round((passCount / ratedTotal) * 100) : 0;
  const failRate = ratedTotal > 0 ? Math.round((failCount / ratedTotal) * 100) : 0;

  const handleMarkChange = (rollNumber, field, value) => {
    setEdits((prev) => ({ ...prev, [rollNumber]: { ...prev[rollNumber], [field]: value } }));
    setRowStatus((prev) => { const next = { ...prev }; delete next[rollNumber]; return next; });
  };

  const handleSaveRow = async (student) => {
    const rollNumber = student.roll_number;
    const rowEdits = edits[rollNumber] ?? {};
    const payload = { roll_number: rollNumber, std_class: selectedClass };
    for (const { field } of subjects) {
      const v = field in rowEdits ? rowEdits[field] : student[field];
      payload[field] = (v === '' || v == null) ? null : Number(v);
    }
    setSavingRows((prev) => new Set([...prev, rollNumber]));
    try {
      const res = await fetch('/portal/api/morn_combined_result', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (json.success) {
        setStudents((prev) => prev.map((s) => {
          if (s.roll_number !== rollNumber) return s;
          const updated = { ...s };
          for (const { field } of subjects) {
            if (field in rowEdits) updated[field] = rowEdits[field] === '' ? null : Number(rowEdits[field]);
          }
          return updated;
        }));
        setEdits((prev) => { const next = { ...prev }; delete next[rollNumber]; return next; });
        setRowStatus((prev) => ({ ...prev, [rollNumber]: 'saved' }));
        setTimeout(() => setRowStatus((prev) => { const next = { ...prev }; delete next[rollNumber]; return next; }), 2500);
      } else {
        setRowStatus((prev) => ({ ...prev, [rollNumber]: `error: ${json.error || 'Save failed'}` }));
      }
    } catch {
      setRowStatus((prev) => ({ ...prev, [rollNumber]: 'error: Network error' }));
    } finally {
      setSavingRows((prev) => { const next = new Set(prev); next.delete(rollNumber); return next; });
    }
  };

  const handleDeleteRow = async (student) => {
    if (!window.confirm(`Delete student "${student.std_name}" (Roll: ${student.roll_number})? This cannot be undone.`)) return;
    const rollNumber = student.roll_number;
    setDeletingRows((prev) => new Set([...prev, rollNumber]));
    try {
      const res = await fetch(`/portal/api/morn_combined_result?roll_number=${rollNumber}&std_class=${selectedClass}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        setStudents((prev) => prev.filter((s) => s.roll_number !== rollNumber));
        setEdits((prev) => { const next = { ...prev }; delete next[rollNumber]; return next; });
        setRowStatus((prev) => { const next = { ...prev }; delete next[rollNumber]; return next; });
      } else {
        setRowStatus((prev) => ({ ...prev, [rollNumber]: `error: ${json.error || 'Delete failed'}` }));
      }
    } catch {
      setRowStatus((prev) => ({ ...prev, [rollNumber]: 'error: Network error' }));
    } finally {
      setDeletingRows((prev) => { const next = new Set(prev); next.delete(rollNumber); return next; });
    }
  };

  const handleViewProfile = (student) => {
    const payload = { ...student, id: student.roll_number, std_class: selectedClass };
    sessionStorage.setItem('viewStudent', JSON.stringify(payload));
    router.push(`/MorningStudents/ViewProfile?id=${student.roll_number}`);
  };

  const handleEditProfile = (student) => {
    router.push(`/MorningStudents/EditProfile?id=${student.roll_number}`);
  };

  const handleGenerateCard = (student) => {
    const payload = { ...student, id: student.roll_number, std_class: selectedClass };
    sessionStorage.setItem('viewStudent', JSON.stringify(payload));
    router.push(`/MorningStudents/GenerateCard?id=${student.roll_number}`);
  };

  const toggleFixedCol = (key) => setVisibleCols((prev) => ({ ...prev, [key]: !prev[key] }));
  const toggleSubjCol = (field) => setVisibleSubjs((prev) => ({ ...prev, [field]: prev[field] === false ? true : false }));
  const allSubjsVisible = subjects.every(({ field }) => isSubjVisible(field));
  const toggleAllSubjs = () => {
    if (allSubjsVisible) {
      const hidden = {};
      subjects.forEach(({ field }) => { hidden[field] = false; });
      setVisibleSubjs(hidden);
    } else {
      setVisibleSubjs({});
    }
  };

  const examLabel = EXAM_TYPES.find(e => e.value === selectedExam)?.label ?? '';
  const classEntry = CLASSES.find(c => c.value === selectedClass);
  const classLabel = isUrdu ? (classEntry?.urdu ?? selectedClass) : (classEntry?.label ?? selectedClass);
  const col = (key) => visibleCols[key];
  const L = COL_LABELS[lang]; // shorthand for labels

  // Helper: display name / father based on language
  const displayName = (s) => (isUrdu && s.std_name_urdu) ? s.std_name_urdu : s.std_name;
  const displayFather = (s) => (isUrdu && s.std_fname_urdu) ? s.std_fname_urdu : s.std_fname;

  return (
    <SessionGuard userRoll={ShowMornPageTo}>
      <div className={styles.pageContainer}>

        <div className={styles.pageHeader}>
          <div className={styles.headerContent}>
            <div className={styles.headerLeft}>
              <h1 className={styles.pageTitle}>Combined Result</h1>
              <p className={styles.pageSubtitle}>{examLabel} — {classLabel}</p>
            </div>
            <div className={styles.headerRight}>

              <select className={styles.classSelector} value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
                {CLASSES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>

              <select className={styles.classSelector} value={selectedExam} onChange={(e) => setSelectedExam(e.target.value)}>
                {EXAM_TYPES.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}
              </select>

              {/* Language toggle */}
              <div className={styles.langToggle}>
                <button
                  className={`${styles.langBtn} ${!isUrdu ? styles.langBtnActive : ''}`}
                  onClick={() => setLang('en')}
                >
                  EN
                </button>
                <button
                  className={`${styles.langBtn} ${isUrdu ? styles.langBtnActive : ''}`}
                  onClick={() => setLang('ur')}
                  lang="ur"
                >
                  اردو
                </button>
              </div>

              {/* Column picker */}
              <div className={styles.colPickerWrapper} ref={colPickerRef}>
                <button
                  className={`${styles.colPickerBtn} ${colPickerOpen ? styles.colPickerBtnActive : ''}`}
                  onClick={() => setColPickerOpen((o) => !o)}
                  title="Show / hide columns"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
                    <rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
                  </svg>
                  Columns
                </button>

                {colPickerOpen && (
                  <div className={styles.colPickerDropdown}>
                    <div className={styles.colPickerTitle}>Toggle Columns</div>
                    <div className={styles.colPickerSection}>General</div>
                    {FIXED_COLS.map(({ key }) => (
                      <label key={key} className={styles.colPickerItem}>
                        <input type="checkbox" className={styles.colPickerCheck} checked={!!visibleCols[key]} onChange={() => toggleFixedCol(key)} />
                        <span>{COL_LABELS.en[key]}</span>
                      </label>
                    ))}
                    <div className={styles.colPickerDivider} />
                    <div className={styles.colPickerSection}>
                      Subjects
                      <button className={styles.colPickerToggleAll} onClick={toggleAllSubjs}>
                        {allSubjsVisible ? 'Hide All' : 'Show All'}
                      </button>
                    </div>
                    {subjects.map(({ field, urduName }) => (
                      <label key={field} className={styles.colPickerItem}>
                        <input type="checkbox" className={styles.colPickerCheck} checked={isSubjVisible(field)} onChange={() => toggleSubjCol(field)} />
                        <span lang="ur" dir="rtl" className={styles.colPickerUrdu}>{getSubjName(field, urduName)}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Subject settings picker */}
              <div className={styles.colPickerWrapper} ref={subjSettingsRef}>
                <button
                  className={`${styles.colPickerBtn} ${subjSettingsOpen ? styles.colPickerBtnActive : ''}`}
                  onClick={() => setSubjSettingsOpen((o) => !o)}
                  title="Subject max marks & skip"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" />
                    <line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" />
                  </svg>
                  Subjects
                </button>

                {subjSettingsOpen && (
                  <div className={styles.colPickerDropdown}>
                    <div className={styles.colPickerTitle}>Subject Settings</div>
                    <div className={styles.colPickerSection}>
                      Marks &amp; Skip
                      <button className={styles.colPickerToggleAll} onClick={() => {
                        const allSkipped = subjects.every(({ field }) => skippedSubjs[field]);
                        if (allSkipped) {
                          setSkippedSubjs({});
                        } else {
                          const all = {};
                          subjects.forEach(({ field }) => { all[field] = true; });
                          setSkippedSubjs(all);
                        }
                      }}>
                        {subjects.every(({ field }) => skippedSubjs[field]) ? 'Include All' : 'Skip All'}
                      </button>
                    </div>
                    {subjects.map(({ field, urduName }) => {
                      const isSkipped = !!skippedSubjs[field];
                      const customName = subjectNames[field];
                      return (
                        <div key={field} style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '6px 10px', borderBottom: '1px solid #f1f5f9', opacity: isSkipped ? 0.55 : 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                            <input
                              type="text"
                              lang="ur"
                              dir="rtl"
                              value={customName ?? urduName}
                              onChange={(e) => setSubjectNames(prev => ({ ...prev, [field]: e.target.value }))}
                              className={styles.colPickerUrdu}
                              style={{ flex: 1, border: `1px solid ${customName ? '#a5b4fc' : '#e2e8f0'}`, borderRadius: '3px', padding: '2px 5px', background: customName ? '#eef2ff' : '#fff', fontSize: 'inherit' }}
                              onClick={(e) => e.stopPropagation()}
                            />
                            {customName && (
                              <button
                                onClick={() => setSubjectNames(prev => { const n = { ...prev }; delete n[field]; return n; })}
                                title="Reset to original"
                                style={{ fontSize: '0.6rem', padding: '1px 4px', border: '1px solid #cbd5e1', borderRadius: '3px', cursor: 'pointer', background: '#f8fafc', color: '#64748b', flexShrink: 0 }}
                              >↺</button>
                            )}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <input
                              type="number"
                              min="1"
                              value={subjectMaxMarks[field] ?? ''}
                              placeholder={String(maxMarks)}
                              disabled={isSkipped}
                              onChange={(e) => setSubjectMaxMarks(prev => ({ ...prev, [field]: e.target.value }))}
                              style={{ width: '48px', fontSize: '0.7rem', textAlign: 'center', border: '1px solid #cbd5e1', borderRadius: '3px', padding: '2px 3px', background: isSkipped ? '#f1f5f9' : '#fff' }}
                              onClick={(e) => e.stopPropagation()}
                            />
                            <button
                              onClick={() => toggleSkipSubj(field)}
                              style={{ fontSize: '0.65rem', padding: '2px 6px', border: '1px solid', borderRadius: '3px', cursor: 'pointer', whiteSpace: 'nowrap', background: isSkipped ? '#fee2e2' : '#f0fdf4', color: isSkipped ? '#b91c1c' : '#15803d', borderColor: isSkipped ? '#fca5a5' : '#86efac' }}
                            >
                              {isSkipped ? 'Skipped' : 'Include'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    <div className={styles.colPickerDivider} />
                    <div style={{ padding: '6px 10px', display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <button
                        onClick={saveSubjectNames}
                        style={{ flex: 1, fontSize: '0.7rem', padding: '4px 8px', border: '1px solid', borderRadius: '4px', cursor: 'pointer', fontWeight: 600, background: nameSaveStatus === 'saved' ? '#f0fdf4' : '#eff6ff', color: nameSaveStatus === 'saved' ? '#15803d' : '#1d4ed8', borderColor: nameSaveStatus === 'saved' ? '#86efac' : '#93c5fd' }}
                      >
                        {nameSaveStatus === 'saved' ? '✓ Saved' : nameSaveStatus === 'error' ? '✗ Error' : '💾 Save Names'}
                      </button>
                      <button
                        className={styles.colPickerToggleAll}
                        onClick={() => {
                          setSubjectMaxMarks({}); setSkippedSubjs({});
                          setSubjectNames({});
                          try { localStorage.removeItem(`jamia_subjectNames_${selectedClass}_${selectedExam}`); } catch {}
                          setNameSaveStatus(null);
                        }}
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                className={styles.savePdfBtn}
                onClick={handleSavePDF}
                disabled={exportMode || loading || students.length === 0}
              >
                {exporting === 'pdf' ? (
                  <span className={styles.btnSpinner} />
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="12" y1="18" x2="12" y2="12" />
                    <line x1="9" y1="15" x2="15" y2="15" />
                  </svg>
                )}
                {exporting === 'pdf' ? 'Saving...' : 'Save as PDF'}
              </button>
              <button
                className={styles.saveJpgBtn}
                onClick={handleSaveJPG}
                disabled={exportMode || loading || students.length === 0}
              >
                {exporting === 'jpg' ? (
                  <span className={styles.btnSpinner} />
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                )}
                {exporting === 'jpg' ? 'Saving...' : 'Save as JPG'}
              </button>
              <button className={styles.backBtn} onClick={() => router.back()}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
                Back
              </button>
            </div>
          </div>
        </div>

        <div ref={exportRef} className={`${styles.exportContent} ${exportMode ? styles.exportActive : ''}`}>

          {/* Export / print header — hidden on screen, shown during export */}
          <div className={styles.printHeader}>
            <div className={styles.printHeaderLogoRow}>
              <img src="/portal/jamia_ali_logo.png" alt="Jamia Ali Logo" className={styles.printHeaderLogo} />

            </div>

            <div lang="ur" dir="rtl" className={styles.printHeaderMetaRow}>
              <span className={styles.printHeaderMeta}>
                {examLabel} نتیجہ &nbsp;&nbsp;&nbsp; | &nbsp;&nbsp;&nbsp; درجہ: {classLabel} &nbsp;&nbsp;&nbsp; | &nbsp;&nbsp;&nbsp; کل نمبرات: {totalMax} &nbsp;&nbsp;&nbsp; | &nbsp;&nbsp;&nbsp; کل طلبہ: {students.length}
              </span>
              &nbsp;&nbsp;&nbsp;|&nbsp;&nbsp;&nbsp;
              <span className={styles.printHeaderRatioPass}>✓ کامیاب: | {passCount} | - (%{passRate})</span>
              &nbsp;&nbsp;
              <span className={styles.printHeaderRatioFail}>✗ ناکام: | {failCount} | - (%{failRate})</span>
            </div>
          </div>

          {!loading && students.length > 0 && (
            <div className={styles.summaryBar}>
              <div className={styles.summaryCard}>
                <div className={styles.summaryLabel}>Total Students</div>
                <div className={styles.summaryValue}>{students.length}</div>
              </div>
              <div className={styles.summaryCard}>
                <div className={styles.summaryLabel}>Pass</div>
                <div className={styles.summaryValue} style={{ color: '#15803d' }}>{passCount}</div>
              </div>
              <div className={styles.summaryCard}>
                <div className={styles.summaryLabel}>Fail</div>
                <div className={styles.summaryValue} style={{ color: '#b91c1c' }}>{failCount}</div>
              </div>
              <div className={styles.summaryCard}>
                <div className={styles.summaryLabel}>Max Marks</div>
                <div className={styles.summaryValue}>{totalMax}</div>
              </div>
              <div className={styles.summaryCard}>
                <div className={styles.summaryLabel}>Default / Subject</div>
                <div className={styles.summaryValue}>{maxMarks}</div>
              </div>
              {dirtyCount > 0 && (
                <div className={styles.summaryCard} style={{ borderColor: '#f59e0b' }}>
                  <div className={styles.summaryLabel} style={{ color: '#b45309' }}>Unsaved</div>
                  <div className={styles.summaryValue} style={{ color: '#b45309' }}>{dirtyCount}</div>
                </div>
              )}
            </div>
          )}

          {loading ? (
            <div className={styles.loadingContainer}>
              <div className={styles.loaderSpinner}></div>
              <p className={styles.loaderText}>Loading results...</p>
            </div>
          ) : students.length === 0 ? (
            <div className={styles.emptyState}>No students found for {selectedClass}.</div>
          ) : (
            <div className={`${styles.tableWrapper} ${isUrdu ? styles.tableWrapperUrdu : ''}`}>
              <table
                className={`${styles.resultTable} ${isUrdu ? styles.resultTableUrdu : ''}`}
                dir={isUrdu ? 'rtl' : 'ltr'}
              >
                <thead>
                  <tr>
                    {col('serial') && <th>{L.serial}</th>}
                    {col('roll') && <th {...(isUrdu ? { lang: 'ur', dir: 'rtl' } : {})}>{L.roll}</th>}
                    {col('name') && <th {...(isUrdu ? { lang: 'ur', dir: 'rtl' } : {})} className={isUrdu ? styles.thUrduText : styles.thLtrText} style={{ fontSize: '0.95rem' }}>{L.name}</th>}
                    {col('father') && <th {...(isUrdu ? { lang: 'ur', dir: 'rtl' } : {})} className={isUrdu ? styles.thUrduText : styles.thLtrText} style={{ fontSize: '0.95rem' }}>{L.father}</th>}
                    {visibleSubjects.map(({ field, urduName }) => {
                      const isSkipped = !!skippedSubjs[field];
                      return (
                        <th key={field} className={styles.subjectCol} lang="ur" dir="rtl" style={{ opacity: isSkipped ? 0.45 : 1 }}>
                          {getSubjName(field, urduName)}
                          <div style={{ fontSize: '0.65rem', opacity: 0.75, fontWeight: 500, marginTop: '2px' }}>
                            {isSkipped ? '—' : `/ ${getSubjMax(field)}`}
                          </div>
                        </th>
                      );
                    })}
                    {col('total') && <th {...(isUrdu ? { lang: 'ur', dir: 'rtl' } : {})}>{L.total}<br /><span style={{ fontSize: '0.65rem', fontWeight: 500 }}></span></th>}
                    {col('percent') && <th {...(isUrdu ? { lang: 'ur', dir: 'rtl' } : {})}>{L.percent}</th>}
                    {col('grade') && <th lang="ur" dir="rtl">{L.grade}</th>}
                    {col('position') && <th lang="ur" dir="rtl">{L.position}</th>}
                    {col('save') && <th className={styles.actionHeader} {...(isUrdu ? { lang: 'ur', dir: 'rtl' } : {})}>{L.save}</th>}
                    {col('delete') && <th className={styles.actionHeader} {...(isUrdu ? { lang: 'ur', dir: 'rtl' } : {})}>{L.delete}</th>}
                    {col('view') && <th className={styles.actionHeader} {...(isUrdu ? { lang: 'ur', dir: 'rtl' } : {})}>{L.view}</th>}
                    {col('edit') && <th className={styles.actionHeader} {...(isUrdu ? { lang: 'ur', dir: 'rtl' } : {})}>{L.edit}</th>}
                    {col('card') && <th className={styles.actionHeader} {...(isUrdu ? { lang: 'ur', dir: 'rtl' } : {})}>{L.card}</th>}
                  </tr>
                </thead>
                <tbody>
                  {rankedStudents.map((student, idx) => {
                    const grade = getGrade(student._pct);
                    const rollNumber = student.roll_number;
                    const isDirty = !!(edits[rollNumber] && Object.keys(edits[rollNumber]).length > 0);
                    const isSaving = savingRows.has(rollNumber);
                    const status = rowStatus[rollNumber];
                    const isSaved = status === 'saved';
                    const isError = status?.startsWith('error:');

                    return (
                      <tr
                        key={rollNumber}
                        className={`${isDirty ? styles.dirtyRow : ''} ${isSaved ? styles.savedRow : ''} ${isError ? styles.errorRow : ''}`}
                      >
                        {col('serial') && <td className={styles.rollCell}>{idx + 1}</td>}
                        {col('roll') && <td className={styles.rollCell}>{rollNumber}</td>}
                        {col('name') && (
                          <td className={`${styles.nameCell} ${isUrdu ? styles.nameCellUrdu : ''}`}>
                            {displayName(student)}
                          </td>
                        )}
                        {col('father') && (
                          <td className={isUrdu ? styles.urduCell : ''}>
                            {displayFather(student)}
                          </td>
                        )}

                        {visibleSubjects.map(({ field }) => {
                          const editedVal = edits[rollNumber]?.[field];
                          const origVal = student[field];
                          const displayVal = editedVal !== undefined ? editedVal : (origVal ?? '');
                          const isChanged = editedVal !== undefined && String(editedVal) !== String(origVal ?? '');
                          const isSkipped = !!skippedSubjs[field];
                          return (
                            <td key={field} className={styles.markCell} style={{ opacity: isSkipped ? 0.35 : 1 }}>
                              <input
                                type="number"
                                className={`${styles.markInput} ${isChanged ? styles.markInputChanged : ''}`}
                                value={displayVal}
                                min="0"
                                max={getSubjMax(field)}
                                onChange={(e) => handleMarkChange(rollNumber, field, e.target.value)}
                              />
                            </td>
                          );
                        })}

                        {col('total') && <td className={styles.totalCell}>{student._total !== null ? student._total : '-'}</td>}
                        {col('percent') && <td className={styles.percentCell}>{student._pct !== null ? `${student._pct}%` : '-'}</td>}
                        {col('grade') && (
                          <td>
                            {grade ? (
                              <span className={styles.gradeBadge} lang="ur" dir="rtl" style={{ background: grade.bg, color: grade.color }}>
                                {grade.urdu}
                              </span>
                            ) : '-'}
                          </td>
                        )}
                        {col('position') && (
                          <td style={{ textAlign: 'center', fontWeight: 600, fontSize: '1.1rem' }} lang="ur" dir="rtl">
                            {(() => {
                              const pos = positionMap[rollNumber];
                              return pos && pos !== '-'
                                ? <span style={{ color: '#b45309' }}>{pos}</span>
                                : '-';
                            })()}
                          </td>
                        )}
                        {col('save') && (
                          <td className={styles.actionCell}>
                            {isSaving ? (
                              <span className={styles.savingSpinner} />
                            ) : isSaved ? (
                              <span className={styles.savedIcon} title="Saved">✓</span>
                            ) : isError ? (
                              <button className={styles.saveBtn} onClick={() => handleSaveRow(student)}
                                title={status.replace('error: ', '')}
                                style={{ background: '#fee2e2', color: '#b91c1c', borderColor: '#fca5a5' }}>
                                Retry
                              </button>
                            ) : isDirty ? (
                              <button className={styles.saveBtn} onClick={() => handleSaveRow(student)}>
                                Save
                              </button>
                            ) : (
                              <span className={styles.noActionIcon}>—</span>
                            )}
                          </td>
                        )}
                        {col('delete') && (
                          <td className={styles.actionCell}>
                            {deletingRows.has(rollNumber) ? (
                              <span className={styles.savingSpinner} />
                            ) : (
                              <button className={styles.deleteBtn} onClick={() => handleDeleteRow(student)} title="Delete student">
                                Delete
                              </button>
                            )}
                          </td>
                        )}
                        {col('view') && (
                          <td className={styles.actionCell}>
                            <button className={styles.viewBtn} onClick={() => handleViewProfile(student)} title="View profile">
                              View
                            </button>
                          </td>
                        )}
                        {col('edit') && (
                          <td className={styles.actionCell}>
                            <button className={styles.editBtn} onClick={() => handleEditProfile(student)} title="Edit profile">
                              Edit
                            </button>
                          </td>
                        )}
                        {col('card') && (
                          <td className={styles.actionCell}>
                            <button className={styles.cardBtn} onClick={() => handleGenerateCard(student)} title="Generate card">
                              Card
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>{/* end exportContent */}
      </div>
    </SessionGuard>
  );
}
