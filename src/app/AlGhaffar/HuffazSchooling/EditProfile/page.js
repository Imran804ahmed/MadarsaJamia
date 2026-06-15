'use client';

import styles from './EditFroms.module.css';
import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import imageCompression from 'browser-image-compression';
import SessionGuard from '../../../components/SessionGuard';
import { getAuthHeaders, getAuthHeadersFormData } from '../../../utils/getAuthHeaders.js';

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
  const [student, setStudent] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const [formData, setFormData] = useState({
    roll_number: '',
    std_Adm_date: '',
    std_name: '',
    std_age: '',
    std_resident: '',
    std_hafiz_status: '',
    std_status: 1,
    std_fname: '',
    std_fcnic: '',
    std_fphone: '',
    std_em_phone: '',
    std_foccupation: '',
    std_fcurrentaddress: '',
    std_gd_name: '',
    std_gd_cnic: '',
    std_gd_phone: '',
    std_gd_emphone: '',
    std_gd_occupation: '',
    std_gd_currentaddress: '',
    file: null,
    stdpicture: '',
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch('/portal/api/huffaz_schooling_stds', { headers: getAuthHeaders() });
        const json = await res.json();
        const found = (json.data ?? []).find(s => String(s.roll_number) === String(std_Id));
        setStudent(found);
        if (found) {
          setFormData({
            roll_number: found.roll_number || '',
            std_Adm_date: found.std_Adm_date ? found.std_Adm_date.split('T')[0] : '',
            std_name: found.std_name || '',
            std_age: found.std_age || '',
            std_resident: found.std_resident || '',
            std_hafiz_status: found.std_hafiz_status || '',
            std_status: found.std_status ?? 1,
            std_fname: found.std_fname || '',
            std_fcnic: found.std_fcnic || '',
            std_fphone: found.std_fphone || '',
            std_em_phone: found.std_em_phone || '',
            std_foccupation: found.std_foccupation || '',
            std_fcurrentaddress: found.std_fcurrentaddress || '',
            std_gd_name: found.std_gd_name || '',
            std_gd_cnic: found.std_gd_cnic || '',
            std_gd_phone: found.std_gd_phone || '',
            std_gd_emphone: found.std_gd_emphone || '',
            std_gd_occupation: found.std_gd_occupation || '',
            std_gd_currentaddress: found.std_gd_currentaddress || '',
            file: null,
            stdpicture: found.std_picture || '',
          });
          setPrevImg(found.std_picture);
        }
      } catch (err) {
        console.error(err);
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

  const handleChange = async (e) => {
    const { name, value, type, files } = e.target;

    if (type !== 'file') {
      setFormData(prev => ({ ...prev, [name]: value }));
      return;
    }

    if (!files || files.length === 0) {
      setPreviewImage(null);
      return;
    }

    const file = files[0];
    if (!file.type || !file.type.startsWith('image/')) {
      alert('Only image files are allowed.');
      e.target.value = '';
      return;
    }

    setPreviewImage(URL.createObjectURL(file));

    try {
      const shouldCompress = file.size > 300 * 1024;
      const options = { maxSizeMB: 1, maxWidthOrHeight: 1024, useWebWorker: true };
      const processed = shouldCompress ? await imageCompression(file, options) : file;
      const ext = file.name.split('.').pop() || 'jpg';
      const finalFile = new File([processed], `${Date.now()}.${ext}`, { type: processed.type });
      setFormData(prev => ({ ...prev, [name]: finalFile }));
    } catch (err) {
      console.error('Image processing failed:', err);
      alert('Failed to process image. Please try a different file.');
      e.target.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    for (let key in formData) {
      if (formData[key] instanceof File) {
        fd.append(key, formData[key], formData[key].name);
      } else {
        fd.append(key, formData[key]);
      }
    }

    try {
      const res = await fetch('/portal/api/huffaz_schooling_stds', {
        method: 'PUT',
        headers: getAuthHeadersFormData(),
        body: fd,
      });

      if (!res.ok) throw new Error('Network response was not ok');
      const result = await res.json();

      if (result.success) {
        setPopupMessage('Student updated successfully!');
        setPopupType('success');
        setPopupVisible(true);
        setTimeout(() => { setPopupVisible(false); router.back(); }, 3000);
      } else {
        throw new Error(result.message || 'Something went wrong');
      }
    } catch (err) {
      setPopupMessage(err.message || 'Failed to update student');
      setPopupType('error');
      setPopupVisible(true);
      setTimeout(() => setPopupVisible(false), 3000);
    }
  };

  return (
    <SessionGuard>
      {popupVisible && (
        <div className={styles.popupOverlay}>
          <div className={`${styles.popupBox} ${popupType === 'error' ? styles.errorBox : styles.successBox}`}>
            <div className={styles.popupIcon}>{popupType === 'success' ? '✓' : '✗'}</div>
            <p className={styles.popupMessage}>{popupMessage}</p>
          </div>
        </div>
      )}

      <div className={styles.pageWrapper}>
        <div className={styles.header}>
          <div className={styles.breadcrumb}>
            <a href="/portal/dashboard" className={styles.breadcrumbLink}>Dashboard</a>
            <span className={styles.breadcrumbSeparator}>/</span>
            <a href="/portal/AlGhaffar" className={styles.breadcrumbLink}>Al-Ghaffar Branch</a>
            <span className={styles.breadcrumbSeparator}>/</span>
            <a href="/portal/AlGhaffar/HuffazSchooling" className={styles.breadcrumbLink}>Huffaz Schooling</a>
            <span className={styles.breadcrumbSeparator}>/</span>
            <span className={styles.breadcrumbCurrent}>Edit Student</span>
          </div>

          <div className={styles.headerContent}>
            <div className={styles.headerText}>
              <h1 className={styles.heading}>Edit Huffaz Schooling Student</h1>
              <p className={styles.subtitle}>Update student, father, and guardian details</p>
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

        <form className={styles.formContainer} onSubmit={handleSubmit}>

          {/* Section 1: Student Details */}
          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <div className={`${styles.sectionIcon} ${styles.studentIcon}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <div>
                <h2 className={styles.sectionTitle}>Student Details</h2>
                <p className={styles.sectionSubtitle}>Basic information about the student</p>
              </div>
            </div>

            <div className={styles.formGrid}>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Roll Number</label>
                <input type="text" className={styles.inputField} name="roll_number" value={formData.roll_number} disabled />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Date of Admission</label>
                <input type="date" className={styles.inputField} name="std_Adm_date" value={formData.std_Adm_date} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Student Name</label>
                <input type="text" className={styles.inputField} placeholder="Enter student name" name="std_name" value={formData.std_name} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Student Age</label>
                <select className={`${styles.inputField} ${styles.selectField}`} name="std_age" value={formData.std_age} onChange={handleChange}>
                  <option value="">Select Age</option>
                  {[...Array(30).keys()].map(i => (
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
                <label className={styles.inputLabel}>Hafiz Status</label>
                <select className={`${styles.inputField} ${styles.selectField}`} name="std_hafiz_status" value={formData.std_hafiz_status} onChange={handleChange}>
                  <option value="">Select Status</option>
                  <option value="Hafiz">Hafiz</option>
                  <option value="Non-Hafiz">Non-Hafiz</option>
                </select>
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Student Status</label>
                <select className={`${styles.inputField} ${styles.selectField}`} name="std_status" value={formData.std_status} onChange={handleChange}>
                  <option value={1}>Active</option>
                  <option value={0}>Inactive</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Father Information */}
          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <div className={`${styles.sectionIcon} ${styles.fatherIcon}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <div>
                <h2 className={styles.sectionTitle}>Father Information</h2>
                <p className={styles.sectionSubtitle}>Father's personal and contact details</p>
              </div>
            </div>

            <div className={styles.formGrid}>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Father Name</label>
                <input type="text" className={styles.inputField} placeholder="Enter father name" name="std_fname" value={formData.std_fname} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Father CNIC</label>
                <input type="text" className={styles.inputField} placeholder="42101-1234567-1" name="std_fcnic" value={formData.std_fcnic} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Phone Number</label>
                <input type="text" className={styles.inputField} placeholder="03XX-XXXXXXX" name="std_fphone" value={formData.std_fphone} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Emergency Contact</label>
                <input type="text" className={styles.inputField} placeholder="Emergency contact" name="std_em_phone" value={formData.std_em_phone} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Occupation</label>
                <input type="text" className={styles.inputField} placeholder="Enter occupation" name="std_foccupation" value={formData.std_foccupation} onChange={handleChange} />
              </div>

              <div className={`${styles.inputGroup} ${styles.formGridHalf}`}>
                <label className={styles.inputLabel}>Current Address</label>
                <input type="text" className={styles.inputField} placeholder="Enter current address" name="std_fcurrentaddress" value={formData.std_fcurrentaddress} onChange={handleChange} />
              </div>
            </div>
          </div>

          {/* Section 3: Guardian Information */}
          <div className={styles.formSection}>
            <div className={styles.sectionHeader}>
              <div className={`${styles.sectionIcon} ${styles.guardianIcon}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              </div>
              <div>
                <h2 className={styles.sectionTitle}>Guardian Information</h2>
                <p className={styles.sectionSubtitle}>Guardian's personal and contact details</p>
              </div>
            </div>

            <div className={styles.formGrid}>
              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Guardian Name</label>
                <input type="text" className={styles.inputField} placeholder="Enter guardian name" name="std_gd_name" value={formData.std_gd_name} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Guardian CNIC</label>
                <input type="text" className={styles.inputField} placeholder="42101-1234567-1" name="std_gd_cnic" value={formData.std_gd_cnic} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Phone Number</label>
                <input type="text" className={styles.inputField} placeholder="03XX-XXXXXXX" name="std_gd_phone" value={formData.std_gd_phone} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Emergency Contact</label>
                <input type="text" className={styles.inputField} placeholder="Emergency contact" name="std_gd_emphone" value={formData.std_gd_emphone} onChange={handleChange} />
              </div>

              <div className={styles.inputGroup}>
                <label className={styles.inputLabel}>Occupation</label>
                <input type="text" className={styles.inputField} placeholder="Enter occupation" name="std_gd_occupation" value={formData.std_gd_occupation} onChange={handleChange} />
              </div>

              <div className={`${styles.inputGroup} ${styles.formGridHalf}`}>
                <label className={styles.inputLabel}>Current Address</label>
                <input type="text" className={styles.inputField} placeholder="Enter current address" name="std_gd_currentaddress" value={formData.std_gd_currentaddress} onChange={handleChange} />
              </div>
            </div>
          </div>

          <div className={styles.formActions}>
            <button type="button" className={styles.cancelButton} onClick={() => router.back()}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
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
