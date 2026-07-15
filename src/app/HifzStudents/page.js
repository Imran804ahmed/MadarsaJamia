'use client';
import { useState, useEffect } from 'react';
import styles from './HifzStudents.module.css';
import { useRouter } from 'next/navigation';
import Link from 'next/link'
import SessionGuard from '../components/SessionGuard';
import { ShowHifzPageTo } from '../utils/constants'
import { getAuthHeaders } from '../utils/getAuthHeaders.js';

export default function NazraStudents() {
    const router = useRouter();

    const [students, setStudents] = useState([])
    const [popupVisible, setPopupVisible] = useState(false);
    const [popupMessage, setPopupMessage] = useState('');
    const [popupType, setPopupType] = useState('success'); // 'success' | 'error'

    const [searchQuery, setSearchQuery] = useState("");  // For search input
    const [selectedYear, setSelectedYear] = useState('');
    const [selectedResident, setSelectedResident] = useState('');
    const [loading, setLoading] = useState(false);
    const [sortConfig, setSortConfig] = useState({ key: 'roll_number', direction: 'desc' });

    // useEffect(() => {
    //     const fetchData = async () => {
    //         try {
    //             const data = await fetch('api/users')
    //             const response = await data.json()
    //             setStudents(response.data)
    //             console.log("response--->", response)

    //         } catch (error) {
    //             console.log(error)
    //         }
    //     }

    //     fetchData()

    // }, [])


    const handleDelete = async (student) => {
        if (!confirm(`Are you sure you want to delete student ID: ${student.roll_number}?`)) {
            return; // user cancelled
        }

        try {
            const response = await fetch('api/users', {
                method: 'DELETE',
                headers: getAuthHeaders(),
                body: JSON.stringify({ roll_number: student.roll_number }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
            }

            const result = await response.json();

            if (result.success) {
                // alert(`Deleted student ID: ${student.roll_number}`);
                setPopupMessage(`Successfully Deleted student ID ${student.roll_number}`);
                setPopupType('success');
                setPopupVisible(true);

                setTimeout(() => {
                    setPopupVisible(false);
                    // router.back();
                    window.location.reload();  // Reload page after successful deletion
                }, 2000);

            } else {
                alert(`Failed to delete student: ${result.error}`);
            }
        } catch (error) {
            console.error('Delete error:', error);
            console.error('Delete error message:', error.message);
            setPopupMessage(error.message);
            setPopupType('error');
            setPopupVisible(true);

            setTimeout(() => {
                setPopupVisible(false);
            }, 3000);
            // alert('An error occurred while deleting the student.');
        }
    };




    // const students = [
    //     { id: 1, name: 'Ahmed Khan', fatherName: 'Tariq Khan', class: 'Nazrah', rollNumber: 1001, status: 'Active' },
    //     { id: 2, name: 'Zain Ali', fatherName: 'Imran Ali', class: 'Nazrah', rollNumber: 1002, status: 'Inactive' },
    //     { id: 3, name: 'Hassan Raza', fatherName: 'Raza Hussain', class: 'Nazrah', rollNumber: 1003, status: 'Active' },
    //     // other students...
    // ];

    // const handleView = (student) => {
    //     sessionStorage.setItem('viewStudent', JSON.stringify(student));
    //     router.push(`/HifzStudents/ViewProfile/${student.id}`);
    // };

    const handleView = (student) => {
        // const userData = { name: 'John Doe', email: 'john@example.com' };
        sessionStorage.setItem('viewStudent', JSON.stringify(student));
        // router.push(`/HifzStudents/ViewProfile/${student.id}`);
        const userData = { id: student.id };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/HifzStudents/ViewProfile?${queryParams}`);
    };
    const handleGenerateCard = (student) => {
        // const userData = { name: 'John Doe', email: 'john@example.com' };
        sessionStorage.setItem('viewStudent', JSON.stringify(student));
        // router.push(`/HifzStudents/ViewProfile/${student.id}`);
        const userData = { id: student.id };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/HifzStudents/GenerateCard?${queryParams}`);
    };

    const handleEdit = (student) => {
        // const userData = { name: 'John Doe', email: 'john@example.com' };
        const userData = { id: student.roll_number };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/HifzStudents/EditProfile?${queryParams}`);
    };

    const handleAddNewStudent = () => {
        console.log("Add New Student button clicked");
        router.push(`/HifzStudents/AddNewStdForm/`);
        // router.push(`/HifzStudents/AddNewStdForm/${'Newstd'}`);
    };


    useEffect(() => {

        console.log("useEffect run------------>");
        const fetchFilteredData = async () => {
            setLoading(true);  // Step 2: Set loading to true before API call
            await fetchFiltered();
            setLoading(false);  // Step 3: Set loading to false once the data is fetched
        };
        // fetchFilteredData();

        fetchFilteredData();
        // setTimeout(() => {
        //     console.log("Fetch Done after timeout------------>");
        // }, 3000); // 5000ms = 5 seconds
    }, []);



    const fetchFiltered = async () => {
        try {
            const params = new URLSearchParams();
            if (selectedResident) params.set('resident', selectedResident);
            if (selectedYear) params.set('year', selectedYear); // e.g. "2025"
            // if (searchQueryByRollNo) params.set('byrollno', searchQueryByRollNo); // e.g. "2025"
            // if (searchQueryByName) params.set('byName', searchQueryByName); // e.g. "2025"

            console.log("params.toString()--->", params.toString())
            const res = await fetch(`api/users?${params.toString()}`, { headers: getAuthHeaders() });
            const json = await res.json();
            console.log('json.data-->', json.data)
            setStudents(json.data ?? []);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchFiltered();
    }, [selectedResident, selectedYear]);

    // const handleSearch = () => {
    //     fetchFiltered();
    // };
    // Handler for search input change
    const handleSearchChange = (event) => {
        const query = event.target.value;
        setSearchQuery(query); // Update the local state with the search query
    };

    // Filtered students based on the search query
    const filteredStudents = students.filter((student) => {
        const lowerCaseQuery = searchQuery.toLowerCase();
        return (
            student.std_name.toLowerCase().includes(lowerCaseQuery) || // Search by name
            student.roll_number.toLowerCase().includes(lowerCaseQuery) || // Search by roll number
            (student.std_sponser || '').toLowerCase().includes(lowerCaseQuery) // Search by sponsor name
        );
    });

    const visibleStudents = [...filteredStudents].sort((a, b) => {
        const direction = sortConfig.direction === 'asc' ? 1 : -1;

        if (sortConfig.key === 'std_lastupdate') {
            return (new Date(a.std_lastupdate || 0) - new Date(b.std_lastupdate || 0)) * direction;
        }

        const cmp = String(a[sortConfig.key] || '').localeCompare(String(b[sortConfig.key] || ''), undefined, { numeric: true });
        return cmp * direction;
    });

    const handleSort = (key) => {
        setSortConfig((current) => ({
            key,
            direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
        }));
    };

    const getSortLabel = (key) => {
        if (sortConfig.key !== key) {
            return '';
        }

        return sortConfig.direction === 'asc' ? ' ↑' : ' ↓';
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

    const handleYearChange = (e) => {
        setSelectedYear(e.target.value);
    };
    const handleResidentChange = (e) => {
        setSelectedResident(e.target.value);
    };

    const clearFilters = async () => {
        // Clear filters

        setSelectedYear('');
        setSelectedResident('');
        setSearchQuery('')

        // Trigger fetch with the cleared filters
        setTimeout(async () => {
            try {
                const res = await fetch(`api/users`, { headers: getAuthHeaders() });
                const json = await res.json();
                console.log('json.data-->', json.data)
                setStudents(json.data ?? []);

            } catch (err) {
                console.error(err);
            }
        }, 100);
    };

    return (
        <SessionGuard userRoll={ShowHifzPageTo}>
            {/* Custom Popup Notification */}
            {popupVisible && (
                <div className={styles.popupOverlay}>
                    <div className={`${styles.popupBox} ${popupType === 'error' ? styles.errorBox : styles.successBox}`}>
                        {popupType === 'success' && <div className={styles.icon}>✅</div>}
                        {popupType === 'error' && <div className={styles.icon}>❌</div>}
                        <p>{popupMessage}</p>
                    </div>
                </div>
            )}

            <div className={styles.pageContainer}>
                {/* Page Header */}
                <div className={styles.pageHeader}>
                    <div className={styles.headerContent}>
                        <div className={styles.headerLeft}>
                            <h1 className={styles.pageTitle}>Hifz Students</h1>
                            <p className={styles.pageSubtitle}>Manage Hifz student records, classes, and details</p>
                        </div>
                        <div className={styles.headerRight}>
                            <div className={styles.totalStudentsCard}>
                                <div className={styles.studentCount}>{students.length}</div>
                                <div className={styles.studentLabel}>Total Students</div>
                            </div>
                            <button
                                onClick={handleAddNewStudent}
                                className={styles.addNewBtn}
                                title="Add a new Hifz student"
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

                {/* Filters Section */}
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
                                    placeholder="Name, roll number, or sponsor name"
                                    value={searchQuery}
                                    onChange={(e) => handleSearchChange(e)}
                                />
                            </div>
                        </div>

                        <div className={styles.filterGroup}>
                            <label htmlFor="residentSelect" className={styles.filterLabel}>Resident Status</label>
                            <select
                                id="residentSelect"
                                className={styles.filterSelect}
                                value={selectedResident}
                                onChange={handleResidentChange}
                            >
                                <option value="">All Status</option>
                                <option value="Resident">Resident</option>
                                <option value="Non-Resident">Non-Resident</option>
                            </select>
                        </div>

                        <div className={styles.filterGroup}>
                            <label htmlFor="yearSelect" className={styles.filterLabel}>Year</label>
                            <select
                                id="yearSelect"
                                className={styles.filterSelect}
                                value={selectedYear}
                                onChange={handleYearChange}
                            >
                                <option value="">All Years</option>
                                {['2021', '2022', '2023', '2024', '2025', '2026'].map((year) => (
                                    <option key={year} value={year}>{year}</option>
                                ))}
                            </select>
                        </div>

                        <div className={styles.filterGroup}>
                            <button
                                className={styles.clearBtn}
                                onClick={clearFilters}
                                title="Clear all filters"
                            >
                                Clear All
                            </button>
                        </div>
                    </div>
                </div>

                {/* Content Section */}
                <div className={styles.contentSection}>
                    {loading ? (
                        <div className={styles.loadingContainer}>
                            <div className={styles.loaderSpinner}></div>
                            <p className={styles.loaderText}>Loading students...</p>
                        </div>
                    ) : filteredStudents.length === 0 ? (
                        <div className={styles.emptyState}>
                            <div className={styles.emptyIcon}>📚</div>
                            <h3 className={styles.emptyTitle}>No Students Found</h3>
                            <p className={styles.emptyDescription}>
                                {searchQuery || selectedResident || selectedYear
                                    ? 'Try adjusting your filters to find what you\'re looking for.'
                                    : 'No Hifz students have been added yet. Click "Add New Student" to get started.'}
                            </p>
                            {(searchQuery || selectedResident || selectedYear) && (
                                <button
                                    className={styles.resetBtn}
                                    onClick={clearFilters}
                                >
                                    Reset Filters
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className={styles.resultInfo}>
                                Showing <strong>{filteredStudents.length}</strong> of <strong>{students.length}</strong> students
                            </div>
                            <div className={styles.tableWrapper}>
                                <table className={styles.studentsTable}>
                                    <thead>
                                        <tr>
                                            <th>
                                                <button type="button" className={styles.sortButton} onClick={() => handleSort('roll_number')}>
                                                    Roll No.{getSortLabel('roll_number')}
                                                </button>
                                            </th>
                                            <th>
                                                <button type="button" className={styles.sortButton} onClick={() => handleSort('std_name')}>
                                                    Name{getSortLabel('std_name')}
                                                </button>
                                            </th>
                                            <th>Father Name</th>
                                            <th>
                                                <button type="button" className={styles.sortButton} onClick={() => handleSort('std_sponser')}>
                                                    Sponsor Name{getSortLabel('std_sponser')}
                                                </button>
                                            </th>
                                            <th>Phone</th>
                                            <th>Age</th>
                                            <th>
                                                <button type="button" className={styles.sortButton} onClick={() => handleSort('std_lastupdate')}>
                                                    Last Update{getSortLabel('std_lastupdate')}
                                                </button>
                                            </th>
                                            <th colSpan="4" className={styles.actionsHeader}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {visibleStudents.map((student) => {
                                            const formattedDate = formatLastUpdate(student.std_lastupdate);

                                            return (
                                                <tr key={student.id} className={styles.tableRow}>
                                                    <td className={styles.rollNoCell}>{student.roll_number}</td>
                                                    <td className={styles.nameCell}>{student.std_name}</td>
                                                    <td>{student.std_fname}</td>
                                                    <td>{student.std_sponser}</td>
                                                    <td>{student.std_fphone}</td>
                                                    <td>{student.std_age}</td>
                                                    <td>{formattedDate}</td>
                                                    <td className={styles.actionCell}>
                                                        <button
                                                            className={`${styles.actionBtn} ${styles.viewBtn}`}
                                                            onClick={() => handleView(student)}
                                                            title="View student details"
                                                            aria-label={`View ${student.std_name}`}
                                                        >
                                                            👁️
                                                        </button>
                                                    </td>
                                                    <td className={styles.actionCell}>
                                                        <button
                                                            className={`${styles.actionBtn} ${styles.editBtn}`}
                                                            onClick={() => handleEdit(student)}
                                                            title="Edit student information"
                                                            aria-label={`Edit ${student.std_name}`}
                                                        >
                                                            ✏️
                                                        </button>
                                                    </td>
                                                    <td className={styles.actionCell}>
                                                        <button
                                                            className={`${styles.actionBtn} ${styles.cardBtn}`}
                                                            onClick={() => handleGenerateCard(student)}
                                                            title="Generate ID card"
                                                            aria-label={`Generate ID card for ${student.std_name}`}
                                                        >
                                                            🆔
                                                        </button>
                                                    </td>
                                                    <td className={styles.actionCell}>
                                                        <button
                                                            className={`${styles.actionBtn} ${styles.deleteBtn}`}
                                                            onClick={() => handleDelete(student)}
                                                            title="Delete student record"
                                                            aria-label={`Delete ${student.std_name}`}
                                                        >
                                                            🗑️
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                            <div className={styles.cardList}>
                                {visibleStudents.map((student) => {
                                    const formattedDate = formatLastUpdate(student.std_lastupdate);

                                    return (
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
                                                <div className={styles.cardField}>
                                                    <span className={styles.cardLabel}>Last Update</span>
                                                    <span className={styles.cardValue}>{formattedDate}</span>
                                                </div>
                                            </div>
                                            <div className={styles.cardActions}>
                                                <button className={`${styles.actionBtn} ${styles.viewBtn}`} onClick={() => handleView(student)} title="View" aria-label={`View ${student.std_name}`}>
                                                    👁️
                                                </button>
                                                <button className={`${styles.actionBtn} ${styles.editBtn}`} onClick={() => handleEdit(student)} title="Edit" aria-label={`Edit ${student.std_name}`}>
                                                    ✏️
                                                </button>
                                                <button className={`${styles.actionBtn} ${styles.cardBtn}`} onClick={() => handleGenerateCard(student)} title="ID Card" aria-label={`ID Card for ${student.std_name}`}>
                                                    🆔
                                                </button>
                                                <button className={`${styles.actionBtn} ${styles.deleteBtn}`} onClick={() => handleDelete(student)} title="Delete" aria-label={`Delete ${student.std_name}`}>
                                                    🗑️
                                                </button>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </SessionGuard>
    );
}
