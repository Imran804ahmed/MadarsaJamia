'use client';

import { useEffect, useState, useRef, Suspense } from 'react';
import { sharpCardPhotos } from '../../utils/sharpCardPhotos';

let _html2canvas = null;
let _jsPDF = null;
import { useRouter, useSearchParams } from 'next/navigation';
import SessionGuard from '../../components/SessionGuard';
import { ShowMornPageTo } from '../../utils/constants';
import styles from './CombinedResult.module.css';
import cardStyles from '../GenerateCard/GenerateCard.module.css';
import { getAuthHeaders } from '../../utils/getAuthHeaders.js';

const CLASS_SUBJECTS = {
  AlRawza: ['الحوارات السهلة', 'دروس اللغة العربية', 'متن الاربعين , تحسين الخط', 'العربية للناشئين', 'روضة الادب', 'قرآنی عربی', 'القاموس المصور'],
  Oula: ['جمال القرآن', 'ارشاد الصرف', 'تمرین النحو', 'اقناع الضمیر', 'تمرین الصرف', 'الطریقۃ العصریہ', 'الفقہ المیسر'],
  Sania: ['تفسیر القرآن', 'علم الصیغہ', 'فوائد مکیہ / تجوید / املا / خوشخطی', 'قدوری اول', 'ہدایۃ النحو', 'القراءة الراشدہ / معلم الانشاء', 'تیسیر المنطق'],
  Salisa: ['تفسیر القرآن', 'قدوری ثانی', 'اصول الشاشی', 'کافیہ', 'نفحۃ العرب', 'شرح مائۃ عبد الرسول', 'شرح التہذیب'],
  Rabia: ['تفسیر القرآن', 'کنز جلد اول', 'مقامات', 'کنز جلد ثانی', 'نور الانوار', 'شرح جامی', 'قطبی'],
  Khamisa: ['تفسیر القرآن', 'ہدایہ جلد اول', 'مختصر المعانی اول', 'دیوان متنبی', 'مختصر المعانی ثانی', 'انتباھات مفیدہ', 'حسامی'],
  Sadisa: ['جلالین جلد اول', 'توضیح', 'ہدایہ جلد ثانی', 'کتاب الآثار', 'جلالین جلد ثانی', 'شرح العقائد و فہم فلکیات', 'دیوان حماسہ'],
  Sabia: ['تفسیر بیضاوی', 'ہدایہ جلد سوم', 'مشکوۃ جلد دوم', 'التبیان / آئینہ قادیانیت', 'نخبۃ الفکر / تیسیر مصطلح الحدیث', 'ہدایہ جلد چہارم', 'مشکوۃ جلد اول'],
  Dorah: ['ترمذی ثانی', 'بخاری اول', 'سنن نسائی و ابن ماجہ', 'بخاری ثانی', 'سنن ابو داؤد', 'مسلم', 'ترمذی اول', 'طحاوی شریف'],
};

const EXAM_TYPES = [
  { value: 'yak', label: 'یک ماہی', maxMarks: 50 },
  { value: 'sah', label: 'سہ ماہی', maxMarks: 100 },
  { value: 'shash', label: 'ششماہی', maxMarks: 100 },
];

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
  Rabia: ['تفسیر القرآن', 'کنز جلد اول', 'مقامات', 'کنز جلد ثانی', 'نور الانوار', 'شرح جامی', 'دورس البلاغۃ'],
  Salisa: ['تفسیر القرآن', 'قدوری ثانی', 'اصول الشاشی', 'کافیہ', 'نفحۃ العرب', 'ریاض الصالحین', 'شرح التہذیب'],
};

// Extra subject added to some classes' سہ ماہی (sah) exam only, right after that class's
// normal sah subjects — this pushes that class's ششماہی (shash) numbering one column later.
const EXTRA_SAH_SUBJECTS = {
  Sania: 'مضمون نویسی / اردو املا', Salisa: 'مضمون نویسی / اردو املا', Rabia: 'مضمون نویسی / اردو املا',
  Khamisa: 'مضمون نویسی / اردو املا', Sadisa: 'مضمون نویسی / اردو املا', Sabia: 'مضمون نویسی / اردو املا', Dorah: 'مضمون نویسی / اردو املا',
};

function getExamSubjects(std_class, examType) {
  const baseNames = (examType === 'yak' && YAK_SUBJECTS[std_class]) ? YAK_SUBJECTS[std_class] : (CLASS_SUBJECTS[std_class] || []);
  const isDorah = std_class === 'Dorah';
  const sahStart = isDorah ? 9 : 8;
  const baseCount = (CLASS_SUBJECTS[std_class] || []).length;
  const hasExtraSah = !!EXTRA_SAH_SUBJECTS[std_class];
  const extraSahField = `subj${sahStart + baseCount}`;
  const shashStart = hasExtraSah ? sahStart + baseCount + 1 : (isDorah ? 17 : 15);
  const starts = { yak: 1, sah: sahStart, shash: shashStart };
  const maxMarks = examType === 'yak' ? 50 : 100;
  const start = starts[examType] ?? 1;
  const subjects = baseNames.map((urduName, i) => ({ field: `subj${start + i}`, urduName }));
  if (examType === 'sah' && hasExtraSah) {
    subjects.push({ field: extraSahField, urduName: EXTRA_SAH_SUBJECTS[std_class] });
  }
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

// Resolves to the photo URL if it loads, otherwise to the placeholder
const resolvePhoto = (picture) => new Promise((resolve) => {
  if (!picture) return resolve(getPhotoPlaceholder());
  const src = `/portal${picture}`;
  const img = new Image();
  img.onload = () => resolve(src);
  img.onerror = () => resolve(getPhotoPlaceholder());
  img.src = src;
});

// DB dates arrive as UTC ISO strings — shift to local time before taking the date part
const toLocalDate = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (isNaN(d)) return '';
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().split('T')[0];
};

const CARD_W = 85.6, CARD_H = 53.98; // standard CR-80 card size (mm)
const CARDS_PER_PAGE = 4;            // students per A4 page — one row (front + back) each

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

  const [selectedClass, setSelectedClass] = useState(searchParams.get('class') || 'Oula');
  const [selectedExam, setSelectedExam] = useState('yak');
  const [lang, setLang] = useState('ur'); // 'en' | 'ur'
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
  const [exporting, setExporting] = useState(null); // null | 'pdf' | 'jpg'
  const [cardBatch, setCardBatch] = useState(null);

  const exportRef = useRef(null);
  const cardBatchRef = useRef(null);
  const exportMode = exporting !== null;
  const isUrdu = lang === 'ur';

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
        const CHUNK = 8192;
        for (let i = 0; i < bytes.length; i += CHUNK) {
          binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
        }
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
  };

  // Pre-warm fonts and dynamic imports on mount so the first export is instant
  useEffect(() => {
    loadUrduFonts().catch(() => {});
    import('html2canvas').then(m => { _html2canvas = m.default; }).catch(() => {});
    import('jspdf').then(m => { _jsPDF = m.jsPDF; }).catch(() => {});
  }, []);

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
        scale: 1.5,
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

  const handleDownloadCards = async () => {
    if (students.length === 0) return;
    setExporting('cards');
    try {
      await loadUrduFonts();
      const classUrdu = CLASSES.find(c => c.value === selectedClass)?.urdu ?? '';
      // students already arrive ordered by roll number from the API
      const [photos] = await Promise.all([
        Promise.all(students.map(s => resolvePhoto(s.std_picture))),
        resolvePhoto('/FormTopImg-01.jpg'), // warm the banner so it is painted before capture
      ]);
      setCardBatch(students.map((s, i) => ({
        roll_number: s.roll_number,
        std_name_urdu: s.std_name_urdu || '',
        std_fname_urdu: s.std_fname_urdu || '',
        std_age: s.std_age || '',
        std_class_urdu: s.std_class_urdu || classUrdu,
        std_fphone: s.std_fphone || '',
        std_Address_urdu: s.std_Address_urdu || '',
        std_Issue_date: toLocalDate(s.std_Issue_date),
        std_Exp_date: toLocalDate(s.std_Exp_date),
        photo: photos[i],
      })));
      // Let React mount the off-screen cards before capturing them
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));

      if (!_html2canvas) _html2canvas = (await import('html2canvas')).default;
      if (!_jsPDF) _jsPDF = (await import('jspdf')).jsPDF;
      const pdf = new _jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pgW = pdf.internal.pageSize.getWidth();
      const pgH = pdf.internal.pageSize.getHeight();
      const gapX = 8, gapY = 10;
      const left = (pgW - (CARD_W * 2 + gapX)) / 2;
      const top = (pgH - (CARD_H * CARDS_PER_PAGE + gapY * (CARDS_PER_PAGE - 1))) / 2;

      const pairs = cardBatchRef.current.querySelectorAll('[data-card-pair]');
      for (let i = 0; i < pairs.length; i++) {
        const slot = i % CARDS_PER_PAGE;
        if (i > 0 && slot === 0) pdf.addPage('a4', 'portrait');
        const y = top + slot * (CARD_H + gapY);
        const faces = pairs[i].querySelectorAll('[data-card]');
        for (let f = 0; f < faces.length; f++) {
          const canvas = await _html2canvas(faces[f], { onclone: sharpCardPhotos, scale: 2.5, useCORS: true, backgroundColor: '#ffffff', logging: false });
          pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', left + f * (CARD_W + gapX), y, CARD_W, CARD_H);
        }
      }
      pdf.save(`id-cards-${selectedClass}.pdf`);
    } finally {
      setCardBatch(null);
      setExporting(null);
    }
  };

  useEffect(() => {
    const handler = (e) => {
      if (colPickerRef.current && !colPickerRef.current.contains(e.target)) setColPickerOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    setEdits({}); setRowStatus({}); setVisibleSubjs({}); setSkippedSubjs({}); setSubjectNames({}); setSubjectMaxMarks({});
    const load = async () => {
      try {
        const res = await fetch(`/portal/api/morn_class_settings?std_class=${selectedClass}&exam_type=${selectedExam}`, { headers: getAuthHeaders() });
        const json = await res.json();
        if (json.success && json.data) {
          setSkippedSubjs(json.data.skipped_subjs ?? {});
          setSubjectNames(json.data.subject_names ?? {});
          setSubjectMaxMarks(json.data.subject_max_marks ?? {});
        }
      } catch {}
    };
    load();
  }, [selectedClass]);

  useEffect(() => {
    setVisibleSubjs({}); setSkippedSubjs({}); setSubjectNames({}); setSubjectMaxMarks({});
    const load = async () => {
      try {
        const res = await fetch(`/portal/api/morn_class_settings?std_class=${selectedClass}&exam_type=${selectedExam}`, { headers: getAuthHeaders() });
        const json = await res.json();
        if (json.success && json.data) {
          setSkippedSubjs(json.data.skipped_subjs ?? {});
          setSubjectNames(json.data.subject_names ?? {});
          setSubjectMaxMarks(json.data.subject_max_marks ?? {});
        }
      } catch {}
    };
    load();
  }, [selectedExam]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/portal/api/morn_combined_result?std_class=${selectedClass}`, { headers: getAuthHeaders() });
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
  const getSubjName = (field, urduName) => subjectNames[field] || urduName;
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
      .sort((a, b) => b._total - a._total);
    let rank = 0;
    for (let i = 0; i < mumtaz.length; i++) {
      if (i === 0 || mumtaz[i]._total < mumtaz[i - 1]._total) rank = i + 1;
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
        method: 'PUT', headers: getAuthHeaders(), body: JSON.stringify(payload),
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
      const res = await fetch(`/portal/api/morn_combined_result?roll_number=${rollNumber}&std_class=${selectedClass}`, { method: 'DELETE', headers: getAuthHeaders() });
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
              <button
                className={styles.idCardsBtn}
                onClick={handleDownloadCards}
                disabled={exportMode || loading || students.length === 0}
                title={`Download ID cards of all ${selectedClass} students (A4, 4 per page)`}
              >
                {exporting === 'cards' ? (
                  <span className={styles.btnSpinner} />
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <circle cx="8" cy="12" r="2" />
                    <line x1="13" y1="10" x2="18" y2="10" />
                    <line x1="13" y1="14" x2="18" y2="14" />
                  </svg>
                )}
                {exporting === 'cards' ? 'Generating...' : 'ID Cards'}
              </button>
              <button className={styles.stdResultBtn} onClick={() => router.push('/morn_std_result')}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
                Student Result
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
                              {exportMode ? (
                                <span className={styles.markExport}>{displayVal !== '' ? displayVal : '-'}</span>
                              ) : (
                                <input
                                  type="number"
                                  className={`${styles.markInput} ${isChanged ? styles.markInputChanged : ''}`}
                                  value={displayVal}
                                  min="0"
                                  max={getSubjMax(field)}
                                  onChange={(e) => handleMarkChange(rollNumber, field, e.target.value)}
                                />
                              )}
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

        {cardBatch && (
          <div ref={cardBatchRef} className={styles.cardBatch} aria-hidden="true">
            {cardBatch.map((card) => {
              const infoRows = (rows) => (
                <table className={`${cardStyles.infoTable} ${cardStyles.infoTableRtl}`}>
                  <tbody>
                    {rows.map(([label, field]) => (
                      <tr key={field} className={cardStyles.infoRow}>
                        <td className={cardStyles.infoValue}>{card[field]}</td>
                        <td className={cardStyles.infoLabel}><p>{':' + label}</p></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              );
              return (
                <div key={card.roll_number} data-card-pair style={{ display: 'flex', gap: '20px' }}>
                  <div data-card className={cardStyles.idCard}>
                    <img src="/portal/FormTopImg-01.jpg" alt="" className={cardStyles.bannerImg} />
                    <h3 className={cardStyles.cardTitle}>Student ID Card</h3>
                    <div className={cardStyles.infoBlock}>
                      {infoRows([
                        ['طالب علم کا نام', 'std_name_urdu'],
                        ['والد کا نام', 'std_fname_urdu'],
                        ['عمر', 'std_age'],
                        ['کلاس', 'std_class_urdu'],
                      ])}
                      <div className={cardStyles.photoWrap}>
                        <div className={cardStyles.studentPhoto} data-card-photo style={{ backgroundImage: `url("${card.photo}")` }} />
                        {card.roll_number && <span className={cardStyles.rollBadge}>#{card.roll_number}</span>}
                      </div>
                    </div>
                  </div>
                  <div data-card className={cardStyles.idCard}>
                    <h3 className={cardStyles.cardTitle} dir="rtl">تفصیلات</h3>
                    {infoRows([
                      ['رول نمبر', 'roll_number'],
                      ['رابطہ نمبر', 'std_fphone'],
                      ['پتہ', 'std_Address_urdu'],
                      ['میعاد شروع', 'std_Issue_date'],
                      ['میعاد ختم', 'std_Exp_date'],
                    ])}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </SessionGuard>
  );
}
