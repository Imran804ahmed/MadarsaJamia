'use client';
import styles from './EditFroms.module.css';
import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react'
import imageCompression from 'browser-image-compression'; // Import the library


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
    std_supervisorfeedback: ""
  });

  const [students, setStudents] = useState([]);
  const [student, setStudent] = useState(null);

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
            std_class: foundStudent.std_class || '',
            std_status: foundStudent.std_status || 1,
            std_age: foundStudent.std_age || '',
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
            std_supervisorfeedback: foundStudent.std_supervisorfeedback || ''
          });
        }

      } catch (error) {
        console.log(error);
      }
    };

    fetchData();
  }, [user_id]);


  if (!student) return <div>Loading student info...</div>;

  const handleChange = async (e) => {
    const { name, value, type, files } = e.target;
    if (type === 'file') {
      const file = files[0];

      // Check if file is selected
      if (file) {
        // Log the original file size and type
        console.log('Original file size:', file.size / 1024 / 1024, 'MB');
        console.log('Original file type:', file.type);
        console.log('file--->:', file);

        // Compress the image before setting it in formData
        try {
          const options = {
            maxSizeMB: 1, // Set the max file size
            maxWidthOrHeight: 1024, // Set the max width or height
            useWebWorker: true, // Use web worker for compression
          };
          const compressedFile = await imageCompression(file, options);

          // Log the compressed file size and type
          console.log('Compressed file size:', compressedFile.size / 1024 / 1024, 'MB');

          // Create a new File with the original name and MIME type
          const fileName = `${Date.now()}.${file.name.split('.').pop()}`; // Generate unique file name
          const finalFile = new File([compressedFile], fileName, { type: compressedFile.type });

          // Set the compressed file in the formData
          setFormData({ ...formData, [name]: finalFile });
        } catch (error) {
          console.error('Error while compressing image:', error);
        }
      }
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };



  // const handleSubmit = async (e) => {
  //   e.preventDefault();

  //   // Log form data to ensure the file is included
  //   console.log('Form Data Before Submit:', formData);

  //   // Proceed with the submission as usual
  //   try {
  //     const response = await fetch('/portal/api/users', {
  //       method: 'PUT',
  //       headers: { 'Content-Type': 'application/json' },
  //       body: JSON.stringify(formData)  // Ensure the file is correctly included here
  //     });

  //     if (!response.ok) {
  //       throw new Error('Failed to submit form');
  //     }

  //   const result = await response.json();
  //   setPopupMessage('Form submitted successfully!');
  //   setPopupType('success');
  //   setPopupVisible(true);

  //   setTimeout(() => {
  //     setPopupVisible(false);
  //     router.back();
  //   }, 2000);
  // } catch (error) {
  //   setPopupMessage(error.message);
  //   setPopupType('error');
  //   setPopupVisible(true);

  //   setTimeout(() => {
  //     setPopupVisible(false);
  //   }, 3000);
  // }
  // };


  const handleSubmit = async (e) => {
    e.preventDefault();

    // Create FormData to send data including files
    const formDataToSend = new FormData();

    // Append all form data to FormData
    for (let key in formData) {
      if (formData[key] instanceof File) {
        formDataToSend.append(key, formData[key], formData[key].name);
      } else {
        formDataToSend.append(key, formData[key]);
      }
    }

    // Submit the form data to the backend
    try {
      const response = await fetch('/portal/api/users', {
        method: 'PUT',
        body: formDataToSend
      });

      if (!response.ok) {
        throw new Error('Failed to submit form');
      }

      const result = await response.json();
      setPopupMessage('Form submitted successfully!');
      setPopupType('success');
      setPopupVisible(true);

      setTimeout(() => {
        setPopupVisible(false);
        router.back();
      }, 2000);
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
        <h2 className={styles.sectionTitle}>Student Details</h2>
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
            name="std_picture"
            onChange={handleChange}
          />
        </div>

        <h2 className={styles.sectionTitle}>Educational Details</h2>
        <div className={styles.formGrid}>
          <input
            type="text"
            placeholder="First Lesson of Month (Surah)"
            className={styles.InputField}
            name="std_flom"
            value={formData.std_flom}
            onChange={handleChange}
          />
          <input
            type="text"
            placeholder="Juz #"
            className={styles.InputField}
            name="std_floj"
            value={formData.std_floj}
            onChange={handleChange}
          />
          <input
            type="text"
            placeholder="Verse #"
            className={styles.InputField}
            name="std_flov"
            value={formData.std_flov}
            onChange={handleChange}
          />
          <br />
          <input
            type="text"
            placeholder="Last Lesson of Month (Surah)"
            className={styles.InputField}
            name="std_llom"
            value={formData.std_llom}
            onChange={handleChange}
          />
          <input
            type="text"
            placeholder="Juz #"
            className={styles.InputField}
            name="std_lloj"
            value={formData.std_lloj}
            onChange={handleChange}
          />
          <input
            type="text"
            placeholder="Verse #"
            className={styles.InputField}
            name="std_llov"
            value={formData.std_llov}
            onChange={handleChange}
          />
          <br />
          <input
            type="text"
            placeholder="Total days of Education"
            className={styles.InputField}
            name="std_daysofeducation"
            value={formData.std_daysofeducation}
            onChange={handleChange}
          />
          <input
            type="text"
            placeholder="Total days of Leave"
            className={styles.InputField}
            name="std_daysofleave"
            value={formData.std_daysofleave}
            onChange={handleChange}
          />
          <input
            type="text"
            placeholder="Total days of Absent"
            className={styles.InputField}
            name="std_dayofabsence"
            value={formData.std_dayofabsence}
            onChange={handleChange}
          />
          <input
            type="text"
            placeholder="Absence of Lesson"
            className={styles.InputField}
            name="std_absenceoflesson"
            value={formData.std_absenceoflesson}
            onChange={handleChange}
          />
        </div>

        <h2 className={styles.sectionTitle}>Performance and Appearance</h2>
        <div className={styles.formGrid}>
          <select
            className={styles.InputField}
            name="std_puntualstatus"
            value={formData.std_puntualstatus}
            onChange={handleChange}
          >
            <option value="">Punctuality Status</option>
            <option value="Better">Better</option>
            <option value="Not Better">Not Better</option>
          </select>
          <select
            className={styles.InputField}
            name="std_condofoutfit"
            value={formData.std_condofoutfit}
            onChange={handleChange}
          >
            <option value="">Condition of Outfit</option>
            <option value="Appropriate">Appropriate</option>
            <option value="Not Appropriate">Not Appropriate</option>
          </select>
        </div>

        <h2 className={styles.sectionTitle}>Teaching Feedback</h2>
        <div className={styles.formGrid}>
          <select
            className={styles.InputField}
            name="std_tutorfeedback"
            value={formData.std_tutorfeedback}
            onChange={handleChange}
          >
            <option value="">Tutor Feedback</option>
            <option value="The performance is Good">The performance is Good</option>
            <option value="The performance is not Good">The performance is not Good</option>
          </select>
          <select
            className={styles.InputField}
            name="std_supervisorfeedback"
            value={formData.std_supervisorfeedback}
            onChange={handleChange}
          >
            <option value="">Supervisor Feedback</option>
            <option value="The overall condition is satisfactory">The overall condition is satisfactory</option>
            <option value="The overall condition is not satisfactory">The overall condition is not satisfactory</option>
          </select>
        </div>

        <div className={styles.formActions}>
          <button type="submit" className={styles.submitButton}>Update Form</button>
        </div>
      </form>
    </Suspense>
  );
}
