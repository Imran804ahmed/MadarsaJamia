'use client';
import styles from '../AddNewStdForm.module.css';
import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useRouter } from 'next/navigation';

export default function EditProfile() {
  const router = useRouter();
  const { id } = useParams();

  const [popupVisible, setPopupVisible] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const [popupType, setPopupType] = useState('success'); // 'success' | 'error'

  const [formType, setFormType] = useState('Nazra'); // Default form type
  const [formData, setFormData] = useState({
    // student Details
    std_Adm_date: '',
    std_name: '',
    std_age: '',
    std_resident:'',
    file: null,

    // without Input fields
    std_class: 'Hifz',
    std_status: 1,

    // Father Details
    std_fname: '',
    std_fcnic: '',
    std_fphone: '',
    std_em_phone:'',
    std_foccupation:'',
    std_fcurrentaddress:'',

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

  const handleChange = (e) => {
    const { name, value, type, files } = e.target;
    if (type === 'file') {
      setFormData({ ...formData, [name]: files[0] });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    console.log("formData---->", JSON.stringify(formData))

    try {
      const response = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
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
    <>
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

      <h1 className={styles.heading}>{id === 'Newstd' ? 'Add New Student Profile' : 'Edit Student Profile'}</h1>
      <form className={styles.container} onSubmit={handleSubmit}>
        <h2 className={styles.sectionTitle}>Student Details</h2>
        <div className={styles.formGrid}>
          <input
            type="date"
            placeholder="Date Of Admission"
            className={styles.InputField}
            name="std_Adm_date"
            value={formData.std_Adm_date}
            onChange={handleChange}
          />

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
            placeholder="Age"
            name="std_age"
            value={formData.std_age}
            onChange={handleChange}
          />

          <select
            className={styles.InputField}
            name="std_resident"
            value={formData.std_resident}
            onChange={handleChange}
          >
            <option value="">Resident/Non-Resident</option>
            <option value="resident">Resident</option>
            <option value="nonresident">Non-Resident</option>
          </select>

          
          <input type="file" className={styles.InputField} name="file" onChange={handleChange} />
        </div>

        <h2 className={styles.sectionTitle}>Father Information</h2>
        <div className={styles.formGrid}>
          <input
            type="text"
            className={styles.InputField}
            placeholder="Student Father Name"
            name="std_fname"
            value={formData.std_fname}
            onChange={handleChange}
          />

          <input
            type="text"
            className={styles.InputField}
            placeholder="Father's CNIC (e.g. 42101-1234567-1)"
            name="std_fcnic"
            value={formData.std_fcnic}
            onChange={handleCNICChange}
          />

          <input
            type="number"
            className={styles.InputField}
            placeholder="Father's Phone Number"
            name="std_fphone"
            value={formData.std_fphone}
            onChange={handleChange}
          />

          <input
            type="text"
            placeholder="Emergency Contact Number"
            className={styles.InputField}
            name="std_em_phone"
            value={formData.std_em_phone}
            onChange={handleChange}
          />

          <input
            type="text"
            placeholder="Father Occupation"
            className={styles.InputField}
            name="std_foccupation"
            value={formData.std_foccupation}
            onChange={handleChange}
          />

          <input
            type="text"
            placeholder="Father Current Address"
            className={styles.InputField}
            name="std_fcurrentaddress"
            value={formData.std_fcurrentaddress}
            onChange={handleChange}
          />
        </div>

        <h2 className={styles.sectionTitle}>Guardian Information</h2>
        <div className={styles.formGrid}>
          <input
            type="text"
            placeholder="Guardian Name"
            className={styles.InputField}
            name="std_gd_name"
            value={formData.std_gd_name}
            onChange={handleChange}
          />

          <input
            type="text"
            className={styles.InputField}
            placeholder="Guardian's CNIC (e.g. 42101-1234567-1)"
            name="std_gd_cnic"
            value={formData.std_gd_cnic}
            onChange={handleCNICChange}
          />

          <input
            type="text"
            placeholder="Guardian Mobile"
            className={styles.InputField}
            name="std_gd_phone"
            value={formData.std_gd_phone}
            onChange={handleChange}
          />

          <input
            type="text"
            placeholder="Emergency Contact Number"
            className={styles.InputField}
            name="std_gd_emphone"
            value={formData.std_gd_emphone}
            onChange={handleChange}
          />

          <input
            type="text"
            placeholder="Guardian Occupation"
            className={styles.InputField}
            name="std_gd_occupation"
            value={formData.std_gd_occupation}
            onChange={handleChange}
          />

          <input
            type="text"
            placeholder="Guardian Current Address"
            className={styles.InputField}
            name="std_gd_currentaddress"
            value={formData.std_gd_currentaddress}
            onChange={handleChange}
          />
        </div>

        <div className={styles.formActions}>
          <button type="submit" className={styles.submitButton}>
            Submit Form
          </button>
        </div>
      </form>
    </>
  );
}
