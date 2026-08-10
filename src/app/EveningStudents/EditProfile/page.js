'use client';
import styles from './EditFroms.module.css';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import imageCompression from 'browser-image-compression';
import SessionGuard from '../../components/SessionGuard';
import { ShowEvennPageTo } from '../../utils/constants'
import { getAuthHeaders, getAuthHeadersFormData } from '../../utils/getAuthHeaders.js';

const YAK_MAHI_PLACEHOLDERS = {
  Salisa: { 6: "Riyaz-us-Salihin / ریاض الصالحین" },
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
  const id = searchParams.get('id');

  const [previewImage, setPreviewImage] = useState(null);
  const [prevImg, setPrevImg] = useState(null);
  const [popupVisible, setPopupVisible] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const [popupType, setPopupType] = useState('success');

  const [formData, setFormData] = useState({
    std_name: "", std_fname: "", std_fphone: '', std_em_phone: '',
    roll_number: "", std_class: "", std_status: 1, std_age: '',
    std_resident: '', std_fcnic: '', std_foccupation: '', std_fcurrentaddress: '',
    std_tutorname: "", std_sponser: "", file: null,
    subj1: '', subj2: '', subj3: '', subj4: '', subj5: '', subj6: '', subj7: '', subj8: '',
    subj9: '', subj10: '', subj11: '', subj12: '', subj13: '', subj14: '', subj15: '', subj16: '',
    subj17: '', subj18: '', subj19: '', subj20: '', subj21: '', subj22: '', subj23: '', subj24: '',
    std_dayofabsence: '', std_absenceoflesson: '', std_puntualstatus: "",
    std_condofoutfit: "", std_tutorfeedback: "", std_supervisorfeedback: "",
    std_picture: "", stdpicture: ""
  });

  const [students, setStudents] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [skippedByExam, setSkippedByExam] = useState({ yak: {}, sah: {}, shash: {} });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await fetch('/portal/api/even_stds', { headers: getAuthHeaders() });
        const response = await data.json();
        setStudents(response.data);

        const foundStudent = response.data.find(s => String(s.roll_number) === String(id));
        setStudent(foundStudent);

        if (foundStudent) {
          try {
            const [marksResp, yakResp, sahResp, shashResp] = await Promise.all([
              fetch(`/portal/api/even_stds_table?std_class=${foundStudent.std_class}&roll_number=${foundStudent.roll_number}`, { headers: getAuthHeaders() }),
              fetch(`/portal/api/even_class_settings?std_class=${foundStudent.std_class}&exam_type=yak`, { headers: getAuthHeaders() }),
              fetch(`/portal/api/even_class_settings?std_class=${foundStudent.std_class}&exam_type=sah`, { headers: getAuthHeaders() }),
              fetch(`/portal/api/even_class_settings?std_class=${foundStudent.std_class}&exam_type=shash`, { headers: getAuthHeaders() }),
            ]);
            const [settYak, settSah, settShash] = await Promise.all([yakResp.json(), sahResp.json(), shashResp.json()]);
            setSkippedByExam({
              yak:   settYak.success   && settYak.data   ? settYak.data.skipped_subjs   ?? {} : {},
              sah:   settSah.success   && settSah.data   ? settSah.data.skipped_subjs   ?? {} : {},
              shash: settShash.success && settShash.data ? settShash.data.skipped_subjs ?? {} : {},
            });
            const marksJson = await marksResp.json();
            const m = marksJson.data;
            if (m) {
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
                std_fcnic: foundStudent.std_fcnic || '',
                std_foccupation: foundStudent.std_foccupation || '',
                std_fcurrentaddress: foundStudent.std_fcurrentaddress || '',
                std_tutorname: foundStudent.std_tutorname || '',
                std_tutorfeedback: foundStudent.std_tutorfeedback || '',
                std_sponser: foundStudent.std_sponser || '',
                stdpicture: foundStudent.std_picture || '',
                subj1: m.subj1 || '', subj2: m.subj2 || '', subj3: m.subj3 || '', subj4: m.subj4 || '',
                subj5: m.subj5 || '', subj6: m.subj6 || '', subj7: m.subj7 || '', subj8: m.subj8 || '',
                subj9: m.subj9 || '', subj10: m.subj10 || '', subj11: m.subj11 || '', subj12: m.subj12 || '',
                subj13: m.subj13 || '', subj14: m.subj14 || '', subj15: m.subj15 || '', subj16: m.subj16 || '',
                subj17: m.subj17 || '', subj18: m.subj18 || '', subj19: m.subj19 || '', subj20: m.subj20 || '',
                subj21: m.subj21 || '', subj22: m.subj22 || '', subj23: m.subj23 || '', subj24: m.subj24 || '',
              });
              setPrevImg(foundStudent.std_picture || '');
            } else {
              setFormData(prev => ({
                ...prev,
                roll_number: foundStudent.roll_number,
                std_name: foundStudent.std_name || '',
                std_fname: foundStudent.std_fname || '',
                std_fphone: foundStudent.std_fphone || '',
                std_em_phone: foundStudent.std_em_phone || '',
                std_class: foundStudent.std_class || '',
                std_status: foundStudent.std_status || 1,
                std_age: foundStudent.std_age || '',
                std_resident: foundStudent.std_resident || '',
                std_fcnic: foundStudent.std_fcnic || '',
                std_foccupation: foundStudent.std_foccupation || '',
                std_fcurrentaddress: foundStudent.std_fcurrentaddress || '',
                std_tutorname: foundStudent.std_tutorname || '',
                std_tutorfeedback: foundStudent.std_tutorfeedback || '',
                std_sponser: foundStudent.std_sponser || '',
                stdpicture: foundStudent.std_picture || '',
              }));
              setPrevImg(foundStudent.std_picture || '');
            }
          } catch (err) {
            setError('Failed to load student data');
          } finally {
            setLoading(false);
          }
        }
      } catch (err) {
        setError('Failed to load student data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  if (loading) return <div>Loading student info...</div>;
  if (error) return <div>{error}</div>;
  if (!student) return <div>Student not found.</div>;

  const classSubjects = {
    Darasat: [
      { name: "subj1", placeholder: "Tarjuma / ترجمہ" },
      { name: "subj2", placeholder: "Ilm-us-Sarf / علم الصرف" },
      { name: "subj3", placeholder: "Ilm-un-Nahw / علم النحو" },
      { name: "subj4", placeholder: "Maarif-ul-Hadith / معارف الحدیث" },
      { name: "subj5", placeholder: "Al-Tariqat-ul-Asriyyah / الطریقۃ العصریہ/تعلیم الاسلام" },
      { name: "subj6", placeholder: "Beheshti Zewar / بہشتی زیور" },
    ],
    Oula: [
      { name: "subj1", placeholder: "Ilm-us-Sarf / علم الصرف" },
      { name: "subj2", placeholder: "Ijra-us-Sarf / اجراء الصرف" },
      { name: "subj3", placeholder: "Taleem-un-Nahw / تعلیم النحو" },
      { name: "subj4", placeholder: "Al-Tariqat-ul-Asriyyah / الطریقۃ العصریہ" },
      { name: "subj5", placeholder: "Tadreeb-un-Nahw / تدریب النحو" },
      { name: "subj6", placeholder: "Al-Fiqh-ul-Muyassar / الفقہ المیسر" },
    ],
    Sania: [
      { name: "subj1", placeholder: "Tafseer-ul-Quran / تفسیر القرآن" },
      { name: "subj2", placeholder: "Quduri Awwal / قدوری اول" },
      { name: "subj3", placeholder: "Fawaid-e-Makkiyah / Tajweed / Imla / Khushkhatti / فوائد مکیہ / تجوید / املا / خوشخطی" },
      { name: "subj4", placeholder: "Ilm-us-Sighah / علم الصیغہ" },
      { name: "subj5", placeholder: "Hidayat-un-Nahw / ہدایۃ النحو" },
      { name: "subj6", placeholder: "Taisir-ul-Mantiq / تیسیر المنطق" },
      { name: "subj7", placeholder: "Al-Qiraat-ur-Rashidah / Muallim-ul-Insha / القراءة الراشدہ / معلم الانشاء" },
    ],
    Salisa: [
      { name: "subj1", placeholder: "Kafiya / کافیہ" },
      { name: "subj2", placeholder: "Quduri Sani / قدوری ثانی" },
      { name: "subj3", placeholder: "Usul-ush-Shashi / اصول الشاشی" },
      { name: "subj4", placeholder: "Tafseer-ul-Quran / تفسیر القرآن" },
      { name: "subj5", placeholder: "Nafhat-ul-Arab / نفحۃ العرب" },
      { name: "subj6", placeholder: "Sharh-ut-Tahzeeb / شرح التہذیب" },
      { name: "subj7", placeholder: "Sharh-e-Miat-e-Abd-ur-Rasool / شرح مائۃ عبد الرسول" }
    ],
    Rabia: [
      { name: "subj1", placeholder: "Tafseer-ul-Quran / تفسیر القرآن" },
      { name: "subj2", placeholder: "Kanz Jild Sani / کنز جلد ثانی" },
      { name: "subj3", placeholder: "Maqamat / مقامات" },
      { name: "subj4", placeholder: "Qutbi / قطبی" },
      { name: "subj5", placeholder: "Noor-ul-Anwar / نور الانوار" },
      { name: "subj6", placeholder: "Sharh-e-Jami / شرح جامی" },
      { name: "subj7", placeholder: "Kanz Jild Awwal / کنز جلد اول" },
    ],
    Khamisa: [
      { name: "subj1", placeholder: "Tafseer-ul-Quran / تفسیر القرآن" },
      { name: "subj2", placeholder: "Hidayah Jild Awwal / ہدایہ جلد اول" },
      { name: "subj3", placeholder: "Mukhtasar-ul-Maani Awwal / مختصر المعانی اول" },
      { name: "subj4", placeholder: "Diwan-e-Mutanabbi / دیوان متنبی" },
      { name: "subj5", placeholder: "Mukhtasar-ul-Maani Sani / مختصر المعانی ثانی" },
      { name: "subj6", placeholder: "Intibahaat-e-Mufeedah / انتباھات مفیدہ" },
      { name: "subj7", placeholder: "Hasami / حسامی" }
    ],
    Sadisa: [
      { name: "subj1", placeholder: "Kitab-ul-Aathar / کتاب الآثار" },
      { name: "subj2", placeholder: "Tauzeeh / توضیح" },
      { name: "subj3", placeholder: "Hidayah Jild Sani / ہدایہ جلد ثانی" },
      { name: "subj4", placeholder: "Jalalain Jild Awwal / جلالین جلد اول" },
      { name: "subj5", placeholder: "Jalalain Jild Sani / جلالین جلد ثانی" },
      { name: "subj6", placeholder: "Sharh-ul-Aqaid wa Fahm-e-Falakiyaat / شرح العقائد و فہم فلکیات" },
      { name: "subj7", placeholder: "Diwan-e-Hamasah / دیوان حماسہ" }
    ],
    Sabia: [
      { name: "subj1", placeholder: "Tafseer Baidawi / تفسیر بیضاوی" },
      { name: "subj2", placeholder: "Hidayah Jild Suwwam / ہدایہ جلد سوم" },
      { name: "subj3", placeholder: "Mishkat Jild Duwam / مشکوۃ جلد دوم" },
      { name: "subj4", placeholder: "Al-Tibyan / Aaina-e-Qadiyaniyat / التبیان / آئینہ قادیانیت" },
      { name: "subj5", placeholder: "Nukhbat-ul-Fikr / Taisir Mustalah-ul-Hadith / نخبۃ الفکر / تیسیر مصطلح الحدیث" },
      { name: "subj6", placeholder: "Mishkat Jild Awwal / مشکوۃ جلد اول" },
      { name: "subj7", placeholder: "Hidayah Jild Chaharam / ہدایہ جلد چہارم" },
    ],
    Dorah: [
      { name: "subj1", placeholder: "Bukhari Awwal / بخاری اول" },
      { name: "subj2", placeholder: "Bukhari Sani / بخاری ثانی" },
      { name: "subj3", placeholder: "Tirmizi Awwal / ترمذی اول" },
      { name: "subj4", placeholder: "Tirmizi Sani / ترمذی ثانی" },
      { name: "subj5", placeholder: "Muslim / مسلم" },
      { name: "subj6", placeholder: "Sunan Nasai / Ibn Majah / سنن نسائی و ابن ماجہ" },
      { name: "subj7", placeholder: "Sunan Abu Dawood / سنن ابو داؤد" },
      { name: "subj8", placeholder: "Tahawi Sharif / طحاوی شریف" },
    ]
  };

  const baseSubjects = classSubjects[student.std_class] || [];

  // یک ماہی — apply placeholder overrides, then filter skipped
  const subjects = baseSubjects
    .map((s, i) => {
      const ph = YAK_MAHI_PLACEHOLDERS[student.std_class]?.[i];
      return ph ? { ...s, placeholder: ph } : s;
    })
    .filter(s => !skippedByExam.yak[s.name]);

  // سہ ماہی — starts at subj8 (subj9 for Dorah)
  const secondSetStart = student.std_class === 'Dorah' ? 9 : 8;
  const secondSubjects = baseSubjects
    .map((subject, index) => ({ name: `subj${secondSetStart + index}`, placeholder: subject.placeholder }))
    .filter(s => !skippedByExam.sah[s.name]);

  // ششماہی — starts at subj15 (subj17 for Dorah)
  const thirdSetStart = student.std_class === 'Dorah' ? 17 : 15;
  const thirdSubjects = baseSubjects
    .map((subject, index) => ({ name: `subj${thirdSetStart + index}`, placeholder: subject.placeholder }))
    .filter(s => !skippedByExam.shash[s.name]);

  const handleChange = async (e) => {
    const { name, value, type, files } = e.target;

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

    const allowed = new Set([
      "image/jpeg", "image/png", "image/webp", "image/gif",
      "image/heic", "image/heif", "image/bmp", "image/svg+xml"
    ]);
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

  const handleStudentDetailsSubmit = async (e) => {
    e.preventDefault();
    const formDataToSend = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      if (value !== null) formDataToSend.append(key, value);
    });

    try {
      const response = await fetch('/portal/api/even_stds', { method: 'PUT', headers: getAuthHeadersFormData(), body: formDataToSend });
      if (response.ok) {
        setPopupMessage('Form submitted successfully!');
        setPopupType('success');
        setPopupVisible(true);
        setTimeout(() => { setPopupVisible(false); router.back(); }, 2000);
      } else {
        throw new Error('Failed to submit form');
      }
    } catch (error) {
      setPopupMessage(error.message);
      setPopupType('error');
      setPopupVisible(true);
      setTimeout(() => setPopupVisible(false), 3000);
    }
  };

  const handleSubjectDetailsSubmit = async (e) => {
    e.preventDefault();

    const subjectData = { roll_number: formData.roll_number, std_class: formData.std_class };
    [...subjects, ...secondSubjects, ...thirdSubjects].forEach(subject => {
      subjectData[subject.name] = formData[subject.name];
    });

    try {
      const response = await fetch('/portal/api/even_stds_table', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(subjectData),
      });

      if (response.ok) {
        const result = await response.json();
        if (result?.success) {
          setPopupMessage('Form submitted successfully!');
          setPopupType('success');
          setPopupVisible(true);
          setTimeout(() => { setPopupVisible(false); router.back(); }, 2000);
        }
      } else {
        throw new Error('Failed to submit form');
      }
    } catch (error) {
      setPopupMessage(error.message);
      setPopupType('error');
      setPopupVisible(true);
      setTimeout(() => setPopupVisible(false), 3000);
    }
  };

  const handleCancel = () => { router.back(); };

  const sectionIcon = (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );

  return (
    <SessionGuard userRoll={ShowEvennPageTo}>
      {popupVisible && (
        <div className={styles.popupOverlay}>
          <div className={`${styles.popupBox} ${popupType === 'error' ? styles.errorBox : styles.successBox}`}>
            <div className={styles.popupIcon}>{popupType === 'success' ? 'OK' : 'X'}</div>
            <p className={styles.popupMessage}>{popupMessage}</p>
          </div>
        </div>
      )}

      <div className={styles.pageWrapper}>
        <div className={styles.header}>
          <div className={styles.breadcrumb}>
            <a href="/portal/dashboard" className={styles.breadcrumbLink}>Dashboard</a>
            <span className={styles.breadcrumbSeparator}>/</span>
            <a href="/portal/EveningStudents" className={styles.breadcrumbLink}>Evening Students</a>
            <span className={styles.breadcrumbSeparator}>/</span>
            <span className={styles.breadcrumbCurrent}>Edit Student</span>
          </div>

          <div className={styles.headerContent}>
            <div className={styles.headerText}>
              <h1 className={styles.heading}>Edit Evening Student</h1>
              <p className={styles.subtitle}>Update student, father, and subject details</p>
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
              <input type="file" id="fileInput" name="std_picture" accept="image/*" style={{ display: 'none' }} onChange={handleChange} />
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

        {/* ── Student Personal Details ── */}
        <form className={styles.formContainer} onSubmit={handleStudentDetailsSubmit}>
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
                <label className={styles.inputLabel}>Roll Number</label>
                <input type="text" className={styles.inputField} name="roll_number" value={formData.roll_number} onChange={handleChange} disabled />
              </div>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Student Name</label>
                <input type="text" className={styles.inputField} placeholder="Enter student name" name="std_name" value={formData.std_name} onChange={handleChange} />
              </div>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Father Name</label>
                <input type="text" className={styles.inputField} placeholder="Enter father name" name="std_fname" value={formData.std_fname} onChange={handleChange} />
              </div>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Phone Number</label>
                <input type="text" className={styles.inputField} placeholder="Enter phone number" name="std_fphone" value={formData.std_fphone} onChange={handleChange} />
              </div>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Student Class</label>
                <input type="text" className={styles.inputField} name="std_class" value={formData.std_class} onChange={handleChange} disabled />
              </div>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Student Age</label>
                <select className={`${styles.inputField} ${styles.selectField}`} name="std_age" value={formData.std_age} onChange={handleChange}>
                  <option value="">Select Age</option>
                  {[...Array(50).keys()].map((i) => (
                    <option key={i + 1} value={i + 1}>{i + 1}</option>
                  ))}
                </select>
              </div>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Resident Status</label>
                <select className={`${styles.inputField} ${styles.selectField}`} name="std_resident" value={formData.std_resident} onChange={handleChange}>
                  <option value="">Select Status</option>
                  <option value="Resident">Resident</option>
                  <option value="Non-Resident">Non-Resident</option>
                </select>
              </div>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Father's CNIC</label>
                <input type="text" className={styles.inputField} placeholder="42101-1234567-1" name="std_fcnic" value={formData.std_fcnic} onChange={handleChange} />
              </div>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Father Occupation</label>
                <input type="text" className={styles.inputField} placeholder="Enter occupation" name="std_foccupation" value={formData.std_foccupation} onChange={handleChange} />
              </div>
              <div className={`${styles.inputGroup} ${styles.formGridHalf}`}>
                <label className={styles.inputLabel}>Current Address</label>
                <input type="text" className={styles.inputField} placeholder="Enter house address" name="std_fcurrentaddress" value={formData.std_fcurrentaddress} onChange={handleChange} />
              </div>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Name of Tutor</label>
                <input type="text" className={styles.inputField} placeholder="Enter tutor name" name="std_tutorname" value={formData.std_tutorname} onChange={handleChange} />
              </div>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Name of Sponsor</label>
                <input type="text" className={styles.inputField} placeholder="Enter sponsor name" name="std_sponser" value={formData.std_sponser} onChange={handleChange} />
              </div>
              <div className={`${styles.inputGroup} ${styles.formGridHalf}`}>
                <label className={styles.inputLabel}>Tutor Feedback</label>
                <textarea className={`${styles.inputField} ${styles.textareaField}`} name="std_tutorfeedback" value={formData.std_tutorfeedback} onChange={handleChange} lang="ur" />
              </div>
            </div>
          </div>

          <div className={styles.formActions}>
            <button type="button" className={styles.cancelButton} onClick={handleCancel}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              Cancel
            </button>
            <button type="submit" className={styles.submitButton}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                <polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" />
              </svg>
              Update Student Details
            </button>
          </div>
        </form>

        {/* ── Subject Marks (all three exams) ── */}
        <form className={styles.formContainer} onSubmit={handleSubjectDetailsSubmit}>

          {/* یک ماہی */}
          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <div className={`${styles.sectionIcon} ${styles.fatherIcon}`}>{sectionIcon}</div>
              <div>
                <h2 className={styles.sectionTitle}>یک ماہی — Monthly ({student.std_class})</h2>
                <p className={styles.sectionSubtitle}>Monthly subject marks</p>
              </div>
            </div>
            <div className={styles.formGrid}>
              {subjects.map((subject) => (
                <div className={styles.inputGroup} key={subject.name}>
                  <label className={`${styles.inputLabel} ${styles.subjectLabel}`}>{subject.placeholder}</label>
                  <input type="number" min="0" max="100" placeholder="0–100" className={`${styles.inputField} ${styles.subjectInput}`} name={subject.name} value={formData[subject.name] || ''} onChange={handleChange} />
                </div>
              ))}
            </div>
          </div>

          {/* سہ ماہی */}
          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <div className={`${styles.sectionIcon} ${styles.fatherIcon}`}>{sectionIcon}</div>
              <div>
                <h2 className={styles.sectionTitle}>سہ ماہی — First Term ({student.std_class})</h2>
                <p className={styles.sectionSubtitle}>First term subject marks</p>
              </div>
            </div>
            <div className={styles.formGrid}>
              {secondSubjects.map((subject) => (
                <div className={styles.inputGroup} key={subject.name}>
                  <label className={`${styles.inputLabel} ${styles.subjectLabel}`}>{subject.placeholder}</label>
                  <input type="number" min="0" max="100" placeholder="0–100" className={`${styles.inputField} ${styles.subjectInput}`} name={subject.name} value={formData[subject.name] || ''} onChange={handleChange} />
                </div>
              ))}
            </div>
          </div>

          {/* ششماہی */}
          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <div className={`${styles.sectionIcon} ${styles.fatherIcon}`}>{sectionIcon}</div>
              <div>
                <h2 className={styles.sectionTitle}>ششماہی — Second Term ({student.std_class})</h2>
                <p className={styles.sectionSubtitle}>Second term subject marks</p>
              </div>
            </div>
            <div className={styles.formGrid}>
              {thirdSubjects.map((subject) => (
                <div className={styles.inputGroup} key={subject.name}>
                  <label className={`${styles.inputLabel} ${styles.subjectLabel}`}>{subject.placeholder}</label>
                  <input type="number" min="0" max="100" placeholder="0–100" className={`${styles.inputField} ${styles.subjectInput}`} name={subject.name} value={formData[subject.name] || ''} onChange={handleChange} />
                </div>
              ))}
            </div>
          </div>

          <div className={styles.formActions}>
            <button type="submit" className={styles.submitButton}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                <polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" />
              </svg>
              Update Subject Marks
            </button>
          </div>
        </form>

      </div>
    </SessionGuard>
  );
}
