'use client';

import styles from './AddNewStdForm.module.css';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import imageCompression from 'browser-image-compression';
import SessionGuard from '../../../components/SessionGuard';
import { getAuthHeadersFormData } from '../../../utils/getAuthHeaders.js';

export default function HuffazSchoolingAddStudent() {
    const router = useRouter();

    const [popupVisible, setPopupVisible] = useState(false);
    const [popupMessage, setPopupMessage] = useState('');
    const [popupType, setPopupType] = useState('success');

    const [previewImage, setPreviewImage] = useState(null);
    const [formData, setFormData] = useState({
        std_Adm_date: '',
        std_name: '',
        std_age: '',
        std_resident: '',
        std_hafiz_status: '',
        std_class: 'Huffaz Schooling',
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
        let formattedValue = value.replace(/\D/g, '');
        if (formattedValue.length <= 11) {
            setFormData({ ...formData, [name]: formattedValue });
        }
    };

    const handleChange = async (e) => {
        const { name, value, type, files } = e.target;

        if (type === 'file') {
            if (!files || files.length === 0) {
                setPreviewImage(null);
                return;
            }
            const file = files[0];
            try {
                const compressed = await imageCompression(file, {
                    maxSizeMB: 1,
                    maxWidthOrHeight: 1024,
                    useWebWorker: true,
                });
                const finalFile = new File([compressed], `${Date.now()}.${file.type.split('/')[1]}`, { type: file.type });
                setPreviewImage(URL.createObjectURL(finalFile));
                setFormData({ ...formData, [name]: finalFile });
            } catch {
                setPreviewImage(URL.createObjectURL(file));
                setFormData({ ...formData, [name]: file });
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

        try {
            const response = await fetch('/portal/api/huffaz_schooling_stds', {
                method: 'POST',
                headers: getAuthHeadersFormData(),
                body: form,
            });

            if (!response.ok) throw new Error('Network response was not ok');

            const result = await response.json();

            if (result.success) {
                setPopupMessage('Student added successfully!');
                setPopupType('success');
                setPopupVisible(true);
                setTimeout(() => {
                    setPopupVisible(false);
                    router.back();
                }, 3000);
            } else {
                throw new Error(result.error || 'Something went wrong');
            }
        } catch (error) {
            setPopupMessage(error.message || 'Failed to submit form');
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
                        <span className={styles.breadcrumbCurrent}>Add Student</span>
                    </div>

                    <div className={styles.headerContent}>
                        <div className={styles.headerText}>
                            <h1 className={styles.heading}>Add Huffaz Schooling Student</h1>
                            <p className={styles.subtitle}>Enter student, father, and guardian details to register a new student</p>
                        </div>

                        <div className={styles.profileUploadCard}>
                            <div className={styles.profileImageWrapper}>
                                {previewImage ? (
                                    <img src={previewImage} alt="Preview" className={styles.profileImage} />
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
                                Upload Photo
                            </label>
                        </div>
                    </div>
                </div>

                <form className={styles.formContainer} onSubmit={handleSubmit}>

                    {/* Student Details */}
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
                                <label className={styles.inputLabel}>
                                    Date of Admission <span className={styles.requiredStar}>*</span>
                                </label>
                                <input
                                    type="date"
                                    className={styles.inputField}
                                    name="std_Adm_date"
                                    value={formData.std_Adm_date}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className={styles.inputGroup}>
                                <label className={styles.inputLabel}>
                                    Student Name <span className={styles.requiredStar}>*</span>
                                </label>
                                <input
                                    type="text"
                                    className={styles.inputField}
                                    placeholder="Enter student name"
                                    name="std_name"
                                    value={formData.std_name}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className={styles.inputGroup}>
                                <label className={styles.inputLabel}>
                                    Student Age <span className={styles.requiredStar}>*</span>
                                </label>
                                <select
                                    className={`${styles.inputField} ${styles.selectField}`}
                                    name="std_age"
                                    value={formData.std_age}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">Select Age</option>
                                    {[...Array(30).keys()].map((i) => (
                                        <option key={i + 1} value={i + 1}>{i + 1}</option>
                                    ))}
                                </select>
                            </div>

                            <div className={styles.inputGroup}>
                                <label className={styles.inputLabel}>
                                    Resident Status <span className={styles.requiredStar}>*</span>
                                </label>
                                <select
                                    className={`${styles.inputField} ${styles.selectField}`}
                                    name="std_resident"
                                    value={formData.std_resident}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">Select Status</option>
                                    <option value="Resident">Resident</option>
                                    <option value="Non-Resident">Non-Resident</option>
                                </select>
                            </div>

                            <div className={styles.inputGroup}>
                                <label className={styles.inputLabel}>
                                    Hafiz Status <span className={styles.requiredStar}>*</span>
                                </label>
                                <select
                                    className={`${styles.inputField} ${styles.selectField}`}
                                    name="std_hafiz_status"
                                    value={formData.std_hafiz_status}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">Select Status</option>
                                    <option value="Hafiz">Hafiz</option>
                                    <option value="Non-Hafiz">Non-Hafiz</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Father Information */}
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
                                <label className={styles.inputLabel}>
                                    Father Name <span className={styles.requiredStar}>*</span>
                                </label>
                                <input
                                    type="text"
                                    className={styles.inputField}
                                    placeholder="Enter father name"
                                    name="std_fname"
                                    value={formData.std_fname}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className={styles.inputGroup}>
                                <label className={styles.inputLabel}>Father's CNIC</label>
                                <input
                                    type="text"
                                    className={styles.inputField}
                                    placeholder="42101-1234567-1"
                                    name="std_fcnic"
                                    value={formData.std_fcnic}
                                    onChange={handleCNICChange}
                                />
                            </div>

                            <div className={styles.inputGroup}>
                                <label className={styles.inputLabel}>
                                    Father's Phone <span className={styles.requiredStar}>*</span>
                                </label>
                                <input
                                    type="text"
                                    className={styles.inputField}
                                    placeholder="03001234567"
                                    name="std_fphone"
                                    value={formData.std_fphone}
                                    onChange={handleMobileNumber}
                                    required
                                />
                            </div>

                            <div className={styles.inputGroup}>
                                <label className={styles.inputLabel}>Emergency Contact</label>
                                <input
                                    type="text"
                                    className={styles.inputField}
                                    placeholder="03001234567"
                                    name="std_em_phone"
                                    value={formData.std_em_phone}
                                    onChange={handleMobileNumber}
                                />
                            </div>

                            <div className={styles.inputGroup}>
                                <label className={styles.inputLabel}>Occupation</label>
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
                                <label className={styles.inputLabel}>Current Address</label>
                                <input
                                    type="text"
                                    className={styles.inputField}
                                    placeholder="Enter house address"
                                    name="std_fcurrentaddress"
                                    value={formData.std_fcurrentaddress}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Guardian Information */}
                    <div className={styles.formSection}>
                        <div className={styles.sectionHeader}>
                            <div className={`${styles.sectionIcon} ${styles.guardianIcon}`}>
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                    <circle cx="8.5" cy="7" r="4" />
                                    <line x1="20" y1="8" x2="20" y2="14" />
                                    <line x1="23" y1="11" x2="17" y2="11" />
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
                                <input
                                    type="text"
                                    className={styles.inputField}
                                    placeholder="Enter guardian name"
                                    name="std_gd_name"
                                    value={formData.std_gd_name}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className={styles.inputGroup}>
                                <label className={styles.inputLabel}>Guardian's CNIC</label>
                                <input
                                    type="text"
                                    className={styles.inputField}
                                    placeholder="42101-1234567-1"
                                    name="std_gd_cnic"
                                    value={formData.std_gd_cnic}
                                    onChange={handleCNICChange}
                                />
                            </div>

                            <div className={styles.inputGroup}>
                                <label className={styles.inputLabel}>Guardian's Mobile</label>
                                <input
                                    type="text"
                                    className={styles.inputField}
                                    placeholder="03001234567"
                                    name="std_gd_phone"
                                    value={formData.std_gd_phone}
                                    onChange={handleMobileNumber}
                                />
                            </div>

                            <div className={styles.inputGroup}>
                                <label className={styles.inputLabel}>Emergency Contact</label>
                                <input
                                    type="text"
                                    className={styles.inputField}
                                    placeholder="03001234567"
                                    name="std_gd_emphone"
                                    value={formData.std_gd_emphone}
                                    onChange={handleMobileNumber}
                                />
                            </div>

                            <div className={styles.inputGroup}>
                                <label className={styles.inputLabel}>Occupation</label>
                                <input
                                    type="text"
                                    className={styles.inputField}
                                    placeholder="Enter occupation"
                                    name="std_gd_occupation"
                                    value={formData.std_gd_occupation}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className={`${styles.inputGroup} ${styles.formGridHalf}`}>
                                <label className={styles.inputLabel}>Current Address</label>
                                <input
                                    type="text"
                                    className={styles.inputField}
                                    placeholder="Enter guardian address"
                                    name="std_gd_currentaddress"
                                    value={formData.std_gd_currentaddress}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                    </div>

                    <div className={styles.formActions}>
                        <button type="button" className={styles.cancelButton} onClick={() => router.back()}>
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
                            Save Student
                        </button>
                    </div>
                </form>
            </div>
        </SessionGuard>
    );
}
