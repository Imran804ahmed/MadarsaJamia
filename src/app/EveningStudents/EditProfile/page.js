'use client';
import styles from './EditFroms.module.css';
import { useState, useEffect } from 'react';
// import { useParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import imageCompression from 'browser-image-compression'; // Import the library
import SessionGuard from '../../components/SessionGuard';
import { ShowEvennPageTo } from '../../utils/constants';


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
  console.log("id---->", id);

  const [previewImage, setPreviewImage] = useState(null);
  const [popupVisible, setPopupVisible] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const [popupType, setPopupType] = useState('success'); // 'success' | 'error'

  const [formType, setFormType] = useState('Nazra'); // Default form type
  const [formData, setFormData] = useState({
    std_name: "",
    std_fname: "",
    std_fphone: '',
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
    std_subj1: "",
    std_subj2: '',
    std_subj3: '',
    std_subj4: "",
    std_subj5: '',
    std_subj6: '',
    std_subj7: '',
    std_subj8: '',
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

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await fetch('/portal/api/even_stds');
        const response = await data.json();
        setStudents(response.data);

        const foundStudent = response.data.find(s => String(s.roll_number) === String(id));
        setStudent(foundStudent);
        console.log("foundStudent--->", foundStudent)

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
            const data = await fetch(`/portal/api/even_stds_table?std_class=${foundStudent.std_class}&roll_number=${foundStudent.roll_number}`);
            const response = await data.json();
            console.log('response.data-4545---->', response.data);
            const foundStudentmarks = response.data;
            console.log('foundStudentmarks----->', foundStudentmarks);
            if (foundStudentmarks) {
              setFormData({
                roll_number: foundStudent.roll_number,
                std_name: foundStudent.std_name || '',
                std_fname: foundStudent.std_fname || '',
                std_fphone: foundStudent.std_fphone || '',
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

                subj1: foundStudentmarks.subj1 || '',
                subj2: foundStudentmarks.subj2 || '',
                subj3: foundStudentmarks.subj3 || '',
                subj4: foundStudentmarks.subj4 || '',
                subj5: foundStudentmarks.subj5 || '',
                subj6: foundStudentmarks.subj6 || '',
                subj7: foundStudentmarks.subj7 || '',
                subj8: foundStudentmarks.subj8 || '',
              });
              console.log("data set---->")
            }
            else {
              console.log("data not set---->")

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

  const classSubjects = {
    Oula: [
      { name: "subj1", placeholder: "Irshad-us-Sarf / ارشاد الصرف" },
      { name: "subj2", placeholder: "Jamal-ul-Quran / جمال القرآن" },
      { name: "subj3", placeholder: "Tamreen-un-Nahw / تمرین النحو" },
      { name: "subj4", placeholder: "Iqna-ud-Dameer / اقناع الضمیر" },
      { name: "subj5", placeholder: "Tamreen-us-Sarf / تمرین الصرف" },
      { name: "subj6", placeholder: "Al-Fiqh-ul-Muyassar / الفقہ المیسر" },
      { name: "subj7", placeholder: "At-Tariqat-ul-Asriyyah / الطریقۃ العصریہ" }
    ],
    Sania: [
      { name: "subj1", placeholder: "Tafseer-ul-Quran / تفسیر القرآن" },
      { name: "subj2", placeholder: "Quduri Awwal / قدوری اول" },
      { name: "subj3", placeholder: "Fawaid-e-Makkiyah / Tajweed / Imla / Khushkhatti / فوائد مکیہ / تجوید / املا / خوشخطی" },
      { name: "subj4", placeholder: "Ilm-us-Sighah / علم الصیغہ" },
      { name: "subj5", placeholder: "Hidayat-un-Nahw / ھدایۃ النحو" },
      { name: "subj6", placeholder: "Taisir-ul-Mantiq / تیسیر المنطق" },
      { name: "subj7", placeholder: "Al-Qiraat-ur-Rashidah / Muallim-ul-Insha / لقراءۃ الراشدہ / معلم الانشاء" },
    ],
    Salisa: [
      { name: "subj1", placeholder: "Kafiya / کافیہ" },
      { name: "subj2", placeholder: "Quduri Sani / قدوری ثانی" },
      { name: "subj3", placeholder: "Usul-ush-Shashi / اصول الشاشی" },
      { name: "subj4", placeholder: "Tafseer-ul-Quran / تفسیر القرآن" },
      { name: "subj5", placeholder: "Nafhat-ul-Arab / نفحۃ العرب" },
      { name: "subj6", placeholder: "Sharh-ut-Tahzeeb / شرح التہذیب" },
      { name: "subj7", placeholder: "Sharh-e-Mi’at-e-Abd-ur-Rasool / شرح مائۃ عبد الرسول" }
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
      { name: "subj2", placeholder: "Hidayah Jild Awwal / ھدایہ جلد اول" },
      { name: "subj3", placeholder: "Mukhtasar-ul-Maani Awwal / مختصر المعانی اول" },
      { name: "subj4", placeholder: "Diwan-e-Mutanabbi / دیوان متنبی" },
      { name: "subj5", placeholder: "Mukhtasar-ul-Maani Sani / مختصر المعانی ثانی" },
      { name: "subj6", placeholder: "Mueen-ul-Falsafa / معین الفلسفہ" },
      { name: "subj7", placeholder: "Hasami / حسامی" }
    ],
    Sadisa: [
      { name: "subj1", placeholder: "Al-Fauz-ul-Kabeer / Siraji / الفوز الکبیر / سراجی" },
      { name: "subj2", placeholder: "Tauzeeh / توضیح" },
      { name: "subj3", placeholder: "Hidayah Jild Sani / ھدایہ جلد ثانی" },
      { name: "subj4", placeholder: "Jalalain Jild Awwal / جلالین جلد اول" },
      { name: "subj5", placeholder: "Jalalain Jild Sani / جلالین جلد ثانی" },
      { name: "subj6", placeholder: "Sharh-ul-Aqaid wa Fahm-e-Falakiyaat / شرح العقائد و فہم فلکیات" },
      { name: "subj7", placeholder: "Diwan-e-Hamasah / دیوان حماسہ" }
    ],
    Sabia: [
      { name: "subj1", placeholder: "Tafseer Baidawi / تفسیر بیضاوی" },
      { name: "subj2", placeholder: "Hidayah Jild Suwwam / ھدایہ جلد سوم" },
      { name: "subj3", placeholder: "Mishkat Jild Duwam / مشکوۃ جلد دوم" },
      { name: "subj4", placeholder: "Al-Tibyan / Aaina-e-Qadiyaniyat / التبیان / آئینہ قادیانیت" },
      { name: "subj5", placeholder: "Nukhbat-ul-Fikr / Taisir Mustalah-ul-Hadith / نخبۃالفکر / تیسیر مصطلح الحدیث" },
      { name: "subj6", placeholder: "Mishkat Jild Awwal / مشکوۃ جلد اول" },
      { name: "subj7", placeholder: "Hidayah Jild Chaharam / ھدایہ جلد چہارم" },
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

  const subjects = classSubjects[student.std_class] || [];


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

    // 🔹 Non-file fields
    if (type !== "file") {
      setFormData(prev => ({ ...prev, [name]: value }));
      return;
    }

    // 🔹 File fields
    // If user cancels dialog or clears input
    if (!files || files.length === 0) {
      console.log("User cancelled file selection or cleared the file input");
      setPreviewImage(null)
      console.log("formData.std_picture1---->", formData.std_picture)
      formData.std_picture = prevImg
      console.log("formData.std_picture2---->", formData.std_picture)
      return;
    }

    const file = files[0];

    // Extra safety
    if (!file) {
      console.log("No file selected");
      return;
    }

    // Extra safety: block anything that isn't an image (covers drag/drop or spoofed extensions)
    if (!file.type || !file.type.startsWith("image/")) {
      alert("Only image files are allowed.");
      e.target.value = ""; // clear invalid selection
      return;
    }

    console.log("URL.createObjectURL(file)--->", URL.createObjectURL(file));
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

    console.log("Original size:", (file.size / 1024 / 1024).toFixed(2), "MB");
    console.log("Original type:", file.type);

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

      console.log(
        "Final size:",
        (processed.size / 1024 / 1024).toFixed(2),
        "MB"
      );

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

    // Log the entire formData to check if 'std_picture' is included
    console.log("Form Data Before Submit:", formData);

    const formDataToSend = new FormData();
    // Append other form fields
    Object.entries(formData).forEach(([key, value]) => {
      if (value !== null) {
        formDataToSend.append(key, value);
      }
    });

    // Log the formDataToSend to ensure it's correct
    console.log("FormData to Send:", formDataToSend);

    // Send FormData including the file
    try {
      const response = await fetch('/portal/api/even_stds', {
        method: 'PUT',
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

    // Log all subject data
    let subjectData = {
      roll_number: formData.roll_number, // Assuming roll_number is part of formData
      std_class: formData.std_class, // Assuming roll_number is part of formData
    };

    // Loop through the subjects and add each subject's name and score to the subjectData object
    subjects.forEach(subject => {
      subjectData[subject.name] = formData[subject.name]; // Convert the value to a number
    });

    console.log("Subject Data:", JSON.stringify(subjectData));
    console.log("Subject Data without JSON:", subjectData);


    try {
      const response = await fetch('/portal/api/even_stds_table', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(subjectData),
      });

      if (response.ok) {
        const result = await response.json();
        console.log("result--->", result)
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


  return (
    <SessionGuard
      userRoll={ShowEvennPageTo}
    >
      <Suspense >
        {/* Custom Popup */}
        {popupVisible && (
          <div className={styles.popupOverlay}>
            <div className={`${styles.popupBox} ${popupType === 'error' ? styles.errorBox : styles.successBox}`}>
              {popupType === 'success' && <div className={styles.icon}>✅</div>}
              {popupType === 'error' && <div className={styles.icon}>❌</div>}
              <p>{popupMessage}</p>
            </div>
          </div>
        )}
        <h1 className={styles.heading}>{'Edit Student Profile'}</h1>

        <form className={styles.container}>

          {/* <div style={{ display: "flex", alignItems: 'flex-end' }}> */}

          {/* <div style={{ display: "flex", alignItems: 'flex-end' }}>
          <div style={{ width: '100%',   display: "flex",alignItems: 'flex-end', justifyContent:'space-between' }}>

            <h2 className={styles.sectionTitle}>Student Personal Details</h2>
          <button  type="submit" className={styles.submitButton} onClick={handleStudentDetailsSubmit}>Update Student Details</button>
          </div>

          <img
            src={
              previewImage
                ? previewImage
                : formData.stdpicture
                  ? `/portal${formData.stdpicture}`
                  : 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSAfx2vNtYzU3olCPcwiDoejPcys0ZO5kGxxs0UD6xsaV3MpdUATBQLbmfPCl9KBdUIvzE&usqp=CAU'
            }
            alt="Preview"
            style={{
              width: 120,
              height: 130,
              objectFit: 'cover',
              border: '3px solid #2980b9',
              borderRadius: '10px',
              marginLeft: 10
            }}
          />
        </div> */}
          <div style={{ display: 'flex', width: '100%', alignItems: 'flex-end' }}>

            <div className={styles.hdWithbtn}>
              <h2 className={styles.sectionTitleTop}>Student Details</h2>
              <div className={styles.stdDetailsbtn}>
                <button type="submit" className={styles.submitButton} onClick={handleStudentDetailsSubmit}>Update Student Details</button>
              </div>

            </div>
            <img
              src={
                previewImage
                  ? previewImage
                  : formData.stdpicture
                    ? `/portal${formData.stdpicture}`
                    : 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSAfx2vNtYzU3olCPcwiDoejPcys0ZO5kGxxs0UD6xsaV3MpdUATBQLbmfPCl9KBdUIvzE&usqp=CAU'
              }
              alt="Preview"
              style={{
                width: 120,
                height: 130,
                objectFit: 'cover',
                border: '3px solid #2980b9',
                borderRadius: '10px',
                marginLeft: 10
              }}
            />
          </div>

          <div className={styles.formGrid}>

            <div className={styles.DevInputField}>
              <label htmlFor="roll_number" className={styles.InputLabel}>Student Roll Number:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Student Roll Number"
                name="roll_number"
                value={formData.roll_number}
                onChange={handleChange}
                disabled
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="std_name" className={styles.InputLabel}>Student Name:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Student Name"
                name="std_name"
                value={formData.std_name}
                onChange={handleChange}
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="std_fname" className={styles.InputLabel}>Student Father Name:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Student Father Name"
                name="std_fname"
                value={formData.std_fname}
                onChange={handleChange}
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="std_fphone" className={styles.InputLabel}>Phone Number:</label>
              <input
                type="number"
                className={styles.InputField}
                placeholder="Phone Number"
                name="std_fphone"
                value={formData.std_fphone}
                onChange={handleChange}
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="std_class" className={styles.InputLabel}>Student Class:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Student Class"
                name="std_class"
                value={formData.std_class}
                onChange={handleChange}
                disabled
              />
            </div>

            {/* <div className={styles.DevInputField}>
            <label htmlFor="std_age" className={styles.InputLabel}>Student Age:</label>
            <input
              type="text"
              className={styles.InputField}
              placeholder="Student Age"
              name="std_age"
              value={formData.std_age}
              onChange={handleChange}
            />
          </div> */}

            <div className={styles.DevInputField}>
              <label htmlFor="std_age" className={styles.InputLabel}>
                Student Age:
              </label>
              <select
                className={styles.InputField}
                name="std_age"
                value={formData.std_age}
                onChange={handleChange}
              >
                <option value=" ">Select</option>

                {/* Generate numbers 0 to 30 */}
                {[...Array(50).keys()].map((i) => (
                  <option key={i + 1} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="std_resident" className={styles.InputLabel}>Resident Status:</label>
              <select
                className={styles.InputField}
                name="std_resident"
                value={formData.std_resident}
                onChange={handleChange}
              >
                <option value=" ">Select</option>
                <option value="Resident">Resident</option>
                <option value="Non-Resident">Non-Resident</option>
              </select>
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="std_fcnic" className={styles.InputLabel}>Father's CNIC:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="(e.g. 42101-1234567-1)"
                name="std_fcnic"
                value={formData.std_fcnic}
                onChange={handleChange}
              />
            </div>


            <div className={styles.DevInputField}>
              <label htmlFor="std_foccupation" className={styles.InputLabel}>Father Occupation:</label>
              <input
                type="text"
                placeholder="Father Occupation"
                className={styles.InputField}
                name="std_foccupation"
                value={formData.std_foccupation}
                onChange={handleChange}
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="std_fcurrentaddress" className={styles.InputLabel}>Current House Address:</label>
              <input
                type="text"
                placeholder="Current House Address"
                className={styles.InputField}
                name="std_fcurrentaddress"
                value={formData.std_fcurrentaddress}
                onChange={handleChange}
              />
            </div>


            <div className={styles.DevInputField}>
              <label htmlFor="std_tutorname" className={styles.InputLabel}>Name of Tutor:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Name of Tutor"
                name="std_tutorname"
                value={formData.std_tutorname}
                onChange={handleChange}
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="std_sponser" className={styles.InputLabel}>Name of Sponsor:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Name of Sponsor"
                name="std_sponser"
                value={formData.std_sponser}
                onChange={handleChange}
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="std_tutorfeedback" className={styles.InputLabel}>
                Tutor Feedback:
              </label>

              <textarea
                className={styles.InputField}
                // placeholder="Tutor Feedback"
                name="std_tutorfeedback"
                value={formData.std_tutorfeedback}
                style={{
                  textAlign: 'right',
                  // direction: 'rtl', // Right-to-left alignment for Urdu text
                  // height: '100px',  // Set height for bigger comment box
                  width: '100%',    // Make the text area full-width
                  padding: '5px',  // Add padding inside the textarea
                  border: '1px solid #ccc',  // Border style
                  borderRadius: '5px',  // Rounded corners
                  fontFamily: 'Arial, sans-serif'  // Font style
                }}
                onChange={handleChange}
                lang="ur"
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="std_picture" className={styles.InputLabel}>Upload Profile Picture:</label>
              <input
                type="file"
                className={styles.InputField}
                name="std_picture"  // Ensure this matches the key in formData
                onChange={handleChange}
              />
            </div>
          </div>


          <div className={styles.hdWithbtn2}>
            <h2 className={styles.sectionTitleTop}>{`Educational Details` + ' ' + '(' + student.std_class + ')'}</h2>
            {/* <h2 className={styles.sectionTitleTop}>Student Details</h2> */}
            <div className={styles.stdDetailsbtn}>
              <button type="submit" className={styles.submitButton} onClick={handleSubjectDetailsSubmit}>Update Subject Details</button>
            </div>
          </div>

          <div className={styles.formGrid}>
            {subjects.map((subject, index) => (
              <div className={styles.DevInputField}>
                <label htmlFor="std_picture" className={styles.InputLabel}>{`${subject.placeholder}:`}</label>
                <input
                  key={index}
                  type="text"
                  placeholder={subject.placeholder}
                  className={styles.InputField}
                  name={subject.name}
                  value={formData[subject.name]}
                  onChange={handleChange}
                />
              </div>
            ))}
          </div>
        </form>
      </Suspense>
    </SessionGuard>
  );
}
