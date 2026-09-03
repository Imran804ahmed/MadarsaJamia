'use client';

import styles from './EditFroms.module.css';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import imageCompression from 'browser-image-compression';
import SessionGuard from '../../components/SessionGuard';
import CustomDropdown from '../../components/CustomDropdown';
import { ShowHifzPageTo } from '../../utils/constants';
import { getAuthHeaders, getAuthHeadersFormData } from '../../utils/getAuthHeaders.js';

// Surah number (1-114) at which each Juz (Para) 1-30 begins, as [surahNumber, ayahNumber]
const JUZ_STARTS = [
  [1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41],
  [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56],
  [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1],
];

const getSurahRangeForJuz = (juzNumber) => {
  const juz = Number(juzNumber);
  if (!juz || juz < 1 || juz > 30) return null;

  const [startSurah] = JUZ_STARTS[juz - 1];
  const nextStart = juz < 30 ? JUZ_STARTS[juz] : [115, 1];
  const endSurah = nextStart[1] === 1 ? nextStart[0] - 1 : nextStart[0];
  return { startSurah, endSurah };
};

export default function EditProfileLayout() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <EditProfile />
    </Suspense>
  );
}

function EditProfile() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const std_Id = searchParams.get('id');

  const [popupVisible, setPopupVisible] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const [popupType, setPopupType] = useState('success');
  const [prevImg, setPrevImg] = useState(null);
  const [students, setStudents] = useState([]);
  const [student, setStudent] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const [formData, setFormData] = useState({
    roll_number: "",
    std_name: "",
    std_fname: "",
    std_fphone: '',
    std_em_phone: '',
    std_class: "",
    std_status: 1,
    std_age: '',
    std_resident: '',
    std_stage: '',
    std_fcnic: '',
    std_foccupation: '',
    std_fcurrentaddress: '',
    std_tutorname: "",
    std_sponser: "",
    file: null,
    std_flom: "",
    std_floj: '',
    std_flov: '',
    std_llom: "",
    std_lloj: '',
    std_llov: '',
    std_daysofeducation: '',
    std_daysofleave: '',
    std_dayofabsence: '',
    std_absenceoflesson: '',
    std_completionofquran: '',
    std_puntualstatus: "",
    std_condofoutfit: "",
    std_tutorfeedback: "",
    std_supervisorfeedback: "",
    std_picture: "",
    stdpicture: ""
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await fetch('/portal/api/users', { headers: getAuthHeaders() });
        const response = await data.json();
        setStudents(response.data);

        const foundStudent = response.data.find(s => String(s.roll_number) === String(std_Id));
        setStudent(foundStudent);

        if (foundStudent) {
          setFormData({
            roll_number: foundStudent.roll_number,
            std_name: foundStudent.std_name || '',
            std_fname: foundStudent.std_fname || '',
            std_fphone: foundStudent.std_fphone || '',
            std_em_phone: foundStudent.std_em_phone || '',
            std_class: foundStudent.std_class || '',
            std_status: foundStudent.std_status || 1,
            std_age: foundStudent.std_age || '',
            std_resident: foundStudent.std_resident || '',
            std_stage: foundStudent.std_stage || '',
            std_fcnic: foundStudent.std_fcnic || '',
            std_foccupation: foundStudent.std_foccupation || '',
            std_fcurrentaddress: foundStudent.std_fcurrentaddress || '',
            std_tutorname: foundStudent.std_tutorname || '',
            std_sponser: foundStudent.std_sponser || '',
            std_flom: foundStudent.std_flom || '',
            std_floj: foundStudent.std_floj || '',
            std_flov: foundStudent.std_flov || '',
            std_llom: foundStudent.std_llom || '',
            std_lloj: foundStudent.std_lloj || '',
            std_llov: foundStudent.std_llov || '',
            std_daysofeducation: foundStudent.std_daysofeducation || '',
            std_daysofleave: foundStudent.std_daysofleave || '',
            std_dayofabsence: foundStudent.std_dayofabsence || '',
            std_absenceoflesson: foundStudent.std_absenceoflesson || '',
            std_completionofquran: foundStudent.std_completionofquran || '',
            std_puntualstatus: foundStudent.std_puntualstatus || '',
            std_condofoutfit: foundStudent.std_condofoutfit || '',
            std_tutorfeedback: foundStudent.std_tutorfeedback || '',
            std_supervisorfeedback: foundStudent.std_supervisorfeedback || '',
            stdpicture: foundStudent.std_picture || ''
          });
          setPrevImg(foundStudent.std_picture);
        }
      } catch (error) {
        console.log(error);
      }
    };

    fetchData();
  }, [std_Id]);

  if (!student) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div className={styles.loaderSpinner}></div>
          <p style={{ marginTop: '16px', color: '#64748b' }}>Loading student info...</p>
        </div>
      </div>
    );
  }

  const getSurahsForJuz = (juzNumber) => {
    const range = getSurahRangeForJuz(juzNumber);
    if (!range) return surahNames;
    return surahNames.filter((_, index) => index + 1 >= range.startSurah && index + 1 <= range.endSurah);
  };

  const handleChange = async (e) => {
    const { name, value, type, files } = e.target;

    if (name === 'std_floj' || name === 'std_lloj') {
      const surahField = name === 'std_floj' ? 'std_flom' : 'std_llom';
      const verseField = name === 'std_floj' ? 'std_flov' : 'std_llov';
      const allowed = getSurahsForJuz(value);
      setFormData(prev => {
        const stillValid = allowed.some(s => s.name === prev[surahField]);
        return {
          ...prev,
          [name]: value,
          ...(stillValid ? {} : { [surahField]: '', [verseField]: '' }),
        };
      });
      return;
    }

    if (type !== "file") {
      setFormData(prev => ({ ...prev, [name]: value }));
      return;
    }

    if (!files || files.length === 0) {
      setPreviewImage(null);
      formData.std_picture = prevImg;
      return;
    }

    const file = files[0];
    if (!file) return;

    if (!file.type || !file.type.startsWith("image/")) {
      alert("Only image files are allowed.");
      e.target.value = "";
      return;
    }

    setPreviewImage(URL.createObjectURL(file));

    const allowed = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/heic", "image/heif", "image/bmp", "image/svg+xml"]);
    if (!allowed.has(file.type)) {
      alert("This image format is not supported.");
      e.target.value = "";
      return;
    }

    try {
      const shouldCompress = file.size > 300 * 1024;
      const options = { maxSizeMB: 1, maxWidthOrHeight: 1024, useWebWorker: true };
      const processed = shouldCompress ? await imageCompression(file, options) : file;

      const ext = file.name.split(".").pop() || "jpg";
      const fileName = `${Date.now()}.${ext}`;
      const finalFile = new File([processed], fileName, { type: processed.type });

      setFormData(prev => ({ ...prev, [name]: finalFile }));
    } catch (err) {
      console.error("Image processing failed:", err);
      alert("Failed to process image. Please try a different file.");
      e.target.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const formDataToSend = new FormData();
    for (let key in formData) {
      if (formData[key] instanceof File) {
        formDataToSend.append(key, formData[key], formData[key].name);
      } else {
        formDataToSend.append(key, formData[key]);
      }
    }

    try {
      const response = await fetch('/portal/api/users', {
        method: 'PUT',
        headers: getAuthHeadersFormData(),
        body: formDataToSend,
      });

      if (!response.ok) throw new Error('Network response was not ok');

      const result = await response.json();

      if (result.success) {
        setPopupMessage('Student updated successfully!');
        setPopupType('success');
        setPopupVisible(true);

        setTimeout(() => {
          setPopupVisible(false);
          router.back();
        }, 3000);
      } else {
        throw new Error(result.message || 'Something went wrong');
      }
    } catch (error) {
      setPopupMessage(error.message || 'Failed to update form');
      setPopupType('error');
      setPopupVisible(true);

      setTimeout(() => {
        setPopupVisible(false);
      }, 3000);
    }
  };

  const handleCancel = () => {
    router.back();
  };

  const surahNames = [
    { name: "Al-Fatihah", ayat: 7 }, { name: "Al-Baqarah", ayat: 286 }, { name: "Al-Imran", ayat: 200 },
    { name: "An-Nisa", ayat: 176 }, { name: "Al-Ma'idah", ayat: 120 }, { name: "Al-An'am", ayat: 165 },
    { name: "Al-A'raf", ayat: 206 }, { name: "Al-Anfal", ayat: 75 }, { name: "At-Tawbah", ayat: 129 },
    { name: "Yunus", ayat: 109 }, { name: "Hud", ayat: 123 }, { name: "Yusuf", ayat: 111 },
    { name: "Ar-Ra'd", ayat: 43 }, { name: "Ibrahim", ayat: 52 }, { name: "Al-Hijr", ayat: 99 },
    { name: "An-Nahl", ayat: 128 }, { name: "Al-Isra", ayat: 111 }, { name: "Al-Kahf", ayat: 110 },
    { name: "Maryam", ayat: 98 }, { name: "Taha", ayat: 135 }, { name: "Al-Anbya", ayat: 112 },
    { name: "Al-Hajj", ayat: 78 }, { name: "Al-Mu'minun", ayat: 118 }, { name: "An-Nur", ayat: 64 },
    { name: "Al-Furqan", ayat: 77 }, { name: "Ash-Shu'ara", ayat: 227 }, { name: "An-Naml", ayat: 93 },
    { name: "Al-Qasas", ayat: 88 }, { name: "Al-'Ankabut", ayat: 69 }, { name: "Ar-Rum", ayat: 60 },
    { name: "Luqman", ayat: 34 }, { name: "As-Sajdah", ayat: 30 }, { name: "Al-Ahzab", ayat: 73 },
    { name: "Saba", ayat: 54 }, { name: "Fatir", ayat: 45 }, { name: "Ya-Sin", ayat: 83 },
    { name: "As-Saffat", ayat: 182 }, { name: "Sad", ayat: 88 }, { name: "Az-Zumar", ayat: 75 },
    { name: "Ghafir", ayat: 85 }, { name: "Fussilat", ayat: 54 }, { name: "Ash-Shuraa", ayat: 53 },
    { name: "Az-Zukhruf", ayat: 89 }, { name: "Ad-Dukhan", ayat: 59 }, { name: "Al-Jathiyah", ayat: 37 },
    { name: "Al-Ahqaf", ayat: 35 }, { name: "Muhammad", ayat: 38 }, { name: "Al-Fath", ayat: 29 },
    { name: "Al-Hujurat", ayat: 18 }, { name: "Qaf", ayat: 45 }, { name: "Adh-Dhariyat", ayat: 60 },
    { name: "At-Tur", ayat: 49 }, { name: "An-Najm", ayat: 62 }, { name: "Al-Qamar", ayat: 55 },
    { name: "Ar-Rahman", ayat: 78 }, { name: "Al-Waqi'ah", ayat: 96 }, { name: "Al-Hadid", ayat: 29 },
    { name: "Al-Mujadila", ayat: 22 }, { name: "Al-Hashr", ayat: 24 }, { name: "Al-Mumtahanah", ayat: 13 },
    { name: "As-Saf", ayat: 14 }, { name: "Al-Jumu'ah", ayat: 11 }, { name: "Al-Munafiqun", ayat: 11 },
    { name: "At-Taghabun", ayat: 18 }, { name: "At-Talaq", ayat: 12 }, { name: "At-Tahrim", ayat: 12 },
    { name: "Al-Mulk", ayat: 30 }, { name: "Al-Qalam", ayat: 52 }, { name: "Al-Haqqah", ayat: 52 },
    { name: "Al-Ma'arij", ayat: 44 }, { name: "Nuh", ayat: 28 }, { name: "Al-Jinn", ayat: 28 },
    { name: "Al-Muzzammil", ayat: 20 }, { name: "Al-Muddaththir", ayat: 56 }, { name: "Al-Qiyamah", ayat: 40 },
    { name: "Al-Insan", ayat: 31 }, { name: "Al-Mursalat", ayat: 50 }, { name: "An-Naba", ayat: 40 },
    { name: "An-Nazi'at", ayat: 46 }, { name: "'Abasa", ayat: 42 }, { name: "At-Takwir", ayat: 29 },
    { name: "Al-Infitar", ayat: 19 }, { name: "Al-Mutaffifin", ayat: 36 }, { name: "Al-Inshiqaq", ayat: 25 },
    { name: "Al-Buruj", ayat: 22 }, { name: "At-Tariq", ayat: 17 }, { name: "Al-A'la", ayat: 19 },
    { name: "Al-Ghashiyah", ayat: 26 }, { name: "Al-Fajr", ayat: 30 }, { name: "Al-Balad", ayat: 20 },
    { name: "Ash-Shams", ayat: 15 }, { name: "Al-Layl", ayat: 21 }, { name: "Ad-Duhaa", ayat: 11 },
    { name: "Ash-Sharh", ayat: 8 }, { name: "At-Tin", ayat: 8 }, { name: "Al-'Alaq", ayat: 19 },
    { name: "Al-Qadr", ayat: 5 }, { name: "Al-Bayyinah", ayat: 8 }, { name: "Az-Zalzalah", ayat: 8 },
    { name: "Al-'Adiyat", ayat: 11 }, { name: "Al-Qari'ah", ayat: 11 }, { name: "At-Takathur", ayat: 8 },
    { name: "Al-'Asr", ayat: 3 }, { name: "Al-Humazah", ayat: 9 }, { name: "Al-Fil", ayat: 5 },
    { name: "Quraysh", ayat: 4 }, { name: "Al-Ma'un", ayat: 7 }, { name: "Al-Kawthar", ayat: 3 },
    { name: "Al-Kafirun", ayat: 6 }, { name: "An-Nasr", ayat: 3 }, { name: "Al-Masad", ayat: 5 },
    { name: "Al-Ikhlas", ayat: 4 }, { name: "Al-Falaq", ayat: 5 }, { name: "An-Nas", ayat: 6 }
  ];

  return (
    <SessionGuard userRoll={ShowHifzPageTo}>
      {popupVisible && (
        <div className={styles.popupOverlay}>
          <div className={`${styles.popupBox} ${popupType === 'error' ? styles.errorBox : styles.successBox}`}>
            <div className={styles.popupIcon}>
              {popupType === 'success' ? '✓' : '✗'}
            </div>
            <p className={styles.popupMessage}>{popupMessage}</p>
          </div>
        </div>
      )}

      <div className={styles.pageWrapper}>
        <div className={styles.header}>
          <div className={styles.breadcrumb}>
            <a href="/portal/dashboard" className={styles.breadcrumbLink}>Dashboard</a>
            <span className={styles.breadcrumbSeparator}>/</span>
            <a href="/portal/HifzStudents" className={styles.breadcrumbLink}>Hifz Students</a>
            <span className={styles.breadcrumbSeparator}>/</span>
            <span className={styles.breadcrumbCurrent}>Edit Student</span>
          </div>

          <div className={styles.headerContent}>
            <div className={styles.headerText}>
              <h1 className={styles.heading}>Edit Hifz Student</h1>
              <p className={styles.subtitle}>Update student, father, and educational details</p>
            </div>

            <div className={styles.profileUploadCard}>
              <div className={styles.profileImageWrapper}>
                {previewImage || formData.stdpicture ? (
                  <img
                    src={previewImage ? previewImage : `/portal${formData.stdpicture}`}
                    alt="Preview"
                    className={styles.profileImage}
                  />
                ) : (
                  <div className={styles.profileImagePlaceholder}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </div>
                )}
              </div>
              <input
                type="file"
                id="fileInput"
                name="std_picture"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleChange}
              />
              <label htmlFor="fileInput" className={styles.uploadButton}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
                Change Photo
              </label>
            </div>
          </div>
        </div>

        <form className={styles.formContainer} onSubmit={handleSubmit}>
          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <div className={`${styles.sectionIcon} ${styles.studentIcon}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <div>
                <h2 className={styles.sectionTitle}>Student Personal Details</h2>
                <p className={styles.sectionSubtitle}>Basic information about the student</p>
              </div>
            </div>

            <div className={styles.formGrid}>
              <div className={styles.inputGroup}>
                <label htmlFor="roll_number" className={styles.inputLabel}>Roll Number</label>
                <input
                  type="text"
                  className={styles.inputField}
                  name="roll_number"
                  value={formData.roll_number}
                  onChange={handleChange}
                  disabled
                />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_name" className={styles.inputLabel}>Student Name</label>
                <input
                  type="text"
                  className={styles.inputField}
                  placeholder="Enter student name"
                  name="std_name"
                  value={formData.std_name}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_fname" className={styles.inputLabel}>Father Name</label>
                <input
                  type="text"
                  className={styles.inputField}
                  placeholder="Enter father name"
                  name="std_fname"
                  value={formData.std_fname}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_age" className={styles.inputLabel}>Student Age</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_age"
                  value={formData.std_age}
                  onChange={handleChange}
                >
                  <option value="">Select Age</option>
                  {[...Array(30).keys()].map((i) => (
                    <option key={i + 1} value={i + 1}>{i + 1}</option>
                  ))}
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_resident" className={styles.inputLabel}>Resident Status</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_resident"
                  value={formData.std_resident}
                  onChange={handleChange}
                >
                  <option value="">Select Status</option>
                  <option value="Resident">Resident</option>
                  <option value="Non-Resident">Non-Resident</option>
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_stage" className={styles.inputLabel}>Student Stages</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_stage"
                  value={formData.std_stage}
                  onChange={handleChange}
                >
                  <option value="">Select Stage</option>
                  <option value="HIFZ">HIFZ</option>
                  <option value="GIRDAN">GIRDAN</option>
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_fphone" className={styles.inputLabel}>Phone Number</label>
                <input
                  type="text"
                  className={styles.inputField}
                  placeholder="Enter phone number"
                  name="std_fphone"
                  value={formData.std_fphone}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_em_phone" className={styles.inputLabel}>Emergency Contact</label>
                <input
                  type="text"
                  className={styles.inputField}
                  placeholder="Emergency contact"
                  name="std_em_phone"
                  value={formData.std_em_phone}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_fcnic" className={styles.inputLabel}>Father's CNIC</label>
                <input
                  type="text"
                  className={styles.inputField}
                  placeholder="42101-1234567-1"
                  name="std_fcnic"
                  value={formData.std_fcnic}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_foccupation" className={styles.inputLabel}>Father Occupation</label>
                <input
                  type="text"
                  className={styles.inputField}
                  placeholder="Enter occupation"
                  name="std_foccupation"
                  value={formData.std_foccupation}
                  onChange={handleChange}
                />
              </div>

              <div className={`${styles.inputGroup} ${styles.formGridHalf}`}>
                <label htmlFor="std_fcurrentaddress" className={styles.inputLabel}>Current Address</label>
                <input
                  type="text"
                  className={styles.inputField}
                  placeholder="Enter house address"
                  name="std_fcurrentaddress"
                  value={formData.std_fcurrentaddress}
                  onChange={handleChange}
                />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_tutorname" className={styles.inputLabel}>Name of Tutor</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_tutorname"
                  value={formData.std_tutorname}
                  onChange={handleChange}
                >
                  <option value="">Select Tutor</option>
                  <option value="Qari Jabir">Qari Jabir</option>
                  <option value="Qari Shahnawaz">Qari Shahnawaz</option>
                  <option value="Qari Abu Hurairah">Qari Abu Hurairah</option>
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_sponser" className={styles.inputLabel}>Name of Sponsor</label>
                <input
                  type="text"
                  className={styles.inputField}
                  placeholder="Enter sponsor name"
                  name="std_sponser"
                  value={formData.std_sponser}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>

          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <div className={`${styles.sectionIcon} ${styles.fatherIcon}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
              </div>
              <div>
                <h2 className={styles.sectionTitle}>Student Educational Details</h2>
                <p className={styles.sectionSubtitle}>Monthly progress and attendance tracking</p>
              </div>
            </div>

            <div className={`${styles.formGrid} ${styles.formGridThree}`}>
              <div className={styles.inputGroup}>
                <label htmlFor="std_floj" className={styles.inputLabel}>First Lesson (Juz)</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_floj"
                  value={formData.std_floj}
                  onChange={handleChange}
                >
                  <option value="0">Select</option>
                  {[...Array(31).keys()].map((i) => (
                    <option key={i} value={i}>{i}</option>
                  ))}
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_flom" className={styles.inputLabel}>First Lesson (Surah)</label>
                <CustomDropdown
                  surahNames={getSurahsForJuz(formData.std_floj)}
                  formData={formData.std_flom}
                  handleChange={handleChange}
                  fieldName="std_flom"
                />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_flov" className={styles.inputLabel}>First Lesson (Verse)</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_flov"
                  value={formData.std_flov}
                  onChange={handleChange}
                >
                  <option value="0">Select</option>
                  {[...Array(surahNames.find(surah => surah.name === formData.std_flom)?.ayat || 0).keys()].map((i) => (
                    <option key={i} value={i + 1}>{i + 1}</option>
                  ))}
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_lloj" className={styles.inputLabel}>Last Lesson (Juz)</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_lloj"
                  value={formData.std_lloj}
                  onChange={handleChange}
                >
                  <option value="0">Select</option>
                  {[...Array(31).keys()].map((i) => (
                    <option key={i} value={i}>{i}</option>
                  ))}
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_llom" className={styles.inputLabel}>Last Lesson (Surah)</label>
                <CustomDropdown
                  surahNames={getSurahsForJuz(formData.std_lloj)}
                  formData={formData.std_llom}
                  handleChange={handleChange}
                  fieldName="std_llom"
                />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_llov" className={styles.inputLabel}>Last Lesson (Verse)</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_llov"
                  value={formData.std_llov}
                  onChange={handleChange}
                >
                  <option value="0">Select</option>
                  {[...Array(surahNames.find(surah => surah.name === formData.std_llom)?.ayat || 0).keys()].map((i) => (
                    <option key={i} value={i + 1}>{i + 1}</option>
                  ))}
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_daysofeducation" className={styles.inputLabel}>Total Days of Education</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_daysofeducation"
                  value={formData.std_daysofeducation}
                  onChange={handleChange}
                >
                  <option value="0">Select</option>
                  {[...Array(31).keys()].map((i) => (
                    <option key={i} value={i}>{i}</option>
                  ))}
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_daysofleave" className={styles.inputLabel}>Total Days of Leave</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_daysofleave"
                  value={formData.std_daysofleave}
                  onChange={handleChange}
                >
                  <option value="0">Select</option>
                  {[...Array(31).keys()].map((i) => (
                    <option key={i} value={i}>{i}</option>
                  ))}
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_dayofabsence" className={styles.inputLabel}>Total Days of Absent</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_dayofabsence"
                  value={formData.std_dayofabsence}
                  onChange={handleChange}
                >
                  <option value="0">Select</option>
                  {[...Array(31).keys()].map((i) => (
                    <option key={i} value={i}>{i}</option>
                  ))}
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_completionofquran" className={styles.inputLabel}>Compilation of Quran</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_completionofquran"
                  value={formData.std_completionofquran}
                  onChange={handleChange}
                >
                  <option value="0">Select</option>
                  {[...Array(100).keys()].map((i) => (
                    <option key={i + 1} value={i + 1}>{i + 1}%</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <div className={`${styles.sectionIcon} ${styles.performanceIcon}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <div>
                <h2 className={styles.sectionTitle}>Student Performance & Appearance</h2>
                <p className={styles.sectionSubtitle}>Punctuality and outfit condition tracking</p>
              </div>
            </div>

            <div className={styles.formGrid}>
              <div className={styles.inputGroup}>
                <label htmlFor="std_puntualstatus" className={styles.inputLabel}>Punctuality Status</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_puntualstatus"
                  value={formData.std_puntualstatus}
                  onChange={handleChange}
                >
                  <option value="None">Select Status</option>
                  <option value="Better">Better</option>
                  <option value="Not Better">Not Better</option>
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_condofoutfit" className={styles.inputLabel}>Condition of Outfit</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_condofoutfit"
                  value={formData.std_condofoutfit}
                  onChange={handleChange}
                >
                  <option value="None">Select Condition</option>
                  <option value="Appropriate">Appropriate</option>
                  <option value="Not Appropriate">Not Appropriate</option>
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_absenceoflesson" className={styles.inputLabel}>Absence of Lesson</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_absenceoflesson"
                  value={formData.std_absenceoflesson}
                  onChange={handleChange}
                >
                  <option value="0">Select</option>
                  {[...Array(31).keys()].map((i) => (
                    <option key={i} value={i}>{i}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <div className={`${styles.sectionIcon} ${styles.feedbackIcon}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <div>
                <h2 className={styles.sectionTitle}>Teaching Feedback</h2>
                <p className={styles.sectionSubtitle}>Tutor and supervisor evaluations</p>
              </div>
            </div>

            <div className={styles.formGrid}>
              <div className={styles.inputGroup}>
                <label htmlFor="std_tutorfeedback" className={styles.inputLabel}>Tutor Feedback</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_tutorfeedback"
                  value={formData.std_tutorfeedback}
                  onChange={handleChange}
                >
                  <option value="None">Select Feedback</option>
                  <option value="The performance is Good">The performance is Good</option>
                  <option value="The performance is Average">The performance is Average</option>
                  <option value="The performance needs Improvement">The performance needs Improvement</option>
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_supervisorfeedback" className={styles.inputLabel}>Supervisor Feedback</label>
                <select
                  className={`${styles.inputField} ${styles.selectField}`}
                  name="std_supervisorfeedback"
                  value={formData.std_supervisorfeedback}
                  onChange={handleChange}
                >
                  <option value="None">Select Feedback</option>
                  <option value="The overall condition is Good">Good</option>
                  <option value="The overall condition is Satisfactory">Satisfactory</option>
                  <option value="The overall condition is Unsatisfactory">Unsatisfactory</option>
                </select>
              </div>
            </div>
          </div>

          <div className={styles.formActions}>
            <button type="button" className={styles.cancelButton} onClick={handleCancel}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              Cancel
            </button>
            <button type="submit" className={styles.submitButton}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                <polyline points="17 21 17 13 7 13 7 21" />
                <polyline points="7 3 7 8 15 8" />
              </svg>
              Update Student
            </button>
          </div>
        </form>
      </div>
    </SessionGuard>
  );
}