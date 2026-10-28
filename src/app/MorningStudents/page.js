'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import SessionGuard from '../components/SessionGuard';
import { ShowMornPageTo } from '../utils/constants';
import styles from './MorningStudents.module.css';
import { getAuthHeaders } from '../utils/getAuthHeaders.js';

const YEARS = ['2021', '2022', '2023', '2024', '2025', '2026'];
const CLASSES = [
    { value: 'AlRawza', label: 'Al-Rawza Al-Arabiya' },
    { value: 'Oula', label: 'Oula (First Year)' },
    { value: 'Sania', label: 'Sania (Second Year)' },
    { value: 'Salisa', label: 'Salisa (Third Year)' },
    { value: 'Rabia', label: 'Rabia (Fourth Year)' },
    { value: 'Khamisa', label: 'Khamisa (Fifth Year)' },
    { value: 'Sadisa', label: 'Sadisa (Sixth Year)' },
    { value: 'Sabia', label: 'Sabia (Seventh Year)' },
    { value: 'Dorah', label: 'Dorah (Eighth Year)' },
];

export default function MorningStudents() {
    const router = useRouter();

    const [students, setStudents] = useState([]);
    const [popupVisible, setPopupVisible] = useState(false);
    const [popupMessage, setPopupMessage] = useState('');
    const [popupType, setPopupType] = useState('success');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedClass, setSelectedClass] = useState('');
    const [selectedYear, setSelectedYear] = useState('');
    const [selectedResident, setSelectedResident] = useState('');
    const [selectedPicture, setSelectedPicture] = useState('');
    const [loading, setLoading] = useState(false);

    const fetchFiltered = async () => {
        try {
            setLoading(true);

            const params = new URLSearchParams();
            if (selectedClass) params.set('class', selectedClass);
            if (selectedResident) params.set('resident', selectedResident);
            if (selectedYear) params.set('year', selectedYear);

            const res = await fetch(`api/morn_stds?${params.toString()}`, { headers: getAuthHeaders() });
            const json = await res.json();
            setStudents(json.data ?? []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFiltered();
    }, [selectedClass, selectedResident, selectedYear]);

    const handleSearchChange = (event) => {
        setSearchQuery(event.target.value);
    };

    const hasPicture = (student) => Boolean(String(student.std_picture || '').trim());

    const filteredStudents = students.filter((student) => {
        const query = searchQuery.toLowerCase();
        const name = String(student.std_name || '').toLowerCase();
        const rollNumber = String(student.roll_number || '').toLowerCase();

        if (selectedPicture === 'Uploaded' && !hasPicture(student)) return false;
        if (selectedPicture === 'Not Uploaded' && hasPicture(student)) return false;

        return name.includes(query) || rollNumber.includes(query);
    });

    const uploadedCount = filteredStudents.filter(hasPicture).length;
    const notUploadedCount = filteredStudents.length - uploadedCount;

    const visibleStudents = [...filteredStudents].reverse();

    const clearFilters = async () => {
        setSelectedClass('');
        setSelectedYear('');
        setSelectedResident('');
        setSelectedPicture('');
        setSearchQuery('');

        try {
            setLoading(true);
            const res = await fetch('api/morn_stds', { headers: getAuthHeaders() });
            const json = await res.json();
            setStudents(json.data ?? []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (student) => {
        if (!confirm(`Are you sure you want to delete student ID: ${student.roll_number}?`)) {
            return;
        }

        try {
            const response = await fetch('api/morn_stds', {
                method: 'DELETE',
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    roll_number: student.roll_number,
                    std_class: student.std_class,
                }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
            }

            const result = await response.json();

            if (result.success) {
                setPopupMessage(`Successfully deleted student ID ${student.roll_number}`);
                setPopupType('success');
                setPopupVisible(true);

                setTimeout(() => {
                    setPopupVisible(false);
                    fetchFiltered();
                }, 1800);
            } else {
                throw new Error(result.error || 'Failed to delete student.');
            }
        } catch (error) {
            console.error('Delete error:', error);
            setPopupMessage(error.message);
            setPopupType('error');
            setPopupVisible(true);

            setTimeout(() => {
                setPopupVisible(false);
            }, 3000);
        }
    };

    const handleAddNewStudent = () => {
        router.push('/MorningStudents/AddNewStdForm/');
    };

    const handleCombinedResult = () => {
        router.push('/MorningStudents/CombinedResult?class=Oula');
    };

    const handleView = (student) => {
        sessionStorage.setItem('viewStudent', JSON.stringify(student));
        const queryParams = new URLSearchParams({ id: student.id }).toString();
        router.push(`/MorningStudents/ViewProfile?${queryParams}`);
    };

    const handleEdit = (student) => {
        const queryParams = new URLSearchParams({ id: student.roll_number }).toString();
        router.push(`/MorningStudents/EditProfile?${queryParams}`);
    };

    const handleGenerateCard = (student) => {
        sessionStorage.setItem('viewStudent', JSON.stringify(student));
        const queryParams = new URLSearchParams({ id: student.id }).toString();
        router.push(`/MorningStudents/GenerateCard?${queryParams}`);
    };

    const formatLastUpdate = (value) => {
        if (!value) return 'N/A';

        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return 'N/A';

        return new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Karachi',
            hour12: true,
            hour: '2-digit',
            minute: '2-digit',
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
        }).format(date);
    };

    const getAdmissionYear = (value) => {
        if (!value) return 'N/A';

        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return 'N/A';

        return date.getFullYear();
    };

    return (
        <SessionGuard userRoll={ShowMornPageTo}>
            {popupVisible && (
                <div className={styles.popupOverlay}>
                    <div className={`${styles.popupBox} ${popupType === 'error' ? styles.errorBox : styles.successBox}`}>
                        <div className={styles.icon}>{popupType === 'error' ? '!' : 'OK'}</div>
                        <p>{popupMessage}</p>
                    </div>
                </div>
            )}

            <div className={styles.pageContainer}>
                <div className={styles.pageHeader}>
                    <div className={styles.headerContent}>
                        <div className={styles.headerLeft}>
                            <h1 className={styles.pageTitle}>Morning Students</h1>
                            <p className={styles.pageSubtitle}>Manage morning student records, classes, and details</p>
                        </div>
                        <div className={styles.headerRight}>
                            <div className={styles.totalStudentsCard}>
                                <div className={styles.studentCount}>{students.length}</div>
                                <div className={styles.studentLabel}>Total Students</div>
                            </div>
                            <button
                                onClick={handleCombinedResult}
                                className={styles.combinedResultBtn}
                                title="View یک ماہی combined result for Oula"
                            >
                                <svg className={styles.addBtnIcon} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                                    <polyline points="14 2 14 8 20 8"/>
                                    <line x1="16" y1="13" x2="8" y2="13"/>
                                    <line x1="16" y1="17" x2="8" y2="17"/>
                                    <polyline points="10 9 9 9 8 9"/>
                                </svg>
                                <span className={styles.addBtnText}>Combine Result</span>
                            </button>
                            <button
                                onClick={handleAddNewStudent}
                                className={styles.addNewBtn}
                                title="Add a new morning student"
                            >
                                <svg className={styles.addBtnIcon} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="12" y1="5" x2="12" y2="19"></line>
                                    <line x1="5" y1="12" x2="19" y2="12"></line>
                                </svg>
                                <span className={styles.addBtnText}>Add New Student</span>
                            </button>
                        </div>
                    </div>
                </div>

                <div className={styles.filtersCard}>
                    <div className={styles.filtersGrid}>
                        <div className={styles.filterGroup}>
                            <label htmlFor="searchInput" className={styles.filterLabel}>Search</label>
                            <div className={styles.searchInputWrapper}>
                                <svg className={styles.searchIcon} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="11" cy="11" r="8"></circle>
                                    <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                                </svg>
                                <input
                                    id="searchInput"
                                    type="text"
                                    className={styles.filterInput}
                                    placeholder="Name or roll number"
                                    value={searchQuery}
                                    onChange={handleSearchChange}
                                />
                            </div>
                        </div>

                        <div className={styles.filterGroup}>
                            <label htmlFor="classSelect" className={styles.filterLabel}>Darja</label>
                            <select
                                id="classSelect"
                                className={styles.filterSelect}
                                value={selectedClass}
                                onChange={(event) => setSelectedClass(event.target.value)}
                            >
                                <option value="">All Darja</option>
                                {CLASSES.map((classOption) => (
                                    <option key={classOption.value} value={classOption.value}>
                                        {classOption.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className={styles.filterGroup}>
                            <label htmlFor="residentSelect" className={styles.filterLabel}>Resident Status</label>
                            <select
                                id="residentSelect"
                                className={styles.filterSelect}
                                value={selectedResident}
                                onChange={(event) => setSelectedResident(event.target.value)}
                            >
                                <option value="">All Status</option>
                                <option value="Resident">Resident</option>
                                <option value="Non-Resident">Non-Resident</option>
                            </select>
                        </div>

                        <div className={styles.filterGroup}>
                            <label htmlFor="pictureSelect" className={styles.filterLabel}>Picture</label>
                            <select
                                id="pictureSelect"
                                className={styles.filterSelect}
                                value={selectedPicture}
                                onChange={(event) => setSelectedPicture(event.target.value)}
                            >
                                <option value="">All</option>
                                <option value="Uploaded">Uploaded</option>
                                <option value="Not Uploaded">Not Uploaded</option>
                            </select>
                        </div>

                        <div className={styles.filterGroup}>
                            <label htmlFor="yearSelect" className={styles.filterLabel}>Year</label>
                            <select
                                id="yearSelect"
                                className={styles.filterSelect}
                                value={selectedYear}
                                onChange={(event) => setSelectedYear(event.target.value)}
                            >
                                <option value="">All Years</option>
                                {YEARS.map((year) => (
                                    <option key={year} value={year}>{year}</option>
                                ))}
                            </select>
                        </div>

                        <div className={styles.filterGroup}>
                            <button className={styles.clearBtn} onClick={clearFilters} title="Clear all filters">
                                Clear All
                            </button>
                        </div>
                    </div>
                </div>

                <div className={styles.contentSection}>
                    {loading ? (
                        <div className={styles.loadingContainer}>
                            <div className={styles.loaderSpinner}></div>
                            <p className={styles.loaderText}>Loading students...</p>
                        </div>
                    ) : filteredStudents.length === 0 ? (
                        <div className={styles.emptyState}>
                            <div className={styles.emptyIcon}>No Data</div>
                            <h3 className={styles.emptyTitle}>No Students Found</h3>
                            <p className={styles.emptyDescription}>
                                {searchQuery || selectedClass || selectedResident || selectedYear || selectedPicture
                                    ? 'Try adjusting your filters to find what you are looking for.'
                                    : 'No morning students have been added yet. Click "Add New Student" to get started.'}
                            </p>
                            {(searchQuery || selectedClass || selectedResident || selectedYear || selectedPicture) && (
                                <button className={styles.resetBtn} onClick={clearFilters}>
                                    Reset Filters
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className={styles.resultInfo}>
                                Showing <strong>{filteredStudents.length}</strong> of <strong>{students.length}</strong> students
                                {' '}· Picture uploaded: <strong>{uploadedCount}</strong> · Not uploaded: <strong>{notUploadedCount}</strong>
                            </div>

                            <div className={styles.tableWrapper}>
                                <table className={styles.studentsTable}>
                                    <thead>
                                        <tr>
                                            <th>Roll No.</th>
                                            <th>Name</th>
                                            <th>Father Name</th>
                                            <th>Class</th>
                                            <th>Phone</th>
                                            <th>Age</th>
                                            <th>Residential</th>
                                            <th>Year</th>
                                            <th>Picture</th>
                                            {/* <th>Status</th> */}
                                            <th colSpan="4" className={styles.actionsHeader}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {visibleStudents.map((student) => (
                                            <tr key={student.id} className={styles.tableRow}>
                                                <td className={styles.rollNoCell}>{student.roll_number}</td>
                                                <td className={styles.nameCell}>{student.std_name}</td>
                                                <td>{student.std_fname}</td>
                                                <td>{student.std_class}</td>
                                                <td>{student.std_fphone}</td>
                                                <td>{student.std_age}</td>
                                                <td>{student.std_resident}</td>
                                                <td>{getAdmissionYear(student.std_Adm_date)}</td>
                                                <td>
                                                    <span className={`${styles.pictureBadge} ${hasPicture(student) ? styles.pictureUploaded : styles.pictureMissing}`}>
                                                        {hasPicture(student) ? 'Uploaded' : 'Not Uploaded'}
                                                    </span>
                                                </td>
                                                {/* <td>{student.std_status == 1 ? 'Active' : 'Inactive'}</td> */}
                                                <td className={styles.actionCell}>
                                                    <button className={`${styles.actionBtn} ${styles.viewBtn}`} onClick={() => handleView(student)} title="View student details" aria-label={`View ${student.std_name}`}>
                                                        👁️
                                                    </button>
                                                </td>
                                                <td className={styles.actionCell}>
                                                    <button className={`${styles.actionBtn} ${styles.editBtn}`} onClick={() => handleEdit(student)} title="Edit student information" aria-label={`Edit ${student.std_name}`}>
                                                        ✏️
                                                    </button>
                                                </td>
                                                <td className={styles.actionCell}>
                                                    <button className={`${styles.actionBtn} ${styles.cardBtn}`} onClick={() => handleGenerateCard(student)} title="Generate ID card" aria-label={`Generate ID card for ${student.std_name}`}>
                                                        🆔
                                                    </button>
                                                </td>
                                                <td className={styles.actionCell}>
                                                    <button className={`${styles.actionBtn} ${styles.deleteBtn}`} onClick={() => handleDelete(student)} title="Delete student record" aria-label={`Delete ${student.std_name}`}>
                                                        🗑️
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr className={styles.summaryRow}>
                                            <td colSpan="13">
                                                Total: <strong>{filteredStudents.length}</strong>
                                                <span className={`${styles.pictureBadge} ${styles.pictureUploaded}`}>Picture Uploaded: {uploadedCount}</span>
                                                <span className={`${styles.pictureBadge} ${styles.pictureMissing}`}>Picture Not Uploaded: {notUploadedCount}</span>
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>

                            <div className={styles.cardList}>
                                {visibleStudents.map((student) => (
                                    <article key={student.id} className={styles.studentCard}>
                                        <div className={styles.cardHeader}>
                                            <div>
                                                <p className={styles.cardLabel}>Roll No.</p>
                                                <p className={styles.cardValue}>{student.roll_number}</p>
                                            </div>
                                            <span className={styles.cardStatus}>{student.std_class}</span>
                                        </div>
                                        <div className={styles.cardBody}>
                                            <div className={styles.cardField}>
                                                <span className={styles.cardLabel}>Name</span>
                                                <span className={styles.cardValue}>{student.std_name}</span>
                                            </div>
                                            <div className={styles.cardField}>
                                                <span className={styles.cardLabel}>Father Name</span>
                                                <span className={styles.cardValue}>{student.std_fname}</span>
                                            </div>
                                            <div className={styles.cardRow}>
                                                <div className={styles.cardField}>
                                                    <span className={styles.cardLabel}>Phone</span>
                                                    <span className={styles.cardValue}>{student.std_fphone}</span>
                                                </div>
                                                <div className={styles.cardField}>
                                                    <span className={styles.cardLabel}>Age</span>
                                                    <span className={styles.cardValue}>{student.std_age}</span>
                                                </div>
                                            </div>
                                            <div className={styles.cardRow}>
                                                <div className={styles.cardField}>
                                                    <span className={styles.cardLabel}>Residential</span>
                                                    <span className={styles.cardValue}>{student.std_resident}</span>
                                                </div>
                                                <div className={styles.cardField}>
                                                    <span className={styles.cardLabel}>Status</span>
                                                    <span className={styles.cardValue}>{student.std_status == 1 ? 'Active' : 'Inactive'}</span>
                                                </div>
                                            </div>
                                            <div className={styles.cardField}>
                                                <span className={styles.cardLabel}>Picture</span>
                                                <span className={`${styles.pictureBadge} ${hasPicture(student) ? styles.pictureUploaded : styles.pictureMissing}`}>
                                                    {hasPicture(student) ? 'Uploaded' : 'Not Uploaded'}
                                                </span>
                                            </div>
                                            <div className={styles.cardField}>
                                                <span className={styles.cardLabel}>Last Update</span>
                                                <span className={styles.cardValue}>{formatLastUpdate(student.std_lastupdate || student.std_Adm_date)}</span>
                                            </div>
                                        </div>
                                        <div className={styles.cardActions}>
                                            <button className={`${styles.actionBtn} ${styles.viewBtn}`} onClick={() => handleView(student)} title="View" aria-label={`View ${student.std_name}`}>👁️</button>
                                            <button className={`${styles.actionBtn} ${styles.editBtn}`} onClick={() => handleEdit(student)} title="Edit" aria-label={`Edit ${student.std_name}`}>✏️</button>
                                            <button className={`${styles.actionBtn} ${styles.cardBtn}`} onClick={() => handleGenerateCard(student)} title="ID Card" aria-label={`ID Card for ${student.std_name}`}>🆔</button>
                                            <button className={`${styles.actionBtn} ${styles.deleteBtn}`} onClick={() => handleDelete(student)} title="Delete" aria-label={`Delete ${student.std_name}`}>🗑️</button>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </SessionGuard>
    );
}
