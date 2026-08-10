'use client';
import styles from './EditFroms.module.css';
import { useState, useEffect } from 'react';
// import { useParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import imageCompression from 'browser-image-compression'; // Import the library
import SessionGuard from '../../components/SessionGuard';
import { ShowMornPageTo } from '../../utils/constants'
import { getAuthHeaders, getAuthHeadersFormData } from '../../utils/getAuthHeaders.js';


const YAK_MAHI_PLACEHOLDERS = {
  Salisa: { 5: "Riyaz-us-Salihin / ریاض الصالحین" },
};

// Extra subject added to some classes' سہ ماہی (sah) exam only, right after that class's
// normal sah subjects — this pushes that class's ششماہی (shash) numbering one column later.
const EXTRA_SAH_PLACEHOLDER = 'Mazmoon Nawisi / Urdu Imla / مضمون نویسی / اردو املا';
const EXTRA_SAH_CLASSES = {
  Sania: EXTRA_SAH_PLACEHOLDER, Salisa: EXTRA_SAH_PLACEHOLDER, Rabia: EXTRA_SAH_PLACEHOLDER,
  Khamisa: EXTRA_SAH_PLACEHOLDER, Sadisa: EXTRA_SAH_PLACEHOLDER, Sabia: EXTRA_SAH_PLACEHOLDER, Dorah: EXTRA_SAH_PLACEHOLDER,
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
  // const { id } = useParams();
  const searchParams = useSearchParams();
  const id = searchParams.get('id');

  const [previewImage, setPreviewImage] = useState(null);
  const [prevImg, setPrevImg] = useState(null);
  const [popupVisible, setPopupVisible] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const [popupType, setPopupType] = useState('success'); // 'success' | 'error'

  const [formData, setFormData] = useState({
    std_name: "",
    std_fname: "",
    std_fphone: '',
    std_em_phone: '',
    roll_number: "",
    std_class: "",
    std_status: 1,
    std_age: '',
    std_resident: '',
    std_fcnic: '',
    std_foccupation: '',
    std_fcurrentaddress: '',
    std_tutorname: "",
    std_sponser: "",
    file: null,
    subj1: '', subj2: '', subj3: '', subj4: '', subj5: '', subj6: '', subj7: '', subj8: '',
    subj9: '', subj10: '', subj11: '', subj12: '', subj13: '', subj14: '', subj15: '', subj16: '',
    subj17: '', subj18: '', subj19: '', subj20: '', subj21: '', subj22: '', subj23: '', subj24: '',
    std_dayofabsence: '',
    std_absenceoflesson: '',
    std_puntualstatus: "",
    std_condofoutfit: "",
    std_tutorfeedback: "",
    std_supervisorfeedback: "",
    std_picture: "",
    stdpicture: ""

  });

  const [students, setStudents] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [skippedByExam, setSkippedByExam] = useState({ yak: {}, sah: {}, shash: {} });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await fetch('/portal/api/morn_stds', { headers: getAuthHeaders() });
        const response = await data.json();
        setStudents(response.data);

        const foundStudent = response.data.find(s => String(s.roll_number) === String(id));
        setStudent(foundStudent);

        if (foundStudent) {
          // setFormData({
          //   roll_number: foundStudent.roll_number,
          //   std_name: foundStudent.std_name || '',
          //   std_fname: foundStudent.std_fname || '',
          //   std_fphone: foundStudent.std_fphone || '',
          //   std_class: foundStudent.std_class || '',
          //   std_status: foundStudent.std_status || 1,
          //   std_age: foundStudent.std_age || '',
          //   std_tutorname: foundStudent.std_tutorname || '',
          //   std_sponser: foundStudent.std_sponser || '',
          // });

          try {
            const [marksResp, yakResp, sahResp, shashResp] = await Promise.all([
              fetch(`/portal/api/morn_stds_table?std_class=${foundStudent.std_class}&roll_number=${foundStudent.roll_number}`, { headers: getAuthHeaders() }),
              fetch(`/portal/api/morn_class_settings?std_class=${foundStudent.std_class}&exam_type=yak`, { headers: getAuthHeaders() }),
              fetch(`/portal/api/morn_class_settings?std_class=${foundStudent.std_class}&exam_type=sah`, { headers: getAuthHeaders() }),
              fetch(`/portal/api/morn_class_settings?std_class=${foundStudent.std_class}&exam_type=shash`, { headers: getAuthHeaders() }),
            ]);
            const [settYak, settSah, settShash] = await Promise.all([yakResp.json(), sahResp.json(), shashResp.json()]);
            setSkippedByExam({
              yak: settYak.success && settYak.data ? settYak.data.skipped_subjs ?? {} : {},
              sah: settSah.success && settSah.data ? settSah.data.skipped_subjs ?? {} : {},
              shash: settShash.success && settShash.data ? settShash.data.skipped_subjs ?? {} : {},
            });
            const response = await marksResp.json();
            const foundStudentmarks = response.data;
            if (foundStudentmarks) {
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

                subj1: foundStudentmarks.subj1 || '', subj2: foundStudentmarks.subj2 || '',
                subj3: foundStudentmarks.subj3 || '', subj4: foundStudentmarks.subj4 || '',
                subj5: foundStudentmarks.subj5 || '', subj6: foundStudentmarks.subj6 || '',
                subj7: foundStudentmarks.subj7 || '', subj8: foundStudentmarks.subj8 || '',
                subj9: foundStudentmarks.subj9 || '', subj10: foundStudentmarks.subj10 || '',
                subj11: foundStudentmarks.subj11 || '', subj12: foundStudentmarks.subj12 || '',
                subj13: foundStudentmarks.subj13 || '', subj14: foundStudentmarks.subj14 || '',
                subj15: foundStudentmarks.subj15 || '', subj16: foundStudentmarks.subj16 || '',
                subj17: foundStudentmarks.subj17 || '', subj18: foundStudentmarks.subj18 || '',
                subj19: foundStudentmarks.subj19 || '', subj20: foundStudentmarks.subj20 || '',
                subj21: foundStudentmarks.subj21 || '', subj22: foundStudentmarks.subj22 || '',
                subj23: foundStudentmarks.subj23 || '', subj24: foundStudentmarks.subj24 || '',
              });
              setPrevImg(foundStudent.std_picture || '');
            }
            else {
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
          }
          catch (error) {
            setError('Failed to load student data');
          } finally {
            setLoading(false);
          }

        }
      } catch (error) {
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
    AlRawza: [
      { name: "subj1", placeholder: "Al-Hiwarat al-Sahlah / الحوارات السهلة" },
      { name: "subj2", placeholder: "Durus al-Lughah al-Arabiyyah / دروس اللغة العربية" },
      { name: "subj3", placeholder: "Matn al-Arba'in / Tahsin al-Khatt / متن الاربعين , تحسين الخط" },
      { name: "subj4", placeholder: "Al-Arabiyyah lil-Nashi'in / العربية للناشئين" },
      { name: "subj5", placeholder: "Rawdat al-Adab / روضة الادب" },
      { name: "subj6", placeholder: "Qur'ani Arabi / قرآنی عربی" },
      { name: "subj7", placeholder: "Al-Qamus al-Musawwar / القاموس المصور" }
    ],
    Oula: [
      { name: "subj1", placeholder: "Jamal-ul-Quran / جمال القرآن" },
      { name: "subj2", placeholder: "Irshad-us-Sarf / ارشاد الصرف" },
      { name: "subj3", placeholder: "Tamreen-un-Nahw / تمرین النحو" },
      { name: "subj4", placeholder: "Iqna-ud-Dameer / اقناع الضمیر" },
      { name: "subj5", placeholder: "Tamreen-us-Sarf / تمرین الصرف" },
      { name: "subj6", placeholder: "At-Tariqat-ul-Asriyyah / الطریقۃ العصریہ" },
      { name: "subj7", placeholder: "Al-Fiqh-ul-Muyassar / الفقہ المیسر" }
    ],
    Sania: [
      { name: "subj1", placeholder: "Tafseer-ul-Quran / تفسیر القرآن" },
      { name: "subj2", placeholder: "Ilm-us-Sighah / علم الصیغہ" },
      { name: "subj3", placeholder: "Fawaid-e-Makkiyah / Tajweed / Imla / Khushkhatti / فوائد مکیہ / تجوید / املا / خوشخطی" },
      { name: "subj4", placeholder: "Quduri Awwal / قدوری اول" },
      { name: "subj5", placeholder: "Hidayat-un-Nahw / ہدایۃ النحو" },
      { name: "subj6", placeholder: "Al-Qiraat-ur-Rashidah / Muallim-ul-Insha / القراءة الراشدہ / معلم الانشاء" },
      { name: "subj7", placeholder: "Taisir-ul-Mantiq / تیسیر المنطق" }
    ],
    Salisa: [
      { name: "subj1", placeholder: "Tafseer-ul-Quran / تفسیر القرآن" },
      { name: "subj2", placeholder: "Quduri Sani / قدوری ثانی" },
      { name: "subj3", placeholder: "Usul-ush-Shashi / اصول الشاشی" },
      { name: "subj4", placeholder: "Kafiya / کافیہ" },
      { name: "subj5", placeholder: "Nafhat-ul-Arab / نفحۃ العرب" },
      { name: "subj6", placeholder: "Sharh-e-Miat-e-Abd-ur-Rasool / شرح مائۃ عبد الرسول" },
      { name: "subj7", placeholder: "Sharh-ut-Tahzeeb / شرح التہذیب" }
    ],
    Rabia: [
      { name: "subj1", placeholder: "Tafseer-ul-Quran / تفسیر القرآن" },
      { name: "subj2", placeholder: "Kanz Jild Awwal / کنز جلد اول" },
      { name: "subj3", placeholder: "Maqamat / مقامات" },
      { name: "subj4", placeholder: "Kanz Jild Sani / کنز جلد ثانی" },
      { name: "subj5", placeholder: "Noor-ul-Anwar / نور الانوار" },
      { name: "subj6", placeholder: "Sharh-e-Jami / شرح جامی" },
      { name: "subj7", placeholder: "Qutbi / قطبی" }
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
      { name: "subj1", placeholder: "Jalalain Jild Awwal / جلالین جلد اول" },
      { name: "subj2", placeholder: "Tauzeeh / توضیح" },
      { name: "subj3", placeholder: "Hidayah Jild Sani / ہدایہ جلد ثانی" },
      { name: "subj4", placeholder: "Kitab-ul-Aathar / کتاب الآثار" },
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
      { name: "subj6", placeholder: "Hidayah Jild Chaharam / ہدایہ جلد چہارم" },
      { name: "subj7", placeholder: "Mishkat Jild Awwal / مشکوۃ جلد اول" },
    ],
    Dorah: [
      { name: "subj1", placeholder: "Tirmizi Sani / ترمذی ثانی" },
      { name: "subj2", placeholder: "Bukhari Awwal / بخاری اول" },
      { name: "subj3", placeholder: "Sunan Nasai / Ibn Majah / سنن نسائی و ابن ماجہ" },
      { name: "subj4", placeholder: "Bukhari Sani / بخاری ثانی" },
      { name: "subj5", placeholder: "Sunan Abu Dawood / سنن ابو داؤد" },
      { name: "subj6", placeholder: "Muslim / مسلم" },
      { name: "subj7", placeholder: "Tirmizi Awwal / ترمذی اول" },
      { name: "subj8", placeholder: "Tahawi Sharif / طحاوی شریف" },
    ]
  };

  const baseSubjects = classSubjects[student.std_class] || [];
  const subjects = baseSubjects
    .map((s, i) => { const ph = YAK_MAHI_PLACEHOLDERS[student.std_class]?.[i]; return ph ? { ...s, placeholder: ph } : s; })
    .filter(s => !skippedByExam.yak[s.name]);

  const secondSetStart = student.std_class === 'Dorah' ? 9 : 8;
  const extraSahPlaceholder = EXTRA_SAH_CLASSES[student.std_class];
  const extraSahField = `subj${secondSetStart + baseSubjects.length}`;
  const secondSubjects = baseSubjects
    .map((subject, index) => ({ name: `subj${secondSetStart + index}`, placeholder: subject.placeholder }))
    .concat(extraSahPlaceholder ? [{ name: extraSahField, placeholder: extraSahPlaceholder }] : [])
    .filter(s => !skippedByExam.sah[s.name]);

  const thirdSetStart = extraSahPlaceholder
    ? secondSetStart + baseSubjects.length + 1
    : (student.std_class === 'Dorah' ? 17 : 15);
  const thirdSubjects = baseSubjects
    .map((subject, index) => ({ name: `subj${thirdSetStart + index}`, placeholder: subject.placeholder }))
    .filter(s => !skippedByExam.shash[s.name]);


  // const handleChange = async (e) => {
  //   const { name, value, type, files } = e.target;
  //   if (type === 'file') {
  //     const file = files[0];

  //     // Check if file is selected
  //     if (file) {
  //       // Log the original file size and type
  //       console.log('Original file size:', file.size / 1024 / 1024, 'MB');
  //       console.log('Original file type:', file.type);
  //       console.log('file--->:', file);

  //       // Compress the image before setting it in formData
  //       try {
  //         const options = {
  //           maxSizeMB: 1, // Set the max file size
  //           maxWidthOrHeight: 1024, // Set the max width or height
  //           useWebWorker: true, // Use web worker for compression
  //         };
  //         const compressedFile = await imageCompression(file, options);

  //         // Log the compressed file size and type
  //         console.log('Compressed file size:', compressedFile.size / 1024 / 1024, 'MB');

  //         // Create a new File with the original name and MIME type
  //         const fileName = `${Date.now()}.${file.name.split('.').pop()}`; // Generate unique file name
  //         const finalFile = new File([compressedFile], fileName, { type: compressedFile.type });

  //         // Set the compressed file in the formData
  //         setFormData({ ...formData, [name]: finalFile });
  //       } catch (error) {
  //         console.error('Error while compressing image:', error);
  //       }
  //     }
  //   } else {
  //     setFormData({ ...formData, [name]: value });
  //   }
  // };

  // handler
  const handleChange = async (e) => {
    const { name, value, type, files } = e.target;

    // ðŸ”¹ Non-file fields
    if (type !== "file") {
      setFormData(prev => ({ ...prev, [name]: value }));
      return;
    }

    // ðŸ”¹ File fields
    // If user cancels dialog or clears input
    if (!files || files.length === 0) {
      setPreviewImage(null)
      formData.std_picture = prevImg
      return;
    }

    const file = files[0];

    // Extra safety
    if (!file) {
      return;
    }

    // Extra safety: block anything that isn't an image (covers drag/drop or spoofed extensions)
    if (!file.type || !file.type.startsWith("image/")) {
      alert("Only image files are allowed.");
      e.target.value = ""; // clear invalid selection
      return;
    }

    setPreviewImage(URL.createObjectURL(file));

    // Optional: allow-list specific types (tighten if needed)
    const allowed = new Set([
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "image/heic",
      "image/heif",
      "image/bmp",
      "image/svg+xml" // remove if you don't want SVGs
    ]);
    if (!allowed.has(file.type)) {
      alert("This image format is not supported.");
      e.target.value = "";
      return;
    }

    try {
      // Optional pre-check: skip compression for tiny files (<300KB)
      const shouldCompress = file.size > 300 * 1024;

      const options = {
        maxSizeMB: 1,               // target size
        maxWidthOrHeight: 1024,     // target dimensions
        useWebWorker: true,
      };

      const processed = shouldCompress
        ? await imageCompression(file, options)
        : file;

      // Keep original extension; generate unique name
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
    // Append other form fields
    Object.entries(formData).forEach(([key, value]) => {
      if (value !== null) {
        formDataToSend.append(key, value);
      }
    });

    // Send FormData including the file
    try {
      const response = await fetch('/portal/api/morn_stds', {
        method: 'PUT',
        headers: getAuthHeadersFormData(),
        body: formDataToSend
      });

      if (response.ok) {
        const result = await response.json();
        setPopupMessage('Form submitted successfully!');
        setPopupType('success');
        setPopupVisible(true);
        setTimeout(() => {
          setPopupVisible(false);
          router.back();
        }, 2000);
      } else {
        throw new Error('Failed to submit form');
      }
    } catch (error) {
      setPopupMessage(error.message);
      setPopupType('error');
      setPopupVisible(true);
      setTimeout(() => {
        setPopupVisible(false);
      }, 3000);
    }
  };

  const handleSubjectDetailsSubmit = async (e) => {
    e.preventDefault();

    let subjectData = {
      roll_number: formData.roll_number, // Assuming roll_number is part of formData
      std_class: formData.std_class, // Assuming roll_number is part of formData
    };

    [...subjects, ...secondSubjects, ...thirdSubjects].forEach(subject => {
      subjectData[subject.name] = formData[subject.name];
    });

    try {
      const response = await fetch('/portal/api/morn_stds_table', {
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
          setTimeout(() => {
            setPopupVisible(false);
            router.back();
          }, 2000);
        }
      } else {
        throw new Error('Failed to submit form');
      }
    } catch (error) {
      setPopupMessage(error.message);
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

  return (
    <SessionGuard userRoll={ShowMornPageTo}>
      {popupVisible && (
        <div className={styles.popupOverlay}>
          <div className={`${styles.popupBox} ${popupType === 'error' ? styles.errorBox : styles.successBox}`}>
            <div className={styles.popupIcon}>
              {popupType === 'success' ? 'OK' : 'X'}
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
            <a href="/portal/MorningStudents" className={styles.breadcrumbLink}>Morning Students</a>
            <span className={styles.breadcrumbSeparator}>/</span>
            <span className={styles.breadcrumbCurrent}>Edit Student</span>
          </div>

          <div className={styles.headerContent}>
            <div className={styles.headerText}>
              <h1 className={styles.heading}>Edit Morning Student</h1>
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
                <label htmlFor="roll_number" className={styles.inputLabel}>Roll Number</label>
                <input type="text" className={styles.inputField} name="roll_number" value={formData.roll_number} onChange={handleChange} disabled />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_name" className={styles.inputLabel}>Student Name</label>
                <input type="text" className={styles.inputField} placeholder="Enter student name" name="std_name" value={formData.std_name} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_fname" className={styles.inputLabel}>Father Name</label>
                <input type="text" className={styles.inputField} placeholder="Enter father name" name="std_fname" value={formData.std_fname} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_fphone" className={styles.inputLabel}>Phone Number</label>
                <input type="text" className={styles.inputField} placeholder="Enter phone number" name="std_fphone" value={formData.std_fphone} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_class" className={styles.inputLabel}>Student Class</label>
                <input type="text" className={styles.inputField} name="std_class" value={formData.std_class} onChange={handleChange} disabled />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_age" className={styles.inputLabel}>Student Age</label>
                <select className={`${styles.inputField} ${styles.selectField}`} name="std_age" value={formData.std_age} onChange={handleChange}>
                  <option value="">Select Age</option>
                  {[...Array(50).keys()].map((i) => (
                    <option key={i + 1} value={i + 1}>{i + 1}</option>
                  ))}
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_resident" className={styles.inputLabel}>Resident Status</label>
                <select className={`${styles.inputField} ${styles.selectField}`} name="std_resident" value={formData.std_resident} onChange={handleChange}>
                  <option value="">Select Status</option>
                  <option value="Resident">Resident</option>
                  <option value="Non-Resident">Non-Resident</option>
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_fcnic" className={styles.inputLabel}>Father's CNIC</label>
                <input type="text" className={styles.inputField} placeholder="42101-1234567-1" name="std_fcnic" value={formData.std_fcnic} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_foccupation" className={styles.inputLabel}>Father Occupation</label>
                <input type="text" className={styles.inputField} placeholder="Enter occupation" name="std_foccupation" value={formData.std_foccupation} onChange={handleChange} />
              </div>

              <div className={`${styles.inputGroup} ${styles.formGridHalf}`}>
                <label htmlFor="std_fcurrentaddress" className={styles.inputLabel}>Current Address</label>
                <input type="text" className={styles.inputField} placeholder="Enter house address" name="std_fcurrentaddress" value={formData.std_fcurrentaddress} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_tutorname" className={styles.inputLabel}>Name of Tutor</label>
                <input type="text" className={styles.inputField} placeholder="Enter tutor name" name="std_tutorname" value={formData.std_tutorname} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label htmlFor="std_sponser" className={styles.inputLabel}>Name of Sponsor</label>
                <input type="text" className={styles.inputField} placeholder="Enter sponsor name" name="std_sponser" value={formData.std_sponser} onChange={handleChange} />
              </div>

              <div className={`${styles.inputGroup} ${styles.formGridHalf}`}>
                <label htmlFor="std_tutorfeedback" className={styles.inputLabel}>Tutor Feedback</label>
                <textarea className={`${styles.inputField} ${styles.textareaField}`} name="std_tutorfeedback" value={formData.std_tutorfeedback} onChange={handleChange} lang="ur" />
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
              Update Student Details
            </button>
          </div>
        </form>

        <form className={styles.formContainer} onSubmit={handleSubjectDetailsSubmit}>
          {/* یک ماہی — Monthly */}
          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <div className={`${styles.sectionIcon} ${styles.fatherIcon}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
              </div>
              <div>
                <h2 className={styles.sectionTitle}>یک ماہی — Monthly ({student.std_class})</h2>
                <p className={styles.sectionSubtitle}>Monthly subject marks</p>
              </div>
            </div>
            <div className={styles.formGrid}>
              {subjects.map((subject) => (
                <div className={styles.inputGroup} key={subject.name}>
                  <label htmlFor={subject.name} className={`${styles.inputLabel} ${styles.subjectLabel}`}>{subject.placeholder}</label>
                  <input type="number" min="0" max="100" placeholder="0–100" className={`${styles.inputField} ${styles.subjectInput}`} name={subject.name} value={formData[subject.name] || ''} onChange={handleChange} />
                </div>
              ))}
            </div>
          </div>

          {/* سہ ماہی — First Term */}
          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <div className={`${styles.sectionIcon} ${styles.fatherIcon}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
              </div>
              <div>
                <h2 className={styles.sectionTitle}>سہ ماہی — First Term ({student.std_class})</h2>
                <p className={styles.sectionSubtitle}>First term subject marks</p>
              </div>
            </div>
            <div className={styles.formGrid}>
              {secondSubjects.map((subject) => (
                <div className={styles.inputGroup} key={subject.name}>
                  <label htmlFor={subject.name} className={`${styles.inputLabel} ${styles.subjectLabel}`}>{subject.placeholder}</label>
                  <input type="number" min="0" max="100" placeholder="0–100" className={`${styles.inputField} ${styles.subjectInput}`} name={subject.name} value={formData[subject.name] || ''} onChange={handleChange} />
                </div>
              ))}
            </div>
          </div>

          {/* ششماہی — Second Term */}
          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <div className={`${styles.sectionIcon} ${styles.fatherIcon}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
              </div>
              <div>
                <h2 className={styles.sectionTitle}>ششماہی — Second Term ({student.std_class})</h2>
                <p className={styles.sectionSubtitle}>Second term subject marks</p>
              </div>
            </div>
            <div className={styles.formGrid}>
              {thirdSubjects.map((subject) => (
                <div className={styles.inputGroup} key={subject.name}>
                  <label htmlFor={subject.name} className={`${styles.inputLabel} ${styles.subjectLabel}`}>{subject.placeholder}</label>
                  <input type="number" min="0" max="100" placeholder="0–100" className={`${styles.inputField} ${styles.subjectInput}`} name={subject.name} value={formData[subject.name] || ''} onChange={handleChange} />
                </div>
              ))}
            </div>
          </div>

          <div className={styles.formActions}>
            <button type="submit" className={styles.submitButton}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                <polyline points="17 21 17 13 7 13 7 21" />
                <polyline points="7 3 7 8 15 8" />
              </svg>
              Update Subject Marks
            </button>
          </div>
        </form>
      </div>
    </SessionGuard>
  );
}
