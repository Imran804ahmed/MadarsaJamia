'use client';
import styles from './EditFroms.module.css';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react'
import imageCompression from 'browser-image-compression'; // Import the library
import SessionGuard from '../../components/SessionGuard';
import CustomDropdown from '../../components/CustomDropdown';
import { ShowHifzPageTo } from '../../utils/constants';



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
  // const email = searchParams.get('email');

  // const { name, email } = router.query || {}; // Use an empty object as fallback

  // // Now you can use 'name' and 'email' safely
  console.log('std_Id--->', std_Id);
  // const { name, email } = router.query; // Access query parameters
  // const { user_id } = useParams();
  //  const { id } = router.query;
  const user_id = std_Id
  // console.log("id-----EditProfile---->", user_id)

  const [popupVisible, setPopupVisible] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const [popupType, setPopupType] = useState('success'); // 'success' | 'error'
  const [prevImg, setPrevImg] = useState(null); // 'success' | 'error'

  const [formType, setFormType] = useState('Nazra'); // Default form type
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
    std_puntualstatus: "",
    std_condofoutfit: "",
    std_tutorfeedback: "",
    std_supervisorfeedback: "",
    std_picture: "",
    stdpicture: ""
  });

  const [students, setStudents] = useState([]);
  const [student, setStudent] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await fetch('/portal/api/users');
        const response = await data.json();
        setStudents(response.data);

        const foundStudent = response.data.find(s => String(s.roll_number) === String(user_id));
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
            std_puntualstatus: foundStudent.std_puntualstatus || '',
            std_condofoutfit: foundStudent.std_condofoutfit || '',
            std_tutorfeedback: foundStudent.std_tutorfeedback || '',
            std_supervisorfeedback: foundStudent.std_supervisorfeedback || '',
            stdpicture: foundStudent.std_picture || ''

          });
          setPrevImg(foundStudent.std_picture)
        }

      } catch (error) {
        console.log(error);
      }
    };

    fetchData();
  }, [user_id]);


  if (!student) return <div>Loading student info...</div>;


  // handler
  const handleChange = async (e) => {
    const { name, value, type, files } = e.target;

    // 🔹 Non-file fields (for Surah dropdown)
    if (type !== "file") {
      setFormData(prev => ({ ...prev, [name]: value }));
      return;
    }

    // 🔹 File fields (your existing code for handling file inputs)
    if (!files || files.length === 0) {
      console.log("User cancelled file selection or cleared the file input");
      setPreviewImage(null);
      formData.std_picture = prevImg;
      return;
    }

    const file = files[0];

    // Extra safety for files
    if (!file) {
      console.log("No file selected");
      return;
    }

    if (!file.type || !file.type.startsWith("image/")) {
      alert("Only image files are allowed.");
      e.target.value = "";
      return;
    }

    setPreviewImage(URL.createObjectURL(file));

    const allowed = new Set([
      "image/jpeg", "image/png", "image/webp", "image/gif", "image/heic",
      "image/heif", "image/bmp", "image/svg+xml"
    ]);
    if (!allowed.has(file.type)) {
      alert("This image format is not supported.");
      e.target.value = "";
      return;
    }

    console.log("Original size:", (file.size / 1024 / 1024).toFixed(2), "MB");

    try {
      const shouldCompress = file.size > 300 * 1024;
      const options = {
        maxSizeMB: 1,
        maxWidthOrHeight: 1024,
        useWebWorker: true,
      };

      const processed = shouldCompress ? await imageCompression(file, options) : file;

      console.log("Final size:", (processed.size / 1024 / 1024).toFixed(2), "MB");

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

    // Create FormData to send data including files
    const formDataToSend = new FormData();

    console.log("Form Data Before Submit:", formData);
    // Append all form data to FormData
    for (let key in formData) {
      if (formData[key] instanceof File) {
        formDataToSend.append(key, formData[key], formData[key].name);
      } else {
        formDataToSend.append(key, formData[key]);
      }
    }
    console.log("Form Data Before Submit:", formDataToSend);

    // Submit the form data to the backend
    try {
      const response = await fetch('/portal/api/users', {
        method: 'PUT',
        body: formDataToSend,
      });

      if (!response.ok) {
        throw new Error('Network response was not ok');
      }

      const result = await response.json();
      console.log("result--->", result);

      if (result.success) {
        setPopupMessage('Form submitted successfully!');
        setPopupType('success');
        setPopupVisible(true);

        setTimeout(() => {
          setPopupVisible(false);
          router.back(); // go to previous page
        }, 3000);
      } else {
        throw new Error(result.message || 'Something went wrong while submitting the form');
      }

    } catch (error) {
      console.log("error-1-->", error);
      setPopupMessage(error.message || 'Failed to submit form');
      setPopupType('error');
      setPopupVisible(true);

      setTimeout(() => {
        setPopupVisible(false);
      }, 3000);
    }
  };

  // const surahNames = [
  //   "Al-Fatihah",
  //   "Al-Baqarah",
  //   "Al-Imran",
  //   "An-Nisa",
  //   "Al-Ma'idah",
  //   "Al-An'am",
  //   "Al-A'raf",
  //   "Al-Anfal",
  //   "At-Tawbah",
  //   "Yunus",
  //   "Hud",
  //   "Yusuf",
  //   "Ar-Ra'd",
  //   "Ibrahim",
  //   "Al-Hijr",
  //   "An-Nahl",
  //   "Al-Isra",
  //   "Al-Kahf",
  //   "Maryam",
  //   "Taha",
  //   "Al-Anbya",
  //   "Al-Hajj",
  //   "Al-Mu'minun",
  //   "An-Nur",
  //   "Al-Furqan",
  //   "Ash-Shu'ara",
  //   "An-Naml",
  //   "Al-Qasas",
  //   "Al-'Ankabut",
  //   "Ar-Rum",
  //   "Luqman",
  //   "As-Sajdah",
  //   "Al-Ahzab",
  //   "Saba",
  //   "Fatir",
  //   "Ya-Sin",
  //   "As-Saffat",
  //   "Sad",
  //   "Az-Zumar",
  //   "Ghafir",
  //   "Fussilat",
  //   "Ash-Shuraa",
  //   "Az-Zukhruf",
  //   "Ad-Dukhan",
  //   "Al-Jathiyah",
  //   "Al-Ahqaf",
  //   "Muhammad",
  //   "Al-Fath",
  //   "Al-Hujurat",
  //   "Qaf",
  //   "Adh-Dhariyat",
  //   "At-Tur",
  //   "An-Najm",
  //   "Al-Qamar",
  //   "Ar-Rahman",
  //   "Al-Waqi'ah",
  //   "Al-Hadid",
  //   "Al-Mujadila",
  //   "Al-Hashr",
  //   "Al-Mumtahanah",
  //   "As-Saf",
  //   "Al-Jumu'ah",
  //   "Al-Munafiqun",
  //   "At-Taghabun",
  //   "At-Talaq",
  //   "At-Tahrim",
  //   "Al-Mulk",
  //   "Al-Qalam",
  //   "Al-Haqqah",
  //   "Al-Ma'arij",
  //   "Nuh",
  //   "Al-Jinn",
  //   "Al-Muzzammil",
  //   "Al-Muddaththir",
  //   "Al-Qiyamah",
  //   "Al-Insan",
  //   "Al-Mursalat",
  //   "An-Naba",
  //   "An-Nazi'at",
  //   "'Abasa",
  //   "At-Takwir",
  //   "Al-Infitar",
  //   "Al-Mutaffifin",
  //   "Al-Inshiqaq",
  //   "Al-Buruj",
  //   "At-Tariq",
  //   "Al-A'la",
  //   "Al-Ghashiyah",
  //   "Al-Fajr",
  //   "Al-Balad",
  //   "Ash-Shams",
  //   "Al-Layl",
  //   "Ad-Duhaa",
  //   "Ash-Sharh",
  //   "At-Tin",
  //   "Al-'Alaq",
  //   "Al-Qadr",
  //   "Al-Bayyinah",
  //   "Az-Zalzalah",
  //   "Al-'Adiyat",
  //   "Al-Qari'ah",
  //   "At-Takathur",
  //   "Al-'Asr",
  //   "Al-Humazah",
  //   "Al-Fil",
  //   "Quraysh",
  //   "Al-Ma'un",
  //   "Al-Kawthar",
  //   "Al-Kafirun",
  //   "An-Nasr",
  //   "Al-Masad",
  //   "Al-Ikhlas",
  //   "Al-Falaq",
  //   "An-Nas"
  // ];

  const surahNames = [
    { name: "Al-Fatihah", ayat: 7 },
    { name: "Al-Baqarah", ayat: 286 },
    { name: "Al-Imran", ayat: 200 },
    { name: "An-Nisa", ayat: 176 },
    { name: "Al-Ma'idah", ayat: 120 },
    { name: "Al-An'am", ayat: 165 },
    { name: "Al-A'raf", ayat: 206 },
    { name: "Al-Anfal", ayat: 75 },
    { name: "At-Tawbah", ayat: 129 },
    { name: "Yunus", ayat: 109 },
    { name: "Hud", ayat: 123 },
    { name: "Yusuf", ayat: 111 },
    { name: "Ar-Ra'd", ayat: 43 },
    { name: "Ibrahim", ayat: 52 },
    { name: "Al-Hijr", ayat: 99 },
    { name: "An-Nahl", ayat: 128 },
    { name: "Al-Isra", ayat: 111 },
    { name: "Al-Kahf", ayat: 110 },
    { name: "Maryam", ayat: 98 },
    { name: "Taha", ayat: 135 },
    { name: "Al-Anbya", ayat: 112 },
    { name: "Al-Hajj", ayat: 78 },
    { name: "Al-Mu'minun", ayat: 118 },
    { name: "An-Nur", ayat: 64 },
    { name: "Al-Furqan", ayat: 77 },
    { name: "Ash-Shu'ara", ayat: 227 },
    { name: "An-Naml", ayat: 93 },
    { name: "Al-Qasas", ayat: 88 },
    { name: "Al-'Ankabut", ayat: 69 },
    { name: "Ar-Rum", ayat: 60 },
    { name: "Luqman", ayat: 34 },
    { name: "As-Sajdah", ayat: 30 },
    { name: "Al-Ahzab", ayat: 73 },
    { name: "Saba", ayat: 54 },
    { name: "Fatir", ayat: 45 },
    { name: "Ya-Sin", ayat: 83 },
    { name: "As-Saffat", ayat: 182 },
    { name: "Sad", ayat: 88 },
    { name: "Az-Zumar", ayat: 75 },
    { name: "Ghafir", ayat: 85 },
    { name: "Fussilat", ayat: 54 },
    { name: "Ash-Shuraa", ayat: 53 },
    { name: "Az-Zukhruf", ayat: 89 },
    { name: "Ad-Dukhan", ayat: 59 },
    { name: "Al-Jathiyah", ayat: 37 },
    { name: "Al-Ahqaf", ayat: 35 },
    { name: "Muhammad", ayat: 38 },
    { name: "Al-Fath", ayat: 29 },
    { name: "Al-Hujurat", ayat: 18 },
    { name: "Qaf", ayat: 45 },
    { name: "Adh-Dhariyat", ayat: 60 },
    { name: "At-Tur", ayat: 49 },
    { name: "An-Najm", ayat: 62 },
    { name: "Al-Qamar", ayat: 55 },
    { name: "Ar-Rahman", ayat: 78 },
    { name: "Al-Waqi'ah", ayat: 96 },
    { name: "Al-Hadid", ayat: 29 },
    { name: "Al-Mujadila", ayat: 22 },
    { name: "Al-Hashr", ayat: 24 },
    { name: "Al-Mumtahanah", ayat: 13 },
    { name: "As-Saf", ayat: 14 },
    { name: "Al-Jumu'ah", ayat: 11 },
    { name: "Al-Munafiqun", ayat: 11 },
    { name: "At-Taghabun", ayat: 18 },
    { name: "At-Talaq", ayat: 12 },
    { name: "At-Tahrim", ayat: 12 },
    { name: "Al-Mulk", ayat: 30 },
    { name: "Al-Qalam", ayat: 52 },
    { name: "Al-Haqqah", ayat: 52 },
    { name: "Al-Ma'arij", ayat: 44 },
    { name: "Nuh", ayat: 28 },
    { name: "Al-Jinn", ayat: 28 },
    { name: "Al-Muzzammil", ayat: 20 },
    { name: "Al-Muddaththir", ayat: 56 },
    { name: "Al-Qiyamah", ayat: 40 },
    { name: "Al-Insan", ayat: 31 },
    { name: "Al-Mursalat", ayat: 50 },
    { name: "An-Naba", ayat: 40 },
    { name: "An-Nazi'at", ayat: 46 },
    { name: "'Abasa", ayat: 42 },
    { name: "At-Takwir", ayat: 29 },
    { name: "Al-Infitar", ayat: 19 },
    { name: "Al-Mutaffifin", ayat: 36 },
    { name: "Al-Inshiqaq", ayat: 25 },
    { name: "Al-Buruj", ayat: 22 },
    { name: "At-Tariq", ayat: 17 },
    { name: "Al-A'la", ayat: 19 },
    { name: "Al-Ghashiyah", ayat: 26 },
    { name: "Al-Fajr", ayat: 30 },
    { name: "Al-Balad", ayat: 20 },
    { name: "Ash-Shams", ayat: 15 },
    { name: "Al-Layl", ayat: 21 },
    { name: "Ad-Duhaa", ayat: 11 },
    { name: "Ash-Sharh", ayat: 8 },
    { name: "At-Tin", ayat: 8 },
    { name: "Al-'Alaq", ayat: 19 },
    { name: "Al-Qadr", ayat: 5 },
    { name: "Al-Bayyinah", ayat: 8 },
    { name: "Az-Zalzalah", ayat: 8 },
    { name: "Al-'Adiyat", ayat: 11 },
    { name: "Al-Qari'ah", ayat: 11 },
    { name: "At-Takathur", ayat: 8 },
    { name: "Al-'Asr", ayat: 3 },
    { name: "Al-Humazah", ayat: 9 },
    { name: "Al-Fil", ayat: 5 },
    { name: "Quraysh", ayat: 4 },
    { name: "Al-Ma'un", ayat: 7 },
    { name: "Al-Kawthar", ayat: 3 },
    { name: "Al-Kafirun", ayat: 6 },
    { name: "An-Nasr", ayat: 3 },
    { name: "Al-Masad", ayat: 5 },
    { name: "Al-Ikhlas", ayat: 4 },
    { name: "Al-Falaq", ayat: 5 },
    { name: "An-Nas", ayat: 6 }
  ];

  return (
    <SessionGuard
      userRoll={ShowHifzPageTo}
    >


      <Suspense>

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
        <form className={styles.container} onSubmit={handleSubmit}>

          <div style={{ display: "flex", alignItems: 'flex-end' }}>
            <div style={{ width: '100%' }}>

              <h2 className={styles.sectionTitle}>Student Personal Details</h2>
            </div>

            <div style={{ position: 'relative', display: 'inline-block' }}>
              {/* Profile picture */}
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

              {/* Hidden file input */}
              <input
                type="file"
                id="fileInput"
                name="std_picture"
                accept="image/*"
                style={{ display: 'none' }} // Hides the input field
                onChange={handleChange} // Calls your handleChange function on file selection
              />

              {/* <input
                type="file"
                style={{ display: 'none' }} // Hides the input field
                name="std_picture"
                accept="image/*"
                onChange={handleChange}
              /> */}

              {/* Edit icon */}
              <div
                style={{
                  position: 'absolute',
                  top: 5,
                  right: 5,
                  backgroundColor: 'rgba(0, 0, 0, 0.5)',
                  borderRadius: '50%',
                  padding: '3px',
                  cursor: 'pointer',
                }}
                onClick={() => document.getElementById('fileInput').click()} // Triggers the file input
              >
                <i className="fa fa-pencil" style={{ color: 'white' }}> ✏️</i> {/* FontAwesome icon */}
              </div>
            </div>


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
                {[...Array(30).keys()].map((i) => (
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
              <label htmlFor="std_em_phone" className={styles.InputLabel}>Emergency Contact Number:</label>
              <input
                type="number"
                className={styles.InputField}
                placeholder="Emergency Contact Number"
                name="std_em_phone"
                value={formData.std_em_phone}
                onChange={handleChange}
              />
            </div>

            {/* <div className={styles.DevInputField}>
            <label htmlFor="std_class" className={styles.InputLabel}>Class:</label>
            <input
              type="text"
              className={styles.InputField}
              placeholder="Class"
              name="std_class"
              value={formData.std_class}
              onChange={handleChange}
            />
          </div> */}


            {/* <div className={styles.DevInputField}>
            <label htmlFor="std_age" className={styles.InputLabel}>Age:</label>
            <input
              type="text"
              className={styles.InputField}
              placeholder="Age"
              name="std_age"
              value={formData.std_age}
              onChange={handleChange}
            />
          </div> */}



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

            {/* <div className={styles.DevInputField}>
            <label htmlFor="std_tutorname" className={styles.InputLabel}>Name of Tutor:</label>
            <input
              type="text"
              className={styles.InputField}
              placeholder="Name of Tutor"
              name="std_tutorname"
              value={formData.std_tutorname}
              onChange={handleChange}
            />
          </div> */}

            <div className={styles.DevInputField}>
              <label htmlFor="std_tutorname" className={styles.InputLabel}>Name of Tutor:</label>
              <select
                className={styles.InputField}
                name="std_tutorname"
                value={formData.std_tutorname}
                onChange={handleChange}
              >
                <option value=" ">Select Name of Tutor</option>
                <option value="Qari Jabir">Qari Jabir</option>
                <option value="Qari Shahnawaz">Qari Shahnawaz</option>
              </select>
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


            {/* <div className={styles.DevInputField}>
              <label htmlFor="std_picture" className={styles.InputLabel}>Upload Profile Picture:</label>
              <input
                type="file"
                className={styles.InputField}
                name="std_picture"
                accept="image/*"
                onChange={handleChange}
              />

            </div> */}
          </div>

          <h2 className={styles.sectionTitle}>Student Educational Details</h2>
          <div className={styles.formGrid} style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>

            {/* <div className={styles.DevInputField}>
              <label htmlFor="std_flom" className={styles.InputLabel}>First Lesson of Month (Surah):</label>
              <select
                className={styles.InputField}
                name="std_flom"
                value={formData.std_flom}
                onChange={handleChange}
              >
                <option value=" ">Select</option>

                {surahNames.map((surah, index) => (
                  <option key={index} value={surah}>{surah}</option>
                ))}
              </select>
            </div> */}

            <div className={styles.DevInputField}>
              <label htmlFor="std_floj" className={styles.InputLabel}>
                First Lesson of Month (Juz):
              </label>
              <select
                className={styles.InputField}
                name="std_floj"
                value={formData.std_floj}
                onChange={handleChange}
              >
                <option value="0 ">Select</option>

                {/* Generate numbers 0 to 30 */}
                {[...Array(31).keys()].map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="std_flom" className={styles.InputLabel}>First Lesson of Month (Surah):</label>
              <CustomDropdown
                surahNames={surahNames}   // Pass Surah names array
                formData={formData.std_flom}       // Pass formData state
                handleChange={handleChange}
                fieldName="std_flom"  // Pass the field name dynamically // Pass handleChange function
              />
            </div>

            {/* <div className={styles.DevInputField}>
            <label htmlFor="std_flom" className={styles.InputLabel}>First Lesson of Month (Surah):</label>
            <input
              type="text"
              placeholder="First Lesson of Month (Surah)"
              className={styles.InputField}
              name="std_flom"
              value={formData.std_flom}
              onChange={handleChange}
            />
          </div> */}


            {/* <div className={styles.DevInputField}>
            <label htmlFor="std_floj" className={styles.InputLabel}>First Lesson of Month (Juz):</label>
            <input
              type="text"
              placeholder="Juz #"
              className={styles.InputField}
              name="std_floj"
              value={formData.std_floj}
              onChange={handleChange}
            />
          </div> */}


            <div className={styles.DevInputField}>
              <label htmlFor="std_flov" className={styles.InputLabel}>
                First Lesson of Month (Verse):
              </label>
              <select
                className={styles.InputField}
                name="std_flov"
                value={formData.std_flov}
                onChange={handleChange}
              >
                <option value="0">Select</option>

                {/* Generate numbers based on the selected Surah's Ayat */}
                {[...Array(surahNames.find(surah => surah.name === formData.std_flom)?.ayat || 0).keys()].map((i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </div>

            {/* <div className={styles.DevInputField}>
            <label htmlFor="std_flov" className={styles.InputLabel}>First Lesson of Month (Verse):</label>
            <input
              type="text"
              placeholder="Verse #"
              className={styles.InputField}
              name="std_flov"
              value={formData.std_flov}
              onChange={handleChange}
            />
          </div> */}

            {/* <br /> */}

            {/* <div className={styles.DevInputField}>
            <label htmlFor="std_llom" className={styles.InputLabel}>Last Lesson of Month (Surah):</label>
            <input
              type="text"
              placeholder="Last Lesson of Month (Surah)"
              className={styles.InputField}
              name="std_llom"
              value={formData.std_llom}
              onChange={handleChange}
            />
          </div> */}

            {/* <div className={styles.DevInputField}>
              <label htmlFor="std_llom" className={styles.InputLabel}>Last Lesson of Month (Surah):</label>
              <select
                className={styles.InputField}
                name="std_llom"
                value={formData.std_llom}
                onChange={handleChange}
              >
                <option value=" ">Select</option>

                {surahNames.map((surah, index) => (
                  <option key={index} value={surah}>{surah}</option>
                ))}
              </select>
            </div> */}

            <div className={styles.DevInputField}>
              <label htmlFor="std_lloj" className={styles.InputLabel}>
                Last Lesson of Month (Juz):
              </label>
              <select
                className={styles.InputField}
                name="std_lloj"
                value={formData.std_lloj}
                onChange={handleChange}
              >
                <option value="0 ">Select</option>

                {/* Generate numbers 0 to 30 */}
                {[...Array(31).keys()].map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>


            <div className={styles.DevInputField}>
              <label htmlFor="std_llom" className={styles.InputLabel}>Last Lesson of Month (Surah):</label>
              <CustomDropdown
                surahNames={surahNames}   // Pass Surah names array
                formData={formData.std_llom}       // Pass formData state
                handleChange={handleChange}
                fieldName="std_llom"  // Pass the field name dynamically // Pass handleChange function
              />
            </div>



            {/* <div className={styles.DevInputField}>
            <label htmlFor="std_lloj" className={styles.InputLabel}>Last Lesson of Month (Juz):</label>
            <input
              type="text"
              placeholder="Juz #"
              className={styles.InputField}
              name="std_lloj"
              value={formData.std_lloj}
              onChange={handleChange}
            />
          </div> */}




            {/* <div className={styles.DevInputField}>
            <label htmlFor="std_llov" className={styles.InputLabel}>Last Lesson of Month (Verse):</label>
            <input
              type="text"
              placeholder="Verse #"
              className={styles.InputField}
              name="std_llov"
              value={formData.std_llov}
              onChange={handleChange}
            />
          </div> */}
            {/* <br /> */}

            <div className={styles.DevInputField}>
              <label htmlFor="std_llov" className={styles.InputLabel}>
                Last Lesson of Month (Verse):
              </label>
              <select
                className={styles.InputField}
                name="std_llov"
                value={formData.std_llov}
                onChange={handleChange}
              >
                <option value="0 ">Select</option>

                {/* Generate numbers 0 to 30 */}
                {[...Array(surahNames.find(surah => surah.name === formData.std_llom)?.ayat || 0).keys()].map((i) => (
                  <option key={i} value={i + 1}>
                    {i + 1}
                  </option>
                ))}
              </select>
            </div>

            {/* <div className={styles.DevInputField}>
            <label htmlFor="std_llov" className={styles.InputLabel}>Total days of Education:</label>
            <input
              type="text"
              placeholder="Total days of Education"
              className={styles.InputField}
              name="std_daysofeducation"
              value={formData.std_daysofeducation}
              onChange={handleChange}
            />
          </div> */}



            <div className={styles.DevInputField}>
              <label htmlFor="std_daysofeducation" className={styles.InputLabel}>
                Total days of Education:
              </label>
              <select
                className={styles.InputField}
                name="std_daysofeducation"
                value={formData.std_daysofeducation}
                onChange={handleChange}
              >
                <option value="0 ">Select</option>

                {/* Generate numbers 0 to 30 */}
                {[...Array(31).keys()].map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>


            <div className={styles.DevInputField}>
              <label htmlFor="std_daysofleave" className={styles.InputLabel}>
                Total days of Leave:
              </label>
              <select
                className={styles.InputField}
                name="std_daysofleave"
                value={formData.std_daysofleave}
                onChange={handleChange}
              >
                <option value="0 ">Select</option>

                {/* Generate numbers 0 to 30 */}
                {[...Array(31).keys()].map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>


            <div className={styles.DevInputField}>
              <label htmlFor="std_dayofabsence" className={styles.InputLabel}>
                Total days of Absent:
              </label>
              <select
                className={styles.InputField}
                name="std_dayofabsence"
                value={formData.std_dayofabsence}
                onChange={handleChange}
              >
                <option value="0 ">Select</option>

                {/* Generate numbers 0 to 30 */}
                {[...Array(31).keys()].map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>



            <div className={styles.DevInputField}>
              <label htmlFor="std_absenceoflesson" className={styles.InputLabel}>
                Absence of Lesson:
              </label>
              <select
                className={styles.InputField}
                name="std_absenceoflesson"
                value={formData.std_absenceoflesson}
                onChange={handleChange}
              >
                <option value="0 ">Select</option>

                {/* Generate numbers 0 to 30 */}
                {[...Array(31).keys()].map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <h2 className={styles.sectionTitle}>Student Performance and Appearance</h2>
          <div className={styles.formGrid}>
            <div className={styles.DevInputField}>
              <label htmlFor="std_puntualstatus" className={styles.InputLabel}>Punctuality Status:</label>
              <select
                className={styles.InputField}
                name="std_puntualstatus"
                value={formData.std_puntualstatus}
                onChange={handleChange}
              >
                <option value="None">Punctuality Status</option>
                <option value="Better">Better</option>
                <option value="Not Better">Not Better</option>
              </select>
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="std_condofoutfit" className={styles.InputLabel}>Condition of Outfit:</label>
              <select
                className={styles.InputField}
                name="std_condofoutfit"
                value={formData.std_condofoutfit}
                onChange={handleChange}
              >
                <option value="None">Condition of Outfit</option>
                <option value="Appropriate">Appropriate</option>
                <option value="Not Appropriate">Not Appropriate</option>
              </select>
            </div>
          </div>

          <h2 className={styles.sectionTitle}>Teaching Feedback</h2>
          <div className={styles.formGrid}>
            <div className={styles.DevInputField}>
              <label htmlFor="std_tutorfeedback" className={styles.InputLabel}>Tutor Feedback:</label>
              <select
                className={styles.InputField}
                name="std_tutorfeedback"
                value={formData.std_tutorfeedback}
                onChange={handleChange}
              >
                <option value="None">Tutor Feedback</option>
                <option value="The performance is Good">The performance is Good</option>
                <option value="The performance is not Good">The performance is not Good</option>
              </select>
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="std_supervisorfeedback" className={styles.InputLabel}>Supervisor Feedback:</label>
              <select
                className={styles.InputField}
                name="std_supervisorfeedback"
                value={formData.std_supervisorfeedback}
                onChange={handleChange}
              >
                <option value="None">Supervisor Feedback</option>
                <option value="The overall condition is satisfactory">The overall condition is satisfactory</option>
                <option value="The overall condition is not satisfactory">The overall condition is not satisfactory</option>
              </select>
            </div>

          </div>


          <div className={styles.formActions}>
            <button type="submit" className={styles.submitButton}>Update Form</button>
          </div>

        </form>
      </Suspense>
    </SessionGuard>
  );
}
