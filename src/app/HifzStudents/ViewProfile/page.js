'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import SessionGuard from '../../components/SessionGuard';
import { ShowHifzPageTo } from '../../utils/constants';
import { getAuthHeaders } from '../../utils/getAuthHeaders.js';
import styles from './ViewProfile.module.css';

export default function ViewProfileLayout() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ViewProfile />
    </Suspense>
  );
}

function ViewProfile() {
  const [student, setStudent] = useState(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const std_Id = searchParams.get('id');
  const id = std_Id;

  useEffect(() => {
    // Show cached data immediately (if any) so the page isn't blank while fetching.
    const stored = sessionStorage.getItem('viewStudent');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.id == id) {
        setStudent(parsed);
      }
    }

    // Always fetch the latest data from the server so edits made on the
    // EditProfile page (e.g. via "back") are reflected here instead of
    // showing the stale snapshot that was cached when "View" was clicked.
    const fetchLatest = async () => {
      try {
        const res = await fetch('/portal/api/users', { headers: getAuthHeaders() });
        const response = await res.json();
        const fresh = (response.data || []).find((s) => String(s.id) == String(id));
        if (fresh) {
          setStudent(fresh);
          sessionStorage.setItem('viewStudent', JSON.stringify(fresh));
        }
      } catch (error) {
        console.log(error);
      }
    };

    fetchLatest();
  }, [id]);

  const handleBack = () => {
    router.back();
  };

  const handleEdit = () => {
    router.push(`/HifzStudents/EditProfile?id=${student.roll_number}`);
  };

  const tutorFeedbackOptions = [
    { value: 'The performance is Good', label: 'Good', tone: 'good' },
    { value: 'The performance is Average', label: 'Average', tone: 'neutral' },
    { value: 'The performance needs Improvement', label: 'Needs Improvement', tone: 'bad' },
  ];

  const supervisorFeedbackOptions = [
    { value: 'The overall condition is Good', label: 'Good', tone: 'good' },
    { value: 'The overall condition is Satisfactory', label: 'Satisfactory', tone: 'neutral' },
    { value: 'The overall condition is Unsatisfactory', label: 'Unsatisfactory', tone: 'bad' },
  ];

  const toneClass = {
    good: styles.toneGood,
    neutral: styles.toneNeutral,
    bad: styles.toneBad,
  };

  const renderFeedbackOptions = (options, selectedValue) => (
    <div className={styles.feedbackOptions}>
      {options.map((option) => {
        const active = selectedValue === option.value;
        return (
          <span
            key={option.value}
            className={`${styles.feedbackOption} ${active ? `${styles.feedbackOptionActive} ${toneClass[option.tone]}` : ''}`}
          >
            <span className={styles.feedbackOptionIcon}>
              {active ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" />
                </svg>
              )}
            </span>
            {option.label}
          </span>
        );
      })}
    </div>
  );

  const phoneNumber = '03121170309';
  const message = 'Hello, I need some help!';

  const handleWhatsApp = () => {
    const whatsappLink = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappLink, '_blank');
  };

  const handleSavePDF = async () => {
    if (typeof window === 'undefined') return;

    const html2canvas = (await import('html2canvas')).default;
    const jsPDF = (await import('jspdf')).jsPDF;
    const element = document.getElementById('marksheet');
    if (!element) return;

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

    const canvas = await html2canvas(element, {
      scale: 4,
      useCORS: true,
      backgroundColor: '#ffffff',
      width: element.scrollWidth,
      height: element.scrollHeight,
      windowWidth: element.scrollWidth,
      windowHeight: element.scrollHeight,
      logging: false,
    });

    const imgData = canvas.toDataURL('image/jpeg', 1);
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

    pdf.addImage(imgData, 'JPEG', 0, 0, pageWidth, fittedHeight, undefined, 'NONE');
    pdf.save(`${reportFileName}.pdf`);
  };

  const handleSaveJPG = async () => {
    if (typeof window === 'undefined') return;

    const html2canvas = (await import('html2canvas')).default;
    const element = document.getElementById('marksheet');
    if (!element) return;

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

    const canvas = await html2canvas(element, {
      scale: 4,
      useCORS: true,
      backgroundColor: '#ffffff',
      width: element.scrollWidth,
      height: element.scrollHeight,
      windowWidth: element.scrollWidth,
      windowHeight: element.scrollHeight,
      logging: false,
    });

    const imageData = canvas.toDataURL('image/jpeg', 0.98);
    const link = document.createElement('a');
    link.href = imageData;
    link.download = `${reportFileName}.jpg`;
    link.click();
  };

  if (!student) {
    return (
      <SessionGuard userRoll={ShowHifzPageTo}>
        <div className={styles.pageWrapper}>
          <div style={{ textAlign: 'center', padding: '50px' }}>
            <p style={{ color: '#64748b' }}>Loading...</p>
          </div>
        </div>
      </SessionGuard>
    );
  }

  const date = new Date();
  date.setDate(1); // pin to day 1 first so subtracting a month can't overflow into the wrong month
  date.setMonth(date.getMonth() - 1);
  const options = { year: 'numeric', month: 'long' };
  const currentMonthYear = date.toLocaleDateString('en-US', options);
  const monthAbbrev = date.toLocaleDateString('en-US', { month: 'short' });
  const reportFileName = `${monthAbbrev}_monthly_report_${student.std_name}_${student.std_fname}_Sp_${student.std_sponser || 'NoSponsor'}`;

  return (
    <SessionGuard userRoll={ShowHifzPageTo}>
      <div className={styles.pageWrapper}>
        <button className={styles.backButton} onClick={handleBack}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Back
        </button>

        <div id="marksheet" className={styles.reportContainer}>
          <div className={styles.logoTopBanner}>
            <div className={styles.logoTopTextBlock}>
              <span className={styles.logoTopInstName}>Jamia Ali Madarsa</span>
              <span className={styles.logoTopInstSub}>Islamic Educational Institution</span>
            </div>
            <img src="/portal/jamia_ali_logo.png" alt="Jamia Ali Logo" className={styles.logoTopImage} />
          </div>
          {/* Header */}
          <div className={styles.reportHeader}>
            <div className={styles.headerDecoration}></div>
            <div className={styles.headerContent}>
              <div className={styles.headerLeft}>
                <p className={styles.deptText}>Hifz Student</p>
              </div>
              <div className={styles.headerRight}>
                <h1 className={styles.reportTitle}>Monthly Report</h1>
                <span className={styles.monthBadge}>{currentMonthYear}</span>
              </div>
            </div>
          </div>

          {/* Student Summary */}
          <div className={styles.studentSummary}>
            <div className={styles.summaryContent}>
              <div className={styles.profileImageWrapper}>
                {student.std_picture ? (
                  <img
                    src={`/portal${student.std_picture}`}
                    alt="Student"
                    className={styles.profileImage}
                  />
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
                  <span className={styles.summaryLabel}>Student Name</span>
                  <span className={styles.summaryValue}>{student.std_name}</span>
                </div>
                <div className={styles.summaryItem}>
                  <span className={styles.summaryLabel}>Father Name</span>
                  <span className={styles.summaryValue}>{student.std_fname}</span>
                </div>
                <div className={styles.summaryItem}>
                  <span className={styles.summaryLabel}>Age</span>
                  <span className={styles.summaryValue}>{student.std_age} Years</span>
                </div>
                <div className={styles.summaryItem}>
                  <span className={styles.summaryLabel}>Roll Number</span>
                  <span className={styles.summaryValue}>#{student.roll_number}</span>
                </div>
                <div className={styles.summaryItem}>
                  <span className={styles.summaryLabel}>Student Stage</span>
                  <span className={styles.summaryValue}>{student.std_stage || 'N/A'}</span>
                </div>
                <div className={styles.summaryItem}>
                  <span className={styles.summaryLabel}>Tutor</span>
                  <span className={styles.summaryValue}>{student.std_tutorname || 'N/A'}</span>
                </div>
                <div className={styles.summaryItem}>
                  <span className={styles.summaryLabel}>Sponsor</span>
                  <span className={styles.summaryValue}>{student.std_sponser || 'N/A'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Report Sections */}
          <div className={styles.reportSections}>
            {/* Educational Details */}
            <div className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <div className={styles.sectionIcon}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                  </svg>
                </div>
                <h2 className={styles.sectionTitle}>Educational Details</h2>
              </div>
              <div className={styles.sectionContent}>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>First Lesson (Surah)</span>
                  <span className={styles.infoValue}>{student.std_flom || 'None'}</span>
                </div>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>First Lesson (Juz)</span>
                  <span className={styles.infoValue}>{student.std_floj || '0'}</span>
                </div>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>First Lesson (Verse)</span>
                  <span className={styles.infoValue}>{student.std_flov || '0'}</span>
                </div>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>Last Lesson (Surah)</span>
                  <span className={styles.infoValue}>{student.std_llom || 'None'}</span>
                </div>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>Last Lesson (Juz)</span>
                  <span className={styles.infoValue}>{student.std_lloj || '0'}</span>
                </div>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>Last Lesson (Verse)</span>
                  <span className={styles.infoValue}>{student.std_llov || '0'}</span>
                </div>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>Total Days of Education</span>
                  <span className={styles.infoValue}>{student.std_daysofeducation || '0'}</span>
                </div>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>Total Days of Leave</span>
                  <span className={styles.infoValue}>{student.std_daysofleave || '0'}</span>
                </div>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>Total Days of Absent</span>
                  <span className={styles.infoValue}>{student.std_dayofabsence || '0'}</span>
                </div>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>Absence of Lesson</span>
                  <span className={styles.infoValue}>{student.std_absenceoflesson || '0'}</span>
                </div>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>Compilation of Quran</span>
                  <span className={styles.infoValue}>{student.std_completionofquran ? `${student.std_completionofquran}%` : '0%'}</span>
                </div>
              </div>
            </div>

            {/* Performance and Appearance */}
            <div className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <div className={styles.sectionIcon}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                </div>
                <h2 className={styles.sectionTitle}>Performance & Appearance</h2>
              </div>
              <div className={styles.sectionContent}>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>Punctuality Status</span>
                  <span className={styles.infoValue}>{student.std_puntualstatus || 'N/A'}</span>
                </div>
                <div className={styles.infoRow}>
                  <span className={styles.infoLabel}>Condition of Outfit</span>
                  <span className={styles.infoValue}>{student.std_condofoutfit || 'N/A'}</span>
                </div>
              </div>
            </div>

            {/* Teaching Feedback */}
            <div className={styles.sectionCard}>
              <div className={styles.sectionHeader}>
                <div className={styles.sectionIcon}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </div>
                <h2 className={styles.sectionTitle}>Teaching Feedback</h2>
              </div>
              <div className={styles.sectionContent}>
                <div className={styles.feedbackRow}>
                  <span className={styles.feedbackLabel}>Tutor Feedback</span>
                  {renderFeedbackOptions(tutorFeedbackOptions, student.std_tutorfeedback)}
                </div>
                <div className={styles.feedbackRow}>
                  <span className={styles.feedbackLabel}>Supervisor Feedback</span>
                  {renderFeedbackOptions(supervisorFeedbackOptions, student.std_supervisorfeedback)}
                </div>
              </div>
            </div>

          </div>

          {/* Footer */}
          <div className={styles.reportFooter}>
            <p className={styles.generatedText}>Generated on: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className={styles.actionButtons}>
          <button className={`${styles.actionButton} ${styles.editButton}`} onClick={handleEdit}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            Edit Profile
          </button>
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
          <button className={`${styles.actionButton} ${styles.whatsappButton}`} onClick={handleWhatsApp}>
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            Send to WhatsApp
          </button>
        </div>
      </div>
    </SessionGuard>
  );
}
