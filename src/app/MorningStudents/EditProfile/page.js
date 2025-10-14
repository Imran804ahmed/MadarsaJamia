'use client';
import styles from './EditFroms.module.css';
import { useState, useEffect } from 'react';
// import { useParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';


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

  const [popupVisible, setPopupVisible] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const [popupType, setPopupType] = useState('success'); // 'success' | 'error'

  const [formType, setFormType] = useState('Nazra'); // Default form type
  const [formData, setFormData] = useState({
    std_name: "",
    std_fname: "",
    std_fphone: '',
    std_class: "",
    std_status: 1,
    std_age: '',
    std_tutorname: "",
    std_sponser: "",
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
    std_supervisorfeedback: ""
  });

  const [students, setStudents] = useState([]);
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await fetch('/portal/api/morn_stds');
        const response = await data.json();
        setStudents(response.data);

        const foundStudent = response.data.find(s => String(s.roll_number) === String(id));
        setStudent(foundStudent);
        console.log("foundStudent--->", foundStudent)

        if (foundStudent) {
          setFormData({
            roll_number: foundStudent.roll_number,
            std_name: foundStudent.std_name || '',
            std_fname: foundStudent.std_fname || '',
            std_fphone: foundStudent.std_fphone || '',
            std_class: foundStudent.std_class || '',
            std_status: foundStudent.std_status || 1,
            std_age: foundStudent.std_age || '',
            std_tutorname: foundStudent.std_tutorname || '',
            std_sponser: foundStudent.std_sponser || '',
          });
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
      { name: "std_subj1", placeholder: "Arabic Grammar (Sarf and Nahv)" },
      { name: "std_subj2", placeholder: "Arabic Rhetoric (Bayan, Ma'ani, and Badī')" },
      { name: "std_subj3", placeholder: "Logic (Mantiq)" },
      { name: "std_subj4", placeholder: "Islamic Studies (Aqa'id and Fiqh)" },
      { name: "std_subj5", placeholder: "History (Tarikh)" },
      { name: "std_subj6", placeholder: "Quranic Exegesis (Tafsir)" },
      { name: "std_subj7", placeholder: "Principles of Jurisprudence (Usul al-Fiqh)" },
      { name: "std_subj8", placeholder: "Theology (Ilm al-Kalam)" }
    ],
    Sania: [
      { name: "std_subj1", placeholder: "Tafsir" },
      { name: "std_subj2", placeholder: "Hadith" },
      { name: "std_subj3", placeholder: "Fiqh" },
      { name: "std_subj4", placeholder: "Aqa'id" },
      { name: "std_subj5", placeholder: "Arabic Grammar" }
    ],
    Salisa: [
      { name: "std_subj1", placeholder: "Tafsir" },
      { name: "std_subj2", placeholder: "Hadith" },
      { name: "std_subj3", placeholder: "Fiqh" },
      { name: "std_subj4", placeholder: "Aqa'id" },
      { name: "std_subj5", placeholder: "Arabic Grammar" }
    ],
    Sadisa: [
      { name: "std_subj1", placeholder: "Tafsir" },
      { name: "std_subj2", placeholder: "Hadith" },
      { name: "std_subj3", placeholder: "Fiqh" },
      { name: "std_subj4", placeholder: "Aqa'id" },
      { name: "std_subj5", placeholder: "Arabic Grammar" }
    ],
    Dorah: [
      { name: "std_subj1", placeholder: "Sahih-al-Bukhari" },
      { name: "std_subj2", placeholder: "Sahih Muslim" },
      { name: "std_subj3", placeholder: "Sunan Abu Dawood" },
      { name: "std_subj4", placeholder: "Tirmidhi" },
      { name: "std_subj5", placeholder: "Nasai" }
    ]
  };

  const subjects = classSubjects[student.std_class] || [];

  const handleChange = (e) => {
    const { name, value, type, files } = e.target;
    if (type === 'file') {
      setFormData({ ...formData, [name]: files[0] });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleStudentDetailsSubmit = async (e) => {
    e.preventDefault();
    console.log("Submitting data:", formData);

    try {
      const response = await fetch('/portal/api/morn_stds', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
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

  return (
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

        <div className={styles.hdWithbtn}>
          <h2 className={styles.sectionTitleTop}>Student Details</h2>
          <div className={styles.stdDetailsbtn}>
            <button type="submit" className={styles.submitButton} onClick={handleStudentDetailsSubmit}>Update</button>
          </div>
        </div>
        <div className={styles.formGrid}>
          <input
            type="text"
            className={styles.InputField}
            placeholder="Student Name"
            name="std_name"
            value={formData.std_name}
            onChange={handleChange}
          />
          <input
            type="text"
            className={styles.InputField}
            placeholder="Student Father Name"
            name="std_fname"
            value={formData.std_fname}
            onChange={handleChange}
          />
          <input
            type="number"
            className={styles.InputField}
            placeholder="Phone Number"
            name="std_fphone"
            value={formData.std_fphone}
            onChange={handleChange}
          />
          <input
            type="text"
            className={styles.InputField}
            placeholder="Class"
            name="std_class"
            value={formData.std_class}
            onChange={handleChange}
          />
          <input
            type="text"
            className={styles.InputField}
            placeholder="Age"
            name="std_age"
            value={formData.std_age}
            onChange={handleChange}
          />
          <input
            type="text"
            className={styles.InputField}
            placeholder="Name of Tutor"
            name="std_tutorname"
            value={formData.std_tutorname}
            onChange={handleChange}
          />
          <input
            type="text"
            className={styles.InputField}
            placeholder="Name of Sponsor"
            name="std_sponser"
            value={formData.std_sponser}
            onChange={handleChange}
          />
          <input
            type="file"
            className={styles.InputField}
            name="file"
            onChange={handleChange}
          />
        </div>


        <div className={styles.hdWithbtn2}>
          <h2 className={styles.sectionTitleTop}>{`Educational Details` + ' ' + '(' + student.std_class + ')'}</h2>
          {/* <h2 className={styles.sectionTitleTop}>Student Details</h2> */}
          <div className={styles.stdDetailsbtn}>
            <button type="submit" className={styles.submitButton}>Update</button>
          </div>
        </div>

        <div className={styles.formGrid}>
          {subjects.map((subject, index) => (
            <input
              key={index}
              type="text"
              placeholder={subject.placeholder}
              className={styles.InputField}
              name={subject.name}
              value={formData[subject.name]}
              onChange={handleChange}
            />
          ))}
        </div>


      </form>
    </Suspense>
  );
}
