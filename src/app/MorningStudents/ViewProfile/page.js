'use client';

import { useEffect, useMemo, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import SessionGuard from '../../components/SessionGuard';
import { ShowMornPageTo } from '../../utils/constants';
import styles from './ViewProfile.module.css';
import { getAuthHeaders } from '../../utils/getAuthHeaders.js';

const CLASS_SUBJECTS = {
  AlRawza: [
    ['subj1', 'Al-Hiwarat al-Sahlah', 'الحوارات السهلة'],
    ['subj2', 'Durus al-Lughah al-Arabiyyah', 'دروس اللغة العربية'],
    ['subj3', "Matn al-Arba'in / Tahsin al-Khatt", 'متن الاربعين , تحسين الخط'],
    ['subj4', "Al-Arabiyyah lil-Nashi'in", 'العربية للناشئين'],
    ['subj5', 'Rawdat al-Adab', 'روضة الادب'],
    ['subj6', "Qur'ani Arabi", 'قرآنی عربی'],
    ['subj7', 'Al-Qamus al-Musawwar', 'القاموس المصور'],
  ],
  Oula: [
    ['subj1', 'Jamal-ul-Quran', 'جمال القرآن'],
    ['subj2', 'Irshad-us-Sarf', 'ارشاد الصرف'],
    ['subj3', 'Tamreen-un-Nahw', 'تمرین النحو'],
    ['subj4', 'Iqna-ud-Dameer', 'اقناع الضمیر'],
    ['subj5', 'Tamreen-us-Sarf', 'تمرین الصرف'],
    ['subj6', 'At-Tariqat-ul-Asriyyah', 'الطریقۃ العصریہ'],
    ['subj7', 'Al-Fiqh-ul-Muyassar', 'الفقہ المیسر'],
  ],
  Sania: [
    ['subj1', 'Tafseer-ul-Quran', 'تفسیر القرآن'],
    ['subj2', 'Ilm-us-Sighah', 'علم الصیغہ'],
    ['subj3', 'Fawaid-e-Makkiyah / Tajweed / Imla / Khushkhatti', 'فوائد مکیہ / تجوید / املا / خوشخطی'],
    ['subj4', 'Quduri Awwal', 'قدوری اول'],
    ['subj5', 'Hidayat-un-Nahw', 'ہدایۃ النحو'],
    ['subj6', 'Al-Qiraat-ur-Rashidah / Muallim-ul-Insha', 'القراءة الراشدہ / معلم الانشاء'],
    ['subj7', 'Taisir-ul-Mantiq', 'تیسیر المنطق'],
  ],
  Salisa: [
    ['subj1', 'Tafseer-ul-Quran', 'تفسیر القرآن'],
    ['subj2', 'Quduri Sani', 'قدوری ثانی'],
    ['subj3', 'Usul-ush-Shashi', 'اصول الشاشی'],
    ['subj4', 'Kafiya', 'کافیہ'],
    ['subj5', 'Nafhat-ul-Arab', 'نفحۃ العرب'],
    ['subj6', 'Sharh-e-Miat-e-Abd-ur-Rasool', 'شرح مائۃ عبد الرسول'],
    ['subj7', 'Sharh-ut-Tahzeeb', 'شرح التہذیب'],
  ],
  Rabia: [
    ['subj1', 'Tafseer-ul-Quran', 'تفسیر القرآن'],
    ['subj2', 'Kanz Jild Awwal', 'کنز جلد اول'],
    ['subj3', 'Maqamat', 'مقامات'],
    ['subj4', 'Kanz Jild Sani', 'کنز جلد ثانی'],
    ['subj5', 'Noor-ul-Anwar', 'نور الانوار'],
    ['subj6', 'Sharh-e-Jami', 'شرح جامی'],
    ['subj7', 'Qutbi', 'قطبی'],
  ],
  Khamisa: [
    ['subj1', 'Tafseer-ul-Quran', 'تفسیر القرآن'],
    ['subj2', 'Hidayah Jild Awwal', 'ہدایہ جلد اول'],
    ['subj3', 'Mukhtasar-ul-Maani Awwal', 'مختصر المعانی اول'],
    ['subj4', 'Diwan-e-Mutanabbi', 'دیوان متنبی'],
    ['subj5', 'Mukhtasar-ul-Maani Sani', 'مختصر المعانی ثانی'],
    ['subj6', 'Intibahaat-e-Mufeedah', 'انتباھات مفیدہ'],
    ['subj7', 'Hasami', 'حسامی'],
  ],
  Sadisa: [
    ['subj1', 'Jalalain Jild Awwal', 'جلالین جلد اول'],
    ['subj2', 'Tauzeeh', 'توضیح'],
    ['subj3', 'Hidayah Jild Sani', 'ہدایہ جلد ثانی'],
    ['subj4', 'Kitab-ul-Aathar', 'کتاب الآثار'],
    ['subj5', 'Jalalain Jild Sani', 'جلالین جلد ثانی'],
    ['subj6', 'Sharh-ul-Aqaid wa Fahm-e-Falakiyaat', 'شرح العقائد و فہم فلکیات'],
    ['subj7', 'Diwan-e-Hamasah', 'دیوان حماسہ'],
  ],
  Sabia: [
    ['subj1', 'Tafseer Baidawi', 'تفسیر بیضاوی'],
    ['subj2', 'Hidayah Jild Suwwam', 'ہدایہ جلد سوم'],
    ['subj3', 'Mishkat Jild Duwam', 'مشکوۃ جلد دوم'],
    ['subj4', 'Al-Tibyan / Aaina-e-Qadiyaniyat', 'التبیان / آئینہ قادیانیت'],
    ['subj5', 'Nukhbat-ul-Fikr / Taisir Mustalah-ul-Hadith', 'نخبۃ الفکر / تیسیر مصطلح الحدیث'],
    ['subj6', 'Hidayah Jild Chaharam', 'ہدایہ جلد چہارم'],
    ['subj7', 'Mishkat Jild Awwal', 'مشکوۃ جلد اول'],
  ],
  Dorah: [
    ['subj1', 'Tirmizi Sani', 'ترمذی ثانی'],
    ['subj2', 'Bukhari Awwal', 'بخاری اول'],
    ['subj3', 'Sunan Nasai / Ibn Majah', 'سنن نسائی و ابن ماجہ'],
    ['subj4', 'Bukhari Sani', 'بخاری ثانی'],
    ['subj5', 'Sunan Abu Dawood', 'سنن ابو داؤد'],
    ['subj6', 'Muslim', 'مسلم'],
    ['subj7', 'Tirmizi Awwal', 'ترمذی اول'],
    ['subj8', 'Tahawi Sharif', 'طحاوی شریف'],
  ],
};

const CLASS_LABELS_URDU = {
  AlRawza: 'الروضة العربية',
  Oula: 'درجہ اولی',
  Sania: 'درجہ ثانیہ',
  Salisa: 'درجہ ثالثہ',
  Rabia: 'درجہ رابعہ',
  Khamisa: 'درجہ خامسہ',
  Sadisa: 'درجہ سادسہ',
  Sabia: 'درجہ سابعہ',
  Dorah: 'دورہ حدیث',
};

const RESIDENT_LABELS_URDU = {
  Resident: 'رہائشی',
  'Non-Resident': 'غیر رہائشی',
};
const YAK_MAHI_OVERRIDES = {
  Salisa: { 5: ['Riyaz-us-Salihin', 'ریاض الصالحین'] },
};

// Extra subject added to some classes' سہ ماہی (sah) exam only, right after that class's
// normal sah subjects — this pushes that class's ششماہی (shash) numbering one column later.
const EXTRA_SAH_LABEL = ['Mazmoon Nawisi / Urdu Imla', 'مضمون نویسی / اردو املا'];
const EXTRA_SAH_CLASSES = {
  Sania: EXTRA_SAH_LABEL, Salisa: EXTRA_SAH_LABEL, Rabia: EXTRA_SAH_LABEL,
  Khamisa: EXTRA_SAH_LABEL, Sadisa: EXTRA_SAH_LABEL, Sabia: EXTRA_SAH_LABEL, Dorah: EXTRA_SAH_LABEL,
};

const buildSubjectSets = (studentClass) => {
  const baseSubjects = CLASS_SUBJECTS[studentClass] || [];
  const sahMahiStart = studentClass === 'Dorah' ? 9 : 8;
  const extraSahLabel = EXTRA_SAH_CLASSES[studentClass];
  const extraSahField = `subj${sahMahiStart + baseSubjects.length}`;
  const shashMahiStart = extraSahLabel
    ? sahMahiStart + baseSubjects.length + 1
    : (studentClass === 'Dorah' ? 17 : 15);
  const overrides = YAK_MAHI_OVERRIDES[studentClass] || {};

  const yakMahiSet = baseSubjects.map((entry, i) => {
    const ov = overrides[i];
    return ov ? [entry[0], ov[0], ov[1]] : entry;
  });

  const sahMahiSet = baseSubjects.map(([, englishName, urduName], index) => [
    `subj${sahMahiStart + index}`,
    englishName,
    urduName,
  ]).concat(extraSahLabel ? [[extraSahField, extraSahLabel[0], extraSahLabel[1]]] : []);

  const shashMahiSet = baseSubjects.map(([, englishName, urduName], index) => [
    `subj${shashMahiStart + index}`,
    englishName,
    urduName,
  ]);

  return { yakMahiSet, sahMahiSet, shashMahiSet };
};

export default function ViewProfileLayout() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ViewProfile />
    </Suspense>
  );
}

function ViewProfile() {
  const [student, setStudent] = useState(null);
  const [studentMarks, setStudentMarks] = useState({});
  const [reportMode, setReportMode] = useState('color');
  const [tablesPerRow, setTablesPerRow] = useState(3);
  const [skippedByExam, setSkippedByExam] = useState({ yak: {}, sah: {}, shash: {} });
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get('id');

  useEffect(() => {
    const stored = sessionStorage.getItem('viewStudent');
    if (!stored) return;

    const parsed = JSON.parse(stored);
    if (parsed.id != id) return;

    setStudent(parsed);

    const fetchAll = async () => {
      try {
        const [marksRes, yakRes, sahRes, shashRes] = await Promise.all([
          fetch(`/portal/api/morn_stds_table?std_class=${parsed.std_class}&roll_number=${parsed.roll_number}`, { headers: getAuthHeaders() }),
          fetch(`/portal/api/morn_class_settings?std_class=${parsed.std_class}&exam_type=yak`, { headers: getAuthHeaders() }),
          fetch(`/portal/api/morn_class_settings?std_class=${parsed.std_class}&exam_type=sah`, { headers: getAuthHeaders() }),
          fetch(`/portal/api/morn_class_settings?std_class=${parsed.std_class}&exam_type=shash`, { headers: getAuthHeaders() }),
        ]);
        const [marksJson, yakJson, sahJson, shashJson] = await Promise.all([
          marksRes.json(), yakRes.json(), sahRes.json(), shashRes.json(),
        ]);
        setStudentMarks(marksJson?.data || {});
        setSkippedByExam({
          yak: yakJson.success && yakJson.data ? yakJson.data.skipped_subjs ?? {} : {},
          sah: sahJson.success && sahJson.data ? sahJson.data.skipped_subjs ?? {} : {},
          shash: shashJson.success && shashJson.data ? shashJson.data.skipped_subjs ?? {} : {},
        });
      } catch (error) {
        console.error('Failed to load student data:', error);
      }
    };

    fetchAll();
  }, [id]);

  const { yakMahiSet: yakRaw, sahMahiSet: sahRaw, shashMahiSet: shashRaw } = useMemo(() => buildSubjectSets(student?.std_class), [student?.std_class]);
  const yakMahiSet = yakRaw.filter(([f]) => !skippedByExam.yak[f]);
  const sahMahiSet = sahRaw.filter(([f]) => !skippedByExam.sah[f]);
  const shashMahiSet = shashRaw.filter(([f]) => !skippedByExam.shash[f]);

  const handleBack = () => {
    router.back();
  };

  const waitForImages = async (element) => {
    const images = Array.from(element.querySelectorAll('img'));
    await Promise.all(
      images.map((image) => {
        if (image.complete) return Promise.resolve();
        return new Promise((resolve) => {
          image.onload = resolve;
          image.onerror = resolve;
        });
      })
    );
  };

  const loadReportFonts = async () => {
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
    style.textContent = encoded
      .map(
        ({ family, b64 }) => `
      @font-face {
        font-family: '${family}';
        src: url('data:font/truetype;base64,${b64}') format('truetype');
        font-weight: 100 900;
        font-style: normal;
      }`
      )
      .join('');
    document.head.appendChild(style);

    await document.fonts.ready;
    await document.fonts.load('800 1em Jameel');
    await document.fonts.load('800 1em Faiz');
  };

  const captureReport = async () => {
    const html2canvas = (await import('html2canvas')).default;
    const element = document.getElementById('marksheet');
    if (!element) return null;

    await loadReportFonts();
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    await waitForImages(element);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    return html2canvas(element, {
      scale: 4,
      useCORS: true,
      backgroundColor: '#ffffff',
      width: element.scrollWidth,
      height: element.scrollHeight,
      windowWidth: element.scrollWidth,
      windowHeight: element.scrollHeight,
      logging: false,
    });
  };

  const handleSavePDF = async () => {
    if (typeof window === 'undefined' || !student) return;

    const jsPDF = (await import('jspdf')).jsPDF;
    const canvas = await captureReport();
    if (!canvas) return;

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: false,
      precision: 16,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imageHeight = (canvas.height * pageWidth) / canvas.width;
    const fittedHeight = Math.min(imageHeight, pageHeight);

    pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, fittedHeight, undefined, 'NONE');
    pdf.save(`monthly_report_${student.std_name}_${student.std_fname}.pdf`);
  };

  const handleSaveJPG = async () => {
    if (typeof window === 'undefined' || !student) return;

    const canvas = await captureReport();
    if (!canvas) return;

    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/jpeg', 0.98);
    link.download = `monthly_report_${student.std_name}_${student.std_fname}.jpg`;
    link.click();
  };

  if (!student) {
    return (
      <SessionGuard userRoll={ShowMornPageTo}>
        <div className={styles.pageWrapper}>
          <div style={{ textAlign: 'center', padding: '50px' }}>
            <p style={{ color: '#64748b' }}>Loading...</p>
          </div>
        </div>
      </SessionGuard>
    );
  }

  const calcPercent = (mark, maxMarks = 100) => {
    const n = Number(mark);
    if (mark == null || mark === '-' || mark === '' || isNaN(n)) return '-';
    return `${Math.round((n / maxMarks) * 100)}%`;
  };

  const calcSetTotals = (set, maxPerSubject = 100) => {
    let obtained = 0;
    let validCount = 0;
    for (const [fieldName] of set) {
      const mark = studentMarks?.[fieldName] ?? student?.[fieldName];
      const n = Number(mark);
      if (mark != null && mark !== '-' && mark !== '' && !isNaN(n)) {
        obtained += n;
        validCount++;
      }
    }
    const total = set.length * maxPerSubject;
    const percentNum = validCount > 0 ? Math.round((obtained / total) * 100) : null;
    const percent = percentNum !== null ? `${percentNum}%` : '-';
    return { obtained, total, percent, percentNum };
  };

  const getGrade = (percentNum) => {
    if (percentNum === null) return null;
    if (percentNum >= 80) return { urdu: 'ممتاز', english: 'Excellent', color: '#15803d', bg: '#dcfce7' };
    if (percentNum >= 60) return { urdu: 'جید جدا', english: 'Very Good', color: '#1d4ed8', bg: '#dbeafe' };
    if (percentNum >= 50) return { urdu: 'جید', english: 'Good', color: '#0369a1', bg: '#e0f2fe' };
    if (percentNum >= 40) return { urdu: 'مقبول', english: 'Pass', color: '#b45309', bg: '#fef3c7' };
    return { urdu: 'راسب', english: 'Fail', color: '#b91c1c', bg: '#fee2e2' };
  };

  const currentMonthYear = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long' });

  return (
    <SessionGuard userRoll={ShowMornPageTo}>
      <div className={styles.pageWrapper}>
        <button className={styles.backButton} onClick={handleBack}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        <div className={styles.reportToggle}>
          <button
            className={`${styles.toggleBtn} ${reportMode === 'color' ? styles.toggleActive : ''}`}
            onClick={() => setReportMode('color')}
          >
            Color Report
          </button>
          <button
            className={`${styles.toggleBtn} ${reportMode === 'simple' ? styles.toggleActive : ''}`}
            onClick={() => setReportMode('simple')}
          >
            Simple Report
          </button>
        </div>

        <div className={styles.layoutToggleWrapper}>
          <span className={styles.layoutToggleLabel}>Tables per row:</span>
          <div className={styles.reportToggle} style={{ margin: 0 }}>
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                className={`${styles.toggleBtn} ${tablesPerRow === n ? styles.toggleActive : ''}`}
                onClick={() => setTablesPerRow(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {reportMode === 'color' && (
          <div id="marksheet" className={styles.reportContainer}>
            <div className={styles.logoTopBanner}>
              <div className={styles.logoTopTextBlock}>
                <span className={styles.logoTopInstName}>Jamia Ali Madarsa</span>
                <span className={styles.logoTopInstSub}>Islamic Educational Institution</span>
              </div>
              <img src="/portal/jamia_ali_logo.png" alt="Jamia Ali Logo" className={styles.logoTopImage} />
            </div>
            <div className={styles.reportHeader}>
              <div className={styles.headerDecoration}></div>
              <div className={styles.headerContent}>
                <div className={styles.headerLeft}>
                  <div className={styles.headerLogo}>
                    {/* <span className={styles.logoText}>Jamia Ali Madarsa</span> */}
                  </div>
                  {/* <p className={styles.branchText}>Islamic Educational Institution</p> */}
                  <p className={styles.deptText}>Morning Student</p>
                </div>
                <div className={styles.headerRight}>
                  <h1 className={styles.reportTitle}>Yearly Report</h1>
                  <span className={styles.monthBadge}>{currentMonthYear}</span>
                </div>
              </div>
            </div>

            <div className={styles.studentSummary}>
              <div className={styles.summaryContent}>
                <div className={styles.profileImageWrapper}>
                  {student.std_picture ? (
                    <img src={`/portal${student.std_picture}`} alt="Student" className={styles.profileImage} />
                  ) : (
                    <img
                      src="https://ui-avatars.com/api/?name=Student&background=f8fafc&color=0f3d66&size=160&bold=true"
                      alt="No student picture available"
                      className={styles.profileImage}
                    />
                  )}
                </div>
                <div className={styles.summaryDetails}>
                  <div className={styles.summaryItem}>
                    <span className={styles.summaryLabel}>طالب علم کا نام</span>
                    <span className={styles.summaryValue}>{student.std_name}</span>
                  </div>
                  <div className={styles.summaryItem}>
                    <span className={styles.summaryLabel}>والد کا نام</span>
                    <span className={styles.summaryValue}>{student.std_fname}</span>
                  </div>
                  <div className={styles.summaryItem}>
                    <span className={styles.summaryLabel}>کلاس</span>
                    <span className={`${styles.summaryValue} ${styles.urduValue}`} lang="ur" dir="rtl">{CLASS_LABELS_URDU[student.std_class] || student.std_class}</span>
                  </div>
                  <div className={styles.summaryItem}>
                    <span className={styles.summaryLabel}>رول نمبر</span>
                    <span className={styles.summaryValue}>{student.roll_number}</span>
                  </div>
                  <div className={styles.summaryItem}>
                    <span className={styles.summaryLabel}>فون نمبر</span>
                    <span className={styles.summaryValue}>{student.std_fphone || 'N/A'}</span>
                  </div>
                  <div className={styles.summaryItem}>
                    <span className={styles.summaryLabel}>رہائشی</span>
                    <span className={`${styles.summaryValue} ${styles.urduValue}`} lang="ur" dir="rtl">{RESIDENT_LABELS_URDU[student.std_resident] || student.std_resident || 'N/A'}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.reportSections}>
              <div className={`${styles.educationRow} ${tablesPerRow === 1 ? styles.singleTable : ''}`} style={{ gridTemplateColumns: `repeat(${tablesPerRow}, minmax(0, 1fr))` }}>
                <div className={styles.sectionCard}>
                  <div className={styles.sectionHeader}>
                    <div className={styles.sectionIcon}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                      </svg>
                    </div>
                    <h2 className={styles.sectionTitle} lang="ur" dir="rtl">یک ماہی</h2>
                  </div>
                  <div className={styles.sectionContent}>
                    {yakMahiSet.length === 0 ? (
                      <div className={styles.infoRow}>
                        <span className={styles.infoLabel}>Subjects</span>
                        <span className={styles.infoValue}>No subjects found</span>
                      </div>
                    ) : (
                      <>
                        <div className={styles.subjectTableHeader}>
                          <span lang="ur" dir="rtl">فیصد</span>
                          <span lang="ur" dir="rtl">حاصل شدہ</span>
                          <span lang="ur" dir="rtl">کل نمبرات</span>
                          <span lang="ur" dir="rtl">مضامین</span>
                        </div>
                        {yakMahiSet.map(([fieldName, , urduName]) => {
                          const mark = studentMarks?.[fieldName] ?? student?.[fieldName] ?? '-';
                          return (
                            <div className={styles.subjectTableRow} key={fieldName}>
                              <span className={styles.subjectPercentValue}>{calcPercent(mark, 50)}</span>
                              <span className={styles.subjectMarkValue}>{mark}</span>
                              <span className={styles.subjectTotalValue}>50</span>
                              <span className={styles.subjectName} lang="ur" dir="rtl">{urduName}</span>
                            </div>
                          );
                        })}
                        {(() => {
                          const { obtained, total, percent, percentNum } = calcSetTotals(yakMahiSet, 50);
                          const grade = getGrade(percentNum);
                          return (
                            <div className={styles.subjectTableTotalRow}>
                              <span className={styles.subjectPercentValue}>{percent}</span>
                              <span className={styles.subjectMarkValue}>{obtained}</span>
                              <span className={styles.subjectTotalValue}>{total}</span>
                              <span className={styles.subjectTotalLabel}>
                                {grade ? (
                                  <span className={styles.gradeInlineBadge} style={{ background: grade.bg, color: grade.color }}>
                                    {grade.urdu}
                                  </span>
                                ) : (
                                  <span className={styles.gradeInlineBadge} style={{ background: 'rgba(255,255,255,0.18)', color: '#fff' }}>
                                    {'-'}
                                  </span>
                                )}
                                <span>مجموعی</span>
                              </span>
                            </div>
                          );
                        })()}
                      </>
                    )}
                  </div>
                </div>

                {tablesPerRow >= 2 && <div className={styles.sectionCard}>
                  <div className={styles.sectionHeader}>
                    <div className={styles.sectionIcon}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                      </svg>
                    </div>
                    <h2 className={styles.sectionTitle} lang="ur" dir="rtl">سہ ماہی</h2>
                  </div>
                  <div className={styles.sectionContent}>
                    {sahMahiSet.length === 0 ? (
                      <div className={styles.infoRow}>
                        <span className={styles.infoLabel}>Subjects</span>
                        <span className={styles.infoValue}>No subjects found</span>
                      </div>
                    ) : (
                      <>
                        <div className={styles.subjectTableHeader}>
                          <span lang="ur" dir="rtl">فیصد</span>
                          <span lang="ur" dir="rtl">حاصل شدہ</span>
                          <span lang="ur" dir="rtl">کل نمبرات</span>
                          <span lang="ur" dir="rtl">مضامین</span>
                        </div>
                        {sahMahiSet.map(([fieldName, , urduName]) => {
                          const mark = studentMarks?.[fieldName] ?? student?.[fieldName] ?? '-';
                          return (
                            <div className={styles.subjectTableRow} key={fieldName}>
                              <span className={styles.subjectPercentValue}>{calcPercent(mark)}</span>
                              <span className={styles.subjectMarkValue}>{mark}</span>
                              <span className={styles.subjectTotalValue}>100</span>
                              <span className={styles.subjectName} lang="ur" dir="rtl">{urduName}</span>
                            </div>
                          );
                        })}
                        {(() => {
                          const { obtained, total, percent, percentNum } = calcSetTotals(sahMahiSet);
                          const grade = getGrade(percentNum);
                          return (
                            <div className={styles.subjectTableTotalRow}>
                              <span className={styles.subjectPercentValue}>{percent}</span>
                              <span className={styles.subjectMarkValue}>{obtained}</span>
                              <span className={styles.subjectTotalValue}>{total}</span>
                              <span className={styles.subjectTotalLabel}>
                                {grade ? (
                                  <span className={styles.gradeInlineBadge} style={{ background: grade.bg, color: grade.color }}>
                                    {grade.urdu}
                                  </span>
                                ) : (
                                  <span className={styles.gradeInlineBadge} style={{ background: 'rgba(255,255,255,0.18)', color: '#fff' }}>
                                    {'-'}
                                  </span>
                                )}
                                <span>مجموعی</span>
                              </span>
                            </div>
                          );
                        })()}
                      </>
                    )}
                  </div>
                </div>}

                {tablesPerRow >= 3 && <div className={styles.sectionCard}>
                  <div className={styles.sectionHeader}>
                    <div className={styles.sectionIcon}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                      </svg>
                    </div>
                    <h2 className={styles.sectionTitle} lang="ur" dir="rtl">ششماہی</h2>
                  </div>
                  <div className={styles.sectionContent}>
                    {shashMahiSet.length === 0 ? (
                      <div className={styles.infoRow}>
                        <span className={styles.infoLabel}>Subjects</span>
                        <span className={styles.infoValue}>No subjects found</span>
                      </div>
                    ) : (
                      <>
                        <div className={styles.subjectTableHeader}>
                          <span lang="ur" dir="rtl">فیصد</span>
                          <span lang="ur" dir="rtl">حاصل شدہ</span>
                          <span lang="ur" dir="rtl">کل نمبرات</span>
                          <span lang="ur" dir="rtl">مضامین</span>
                        </div>
                        {shashMahiSet.map(([fieldName, , urduName]) => {
                          const mark = studentMarks?.[fieldName] ?? student?.[fieldName] ?? '-';
                          return (
                            <div className={styles.subjectTableRow} key={fieldName}>
                              <span className={styles.subjectPercentValue}>{calcPercent(mark)}</span>
                              <span className={styles.subjectMarkValue}>{mark}</span>
                              <span className={styles.subjectTotalValue}>100</span>
                              <span className={styles.subjectName} lang="ur" dir="rtl">{urduName}</span>
                            </div>
                          );
                        })}
                        {(() => {
                          const { obtained, total, percent, percentNum } = calcSetTotals(shashMahiSet);
                          const grade = getGrade(percentNum);
                          return (
                            <div className={styles.subjectTableTotalRow}>
                              <span className={styles.subjectPercentValue}>{percent}</span>
                              <span className={styles.subjectMarkValue}>{obtained}</span>
                              <span className={styles.subjectTotalValue}>{total}</span>
                              <span className={styles.subjectTotalLabel}>
                                {grade ? (
                                  <span className={styles.gradeInlineBadge} style={{ background: grade.bg, color: grade.color }}>
                                    {grade.urdu}
                                  </span>
                                ) : (
                                  <span className={styles.gradeInlineBadge} style={{ background: 'rgba(255,255,255,0.18)', color: '#fff' }}>
                                    {'-'}
                                  </span>
                                )}
                                <span>مجموعی</span>
                              </span>
                            </div>
                          );
                        })()}
                      </>
                    )}
                  </div>
                </div>}
              </div>

              <div className={`${styles.sectionCard} ${styles.feedbackSectionCard}`}>
                <div className={styles.sectionHeader}>
                  <div className={styles.sectionIcon}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                  </div>
                  <h2 className={`${styles.sectionTitle} ${styles.urduSectionTitle}`} lang="ur" dir="rtl">اساتذہ کے تاثرات طلبہ علم کیلئے:</h2>
                </div>
                <div className={styles.sectionContent}>
                  <div className={`${styles.feedbackRow} ${styles.urduFeedbackRow}`}>
                    <p className={styles.feedbackValue} lang="ur" dir="rtl">{student.std_tutorfeedback ||  '- - -'}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.reportFooter}>
              <p className={styles.generatedText}>Generated on: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>
          </div>
        )}

        {reportMode === 'simple' && (
          <div id="marksheet" className={styles.simpleReportContainer}>
            <div className={styles.simpleHeader}>
              <div className={styles.simpleLogoRow}>
                <div className={styles.simpleLogoTextBlock}>
                  <h1 className={styles.simpleInstName}>Jamia Ali Madarsa</h1>
                  <p className={styles.simpleInstSub}>Islamic Educational Institution — Morning Student</p>
                </div>
                <img src="/portal/jamia_ali_logo.png" alt="Jamia Ali Logo" className={styles.simpleLogoImage} />
              </div>
              <div className={styles.simpleTitleRow}>
                <span className={styles.simpleReportTitle}>YEARLY REPORT</span>
                <span className={styles.simpleReportDate}>{currentMonthYear}</span>
              </div>
              <hr className={styles.simpleHrDouble} />
              {/* <hr className={styles.simpleHr} /> */}
            </div>

            <div className={styles.simpleBody}>
              <div className={styles.simpleStudentSection}>
                <div className={styles.simpleStudentRow}>
                  <div className={styles.simpleProfileImgWrapper}>
                    {student.std_picture ? (
                      <img src={`/portal${student.std_picture}`} alt="Student" className={styles.simpleProfileImage} />
                    ) : (
                      <img
                        src="https://ui-avatars.com/api/?name=Student&background=ffffff&color=000000&size=160&bold=true"
                        alt="No student picture available"
                        className={styles.simpleProfileImage}
                      />
                    )}
                  </div>
                  <table className={styles.simpleInfoTable}>
                    <tbody>
                      <tr>
                        <td className={styles.simpleInfoLabel} lang="ur" dir="rtl">طالب علم کا نام</td>
                        <td className={styles.simpleInfoValue}>{student.std_name}</td>
                        <td className={styles.simpleInfoLabel} lang="ur" dir="rtl">والد کا نام</td>
                        <td className={styles.simpleInfoValue}>{student.std_fname}</td>
                      </tr>
                      <tr>
                        <td className={styles.simpleInfoLabel} lang="ur" dir="rtl">کلاس</td>
                        <td className={styles.simpleInfoValue} lang="ur" dir="rtl">{CLASS_LABELS_URDU[student.std_class] || student.std_class}</td>
                        <td className={styles.simpleInfoLabel} lang="ur" dir="rtl">رول نمبر</td>
                        <td className={styles.simpleInfoValue}>{student.roll_number}</td>
                      </tr>
                      <tr>
                        <td className={styles.simpleInfoLabel} lang="ur" dir="rtl">فون نمبر</td>
                        <td className={styles.simpleInfoValue}>{student.std_fphone || 'N/A'}</td>
                        <td className={styles.simpleInfoLabel} lang="ur" dir="rtl">رہائشی</td>
                        <td className={styles.simpleInfoValue} lang="ur" dir="rtl">{RESIDENT_LABELS_URDU[student.std_resident] || student.std_resident || 'N/A'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className={`${styles.simpleEducationRow} ${tablesPerRow === 1 ? styles.simpleSingleTable : ''}`} style={{ gridTemplateColumns: `repeat(${tablesPerRow}, minmax(0, 1fr))` }}>
                {[
                  { label: 'یک ماہی', set: yakMahiSet, maxMarks: 50 },
                  { label: 'سہ ماہی', set: sahMahiSet, maxMarks: 100 },
                  { label: 'ششماہی', set: shashMahiSet, maxMarks: 100 },
                ].slice(0, tablesPerRow).map(({ label, set, maxMarks }) => {
                  const { obtained, total, percent, percentNum } = calcSetTotals(set, maxMarks);
                  const grade = getGrade(percentNum);
                  return (
                    <div key={label} className={styles.simpleSectionCard}>
                      <div className={styles.simpleSectionHeader}>
                        <h2 className={styles.simpleSectionTitle} lang="ur" dir="rtl">{label}</h2>
                      </div>
                      <div className={styles.simpleSectionContent}>
                        <table className={styles.simpleMarkTable}>
                          <thead>
                            <tr>
                              <th className={styles.simpleThNum} lang="ur">فیصد</th>
                              <th className={styles.simpleThNum} lang="ur">حاصل شدہ</th>
                              <th className={styles.simpleThNum} lang="ur">کل نمبرات</th>
                              <th className={styles.simpleThSubject} lang="ur" dir="rtl">مضامین</th>
                            </tr>
                          </thead>
                          <tbody>
                            {set.map(([fieldName, , urduName]) => {
                              const mark = studentMarks?.[fieldName] ?? student?.[fieldName] ?? '-';
                              return (
                                <tr key={fieldName}>
                                  <td className={styles.simpleTdNum}>{calcPercent(mark, maxMarks)}</td>
                                  <td className={styles.simpleTdNum}>{mark}</td>
                                  <td className={styles.simpleTdNum}>{maxMarks}</td>
                                  <td className={styles.simpleTdSubject} lang="ur" dir="rtl">{urduName}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                          <tfoot>
                            <tr>
                              <td className={styles.simpleTfootNum}>{percent}</td>
                              <td className={styles.simpleTfootNum}>{obtained}</td>
                              <td className={styles.simpleTfootNum}>{total}</td>
                              <td className={styles.simpleTfootSubject} lang="ur" dir="rtl">
                                مجموعی{grade ? ` — ${grade.urdu}` : ''}
                              </td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className={styles.simpleFeedbackSection}>
                <div className={styles.simpleFeedbackCard}>
                  <p className={styles.simpleFeedbackTitle} lang="ur" dir="rtl">اساتذہ کے تاثرات طلبہ علم کیلئے:</p>
                  <p className={styles.simpleFeedbackText} lang="ur" dir="rtl">{student.std_tutorfeedback || '- - -'}</p>
                </div>
              </div>
            </div>

            <div className={styles.simpleReportFooter}>
              <p className={styles.simpleFooterText}>
                Generated on: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
          </div>
        )}

        <div className={styles.actionButtons}>
          <button className={`${styles.actionButton} ${styles.pdfButton}`} onClick={handleSavePDF}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Save as PDF
          </button>
          <button className={`${styles.actionButton} ${styles.jpgButton}`} onClick={handleSaveJPG}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            Save JPG
          </button>
          <button className={`${styles.actionButton} ${styles.printButton}`} onClick={() => window.print()}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            Print
          </button>
        </div>
      </div>
    </SessionGuard>
  );
}
