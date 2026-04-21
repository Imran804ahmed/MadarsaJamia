'use client';

import styles from './AddNewStdForm.module.css'
import { useState } from 'react';
// import { useParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import imageCompression from 'browser-image-compression'; // Import the library
import SessionGuard from '../../components/SessionGuard';
import { ShowHifzPageTo } from '../../utils/constants';

export default function EditProfile({ params }) {
  const router = useRouter();
  // const { id } = useParams();
  // const { id } = params;
  // console.log("id--232--->", id)

  const [popupVisible, setPopupVisible] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const [popupType, setPopupType] = useState('success'); // 'success' | 'error'

  const [previewImage, setPreviewImage] = useState(null);
  const [formType, setFormType] = useState('Nazra'); // Default form type
  const [formData, setFormData] = useState({
    // student Details
    std_Adm_date: '',
    std_Issue_date: '',
    std_Exp_date: '',
    std_name: '',
    std_age: '',
    std_resident: '',
    file: null,

    // without Input fields
    std_class: 'Hifz',
    std_status: 1,

    // Father Details
    std_fname: '',
    std_fcnic: '',
    std_fphone: '',
    std_em_phone: '',
    std_foccupation: '',
    std_fcurrentaddress: '',

    // Guardian Details
    std_gd_name: '',
    std_gd_cnic: '',
    std_gd_phone: '',
    std_gd_emphone: '',
    std_gd_occupation: '',
    std_gd_currentaddress: '',


    std_tutorname: '',
    std_sponser: '',
    std_flom: '',
    std_floj: '',
    std_flov: '',
    std_llom: '',
    std_lloj: '',
    std_llov: '',
    std_daysofeducation: '',
    std_daysofleave: '',
    std_dayofabsence: '',
    std_absenceoflesson: '',
    std_puntualstatus: '',
    std_condofoutfit: '',
    std_tutorfeedback: '',
    std_supervisorfeedback: '',

  });

  const handleCNICChange = (e) => {
    const { name, value } = e.target;
    let digits = value.replace(/\D/g, '').slice(0, 13);
    let formatted = digits;
    if (digits.length > 5 && digits.length <= 12) {
      formatted = digits.slice(0, 5) + '-' + digits.slice(5);
    } else if (digits.length > 12) {
      formatted = digits.slice(0, 5) + '-' + digits.slice(5, 12) + '-' + digits.slice(12);
    }
    setFormData({ ...formData, [name]: formatted });
  };

  const handleMobileNumber = (e) => {
    const { name, value } = e.target;

    // Remove any non-digit characters
    let formattedValue = value.replace(/\D/g, '');

    // Ensure the value starts with '03' and has no more than 11 digits
    if (formattedValue.length <= 11 && /^03/.test(formattedValue)) {
      setFormData({ ...formData, [name]: formattedValue });
    } else if (formattedValue.length <= 11) {
      // Allow entering digits, but ensure they follow the pattern
      setFormData({ ...formData, [name]: formattedValue });
    }
  };

  // const handleChange = (e) => {
  //   const { name, value, type, files } = e.target;
  //   if (type === 'file') {
  //     setFormData({ ...formData, [name]: files[0] });
  //   } else {
  //     setFormData({ ...formData, [name]: value });
  //   }
  // };


  const handleChange = async (e) => {
    const { name, value, type, files } = e.target;

    if (type === 'file') {
      // ✅ If user cancels / clears the file input
      if (!files || files.length === 0) {
        console.log('User cancelled file selection or cleared the file input');
        setPreviewImage(null)
        formData.std_picture = ''
        return;
      }

      const file = files[0];

      // Safety check in case something weird happens
      if (!file) {
        console.log('No file selected');
        return;
      }

      // Log the original file size and type
      console.log('Original file size:', file.size / 1024 / 1024, 'MB');
      console.log('Original file type:', file.type);

      // Get the original file extension (e.g., jpg, jpeg, png)
      const fileExtension = file.type.split('/')[1];

      try {
        const options = {
          maxSizeMB: 1,
          maxWidthOrHeight: 1024,
          useWebWorker: true,
        };

        const compressedFile = await imageCompression(file, options);

        console.log('Compressed file size:', compressedFile.size / 1024 / 1024, 'MB');

        const compressedFileWithOriginalType = new Blob([compressedFile], {
          type: file.type,
        });

        const fileName = `${Date.now()}.${fileExtension}`;
        const finalFile = new File([compressedFileWithOriginalType], fileName, {
          type: file.type,
        });

        const imageURL = URL.createObjectURL(finalFile);

        setPreviewImage(imageURL);
        setFormData({ ...formData, [name]: finalFile });
      } catch (error) {
        console.error('Error while compressing image:', error);
        console.log('error--->', error);
      }
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };


  const handleSubmit = async (e) => {
    e.preventDefault();

    const form = new FormData();
    for (const key in formData) {
      if (formData[key] !== null && formData[key] !== undefined) {
        form.append(key, formData[key]);
      }
    }

    // Log FormData contents (for debugging)
    for (let pair of form.entries()) {
      console.log(`${pair[0]}:`, pair[1]);
    }

    // console.log("form-->", form)

    // Send FormData instead of JSON
    try {
      const response = await fetch('/portal/api/users', {
        method: 'POST',
        body: form,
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
          // router.push(`/HifzStudents`);
        }, 3000);
      } else {
        throw new Error(result.message || 'Something went wrong while submitting form');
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


  return (
    <SessionGuard
      userRoll={ShowHifzPageTo}
    >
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

      {/* <h1 className={styles.heading}>{id === 'Newstd' ? 'Add New Student Profile' : 'Edit Student Profile'}</h1> */}
      <h1 className={styles.heading}>Add Student</h1>
      <form className={styles.container} onSubmit={handleSubmit}>
        {/* <h2 className={styles.sectionTitle}>Student Details</h2> */}

        <div style={{ display: "flex", alignItems: 'flex-end' }}>
          <div style={{ width: '100%' }}>
            <h2 className={styles.sectionTitle}>Student Details</h2>
          </div>
          {/* 
          <img
            src={
              previewImage
                ? previewImage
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
          /> */}
          <div style={{ position: 'relative', display: 'inline-block' }}>
            {/* Profile picture */}
            <img
            src={
              previewImage
                ? previewImage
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
            <label htmlFor="std_Adm_date" className={styles.InputLabel}>Date of Admission:</label>
            <input
              type="date"
              placeholder="Date Of Admission"
              className={styles.InputField}
              name="std_Adm_date"
              value={formData.std_Adm_date}
              onChange={handleChange}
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
              {[...Array(30).keys()].map((i) => (
                <option key={i + 1} value={i + 1}>
                  {i + 1}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.DevInputField}>
            <label htmlFor="std_age" className={styles.InputLabel}>Resident Status:</label>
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

          {/* <div className={styles.DevInputField}>
            <label htmlFor="std_picture" className={styles.InputLabel}>Upload Profile Picture:</label>
            <input type="file" className={styles.InputField} name="std_picture" onChange={handleChange} />
          </div> */}
        </div>

        <h2 className={styles.sectionTitle}>Father Information</h2>
        <div className={styles.formGrid}>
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
            <label htmlFor="std_fcnic" className={styles.InputLabel}>Father's CNIC:</label>
            <input
              type="text"
              className={styles.InputField}
              placeholder="(e.g. 42101-1234567-1)"
              name="std_fcnic"
              value={formData.std_fcnic}
              onChange={handleCNICChange}
            />
          </div>

          <div className={styles.DevInputField}>
            <label htmlFor="std_fphone" className={styles.InputLabel}>Father's Phone Number:</label>
            <input
              type="text" // Keep type text to allow full control
              className={styles.InputField}
              placeholder="Father's Phone Number"
              name="std_fphone"
              value={formData.std_fphone}
              onChange={handleMobileNumber}
            />
          </div>

          <div className={styles.DevInputField}>
            <label htmlFor="std_em_phone" className={styles.InputLabel}>Emergency Contact Number:</label>
            <input
              type="text"
              placeholder="Emergency Contact Number"
              className={styles.InputField}
              name="std_em_phone"
              value={formData.std_em_phone}
              onChange={handleMobileNumber}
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
        </div>

        <h2 className={styles.sectionTitle}>Guardian Information</h2>
        <div className={styles.formGrid}>
          <div className={styles.DevInputField}>
            <label htmlFor="std_gd_name" className={styles.InputLabel}>Guardian Name:</label>
            <input
              type="text"
              placeholder="Guardian Name"
              className={styles.InputField}
              name="std_gd_name"
              value={formData.std_gd_name}
              onChange={handleChange}
            />
          </div>

          <div className={styles.DevInputField}>
            <label htmlFor="std_gd_cnic" className={styles.InputLabel}>Guardian's CNIC:</label>
            <input
              type="text"
              className={styles.InputField}
              placeholder="(e.g. 42101-1234567-1)"
              name="std_gd_cnic"
              value={formData.std_gd_cnic}
              onChange={handleCNICChange}
            />
          </div>

          <div className={styles.DevInputField}>
            <label htmlFor="std_gd_phone" className={styles.InputLabel}>Guardian's Mobile:</label>
            <input
              type="text"
              placeholder="Guardian's Mobile"
              className={styles.InputField}
              name="std_gd_phone"
              value={formData.std_gd_phone}
              onChange={handleMobileNumber}
            />
          </div>

          <div className={styles.DevInputField}>
            <label htmlFor="std_gd_emphone" className={styles.InputLabel}>Emergency Contact Number:</label>
            <input
              type="text"
              placeholder="Emergency Contact Number"
              className={styles.InputField}
              name="std_gd_emphone"
              value={formData.std_gd_emphone}
              onChange={handleMobileNumber}
            />
          </div>

          <div className={styles.DevInputField}>
            <label htmlFor="std_gd_occupation" className={styles.InputLabel}>Guardian Occupation:</label>
            <input
              type="text"
              placeholder="Guardian Occupation"
              className={styles.InputField}
              name="std_gd_occupation"
              value={formData.std_gd_occupation}
              onChange={handleChange}
            />
          </div>

          <div className={styles.DevInputField}>
            <label htmlFor="std_gd_currentaddress" className={styles.InputLabel}>Guardian Current Address:</label>
            <input
              type="text"
              placeholder="Guardian Current Address"
              className={styles.InputField}
              name="std_gd_currentaddress"
              value={formData.std_gd_currentaddress}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className={styles.formActions}>
          <button type="submit" className={styles.submitButton}>
            Submit Form
          </button>
        </div>
      </form>
    </SessionGuard>
  );
}
