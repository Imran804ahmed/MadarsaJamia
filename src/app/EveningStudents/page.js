'use client';
import { useState, useEffect } from 'react';
import styles from './EveningStudents.module.css';
import { useRouter } from 'next/navigation';
import SessionGuard from '../components/SessionGuard';
import { ShowEvennPageTo } from '../utils/constants'

export default function EveningStudents() {
    const router = useRouter();

    const [students, setStudents] = useState([]);
    const [popupVisible, setPopupVisible] = useState(false);
    const [popupMessage, setPopupMessage] = useState('');
    const [popupType, setPopupType] = useState('success'); // 'success' | 'error'

    const [searchQuery, setSearchQuery] = useState("");  // For search input
    const [selectedClass, setSelectedClass] = useState('');
    const [selectedYear, setSelectedYear] = useState('');
    const [selectedResident, setSelectedResident] = useState('');
    const [loading, setLoading] = useState(false);

    // useEffect(() => {
    //     const fetchData = async () => {
    //         try {
    //             const data = await fetch('api/even_stds');
    //             const response = await data.json();
    //             setStudents(response.data);
    //             console.log("response--->", response);  
    //         } catch (error) {
    //             console.log(error);
    //         }
    //     }

    //     fetchData();
    // }, []);

    useEffect(() => {
        // initial load (all students)
        fetchFiltered();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fetchFiltered = async () => {
        try {
            const params = new URLSearchParams();

            if (selectedClass) params.set('class', selectedClass);
            if (selectedResident) params.set('resident', selectedResident);
            if (selectedYear) params.set('year', selectedYear); // e.g. "2025"
            console.log('selectedClass--->', selectedClass)
            console.log("params.toString()--->", params.toString())
            setLoading(true);
            const res = await fetch(`api/even_stds?${params.toString()}`);
            const json = await res.json();
            console.log('json.data-->', json.data)
            setStudents(json.data ?? []);
            setLoading(false);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchFiltered();
    }, [selectedClass, selectedResident, selectedYear]);

    const handleSearchChange = (event) => {
        const query = event.target.value;
        setSearchQuery(query); // Update the local state with the search query
    };

    // Filtered students based on the search query
    const filteredStudents = students.filter((student) => {
        const lowerCaseQuery = searchQuery.toLowerCase();
        return (
            student.std_name.toLowerCase().includes(lowerCaseQuery) || // Search by name
            student.roll_number.toLowerCase().includes(lowerCaseQuery) // Search by roll number
        );
    });

    // const handleSearch = () => {
    //     // fetchFiltered();
    // };

    const clearFilters = async () => {
        // Clear filters
        setSelectedClass('');
        setSelectedYear('');
        setSelectedResident('');
        setSearchQuery('')

        // Trigger fetch with the cleared filters
        setTimeout(async () => {
            try {
                const res = await fetch(`api/even_stds`);
                const json = await res.json();
                console.log('json.data-->', json.data)
                setStudents(json.data ?? []);
            } catch (err) {
                console.error(err);
            }
        }, 100);
    };

    const handleDelete = async (student) => {
        console.log("student---->", student)

        if (!confirm(`Are you sure you want to delete student ID: ${student.roll_number}?`)) {
            return; // user cancelled
        }

        try {
            const response = await fetch('api/even_stds', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ roll_number: student.roll_number, std_class: student.std_class }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
            }

            const result = await response.json();

            if (result.success) {
                setPopupMessage(`Successfully Deleted student ID ${student.roll_number}`);
                setPopupType('success');
                setPopupVisible(true);

                setTimeout(() => {
                    setPopupVisible(false);
                    window.location.reload();  // Reload page after successful deletion
                }, 2000);
            } else {
                alert(`Failed to delete student: ${result.error}`);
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
        console.log("Add New Student button clicked");
        router.push(`/EveningStudents/AddNewStdForm/`);
        // router.push(`/EveningStudents/AddNewStdForm/${'Newstd'}`);
    };

    // const handleView = (student) => {
    //     sessionStorage.setItem('viewStudent', JSON.stringify(student));
    //     router.push(`/EveningStudents/ViewProfile/${student.id}`);
    // };

    const handleView = (student) => {
        sessionStorage.setItem('viewStudent', JSON.stringify(student));
        const userData = { id: student.id };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/EveningStudents/ViewProfile?${queryParams}`);
    };

    // const handleEdit = (student) => {
    //     // router.push(`/HifzStudents/EditProfile/${id}`);
    //     router.push(`/EveningStudents/EditProfile/${student.roll_number}`);
    // };

    const handleEdit = (student) => {
        const userData = { id: student.roll_number };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/EveningStudents/EditProfile?${queryParams}`);
    };

    const handleGenerateCard = (student) => {
        // const userData = { name: 'John Doe', email: 'john@example.com' };
        sessionStorage.setItem('viewStudent', JSON.stringify(student));
        // router.push(`/HifzStudents/ViewProfile/${student.id}`);
        const userData = { id: student.id };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/EveningStudents/GenerateCard?${queryParams}`);
    };

    const handleClassChange = (e) => {
        setSelectedClass(e.target.value);
    };

    const handleYearChange = (e) => {
        setSelectedYear(e.target.value);
    };
    const handleResidentChange = (e) => {
        setSelectedResident(e.target.value);
    };


    return (
        <SessionGuard
            userRoll={ShowEvennPageTo}
        >
            {popupVisible && (
                <div className={styles.popupOverlay}>
                    <div className={`${styles.popupBox} ${popupType === 'error' ? styles.errorBox : styles.successBox}`}>
                        {popupType === 'success' && <div className={styles.icon}>✅</div>}
                        {popupType === 'error' && <div className={styles.icon}>❌</div>}
                        <p>{popupMessage}</p>
                    </div>
                </div>
            )}

            <div className={styles.container}>
                <button
                    onClick={handleAddNewStudent}
                    className={styles.addButton}
                >
                    Add New Student
                </button>
                <h1 className={styles.heading}>Evening Students</h1>
                <h3 className={styles.Subheading} >Total Students: {students.length}</h3>
                  <div className={styles.formGrid} 
                //   style={{ display: 'flex', justifyContent: 'space-between', gap: '20px' }}
                  >
                    {/* Class Dropdown */}

                    <input
                        type="text"
                        className={styles.dropdown}
                        style={{  width: '280px', }}
                        placeholder="Search by name or roll number"
                        value={searchQuery} // Default value
                        onChange={(e) => handleSearchChange(e)} // Update the state on change
                    />

                    <select
                        className={styles.dropdown}
                        value={selectedClass}
                        onChange={handleClassChange}
                    >
                        <option value="">Select Darja</option>
                        <option value="Oula">Oula (First Year)</option>
                        <option value="Sania">Sania (Second Year)</option>
                        <option value="Salisa">Salisa (Third Year)</option>
                        <option value="Rabia">Rabia (Fourth Year)</option>
                        <option value="Khamisa">Khamisa (Fifth Year)</option>
                        <option value="Sadisa">Sadisa (Sixth Year)</option>
                        <option value="Sabia">Sabia (Seventh Year)</option>
                        <option value="Dorah">Dorah (Eighth Year)</option>
                    </select>

                    {/* Resident Dropdown */}
                    <select
                        className={styles.dropdown}
                        name="std_resident"
                        value={selectedResident}
                        onChange={handleResidentChange}
                    >
                        <option value="">Select Resident Status</option>
                        <option value="Resident">Resident</option>
                        <option value="Non-Resident">Non-Resident</option>
                    </select>

                    {/* Year Dropdown */}
                    <select
                        className={styles.dropdown}
                        value={selectedYear}
                        onChange={handleYearChange}
                    >
                        <option value="">Select Year</option>
                        {['2021', '2022', '2023', '2024', '2025','2026'].map((year) => (
                            <option key={year} value={year}>{year}</option>
                        ))}
                    </select>

                    {/* <button className={styles.clearButton} 
                    onClick={clearFilters}
                    >
                        Clear Filters
                    </button> */}

                     {/* Clear Button */}
                    <div style={{ flex: 1 }}>
                        <button
                            className={styles.ClearButton}
                            onClick={clearFilters}
                        >
                            Clear All
                        </button>
                    </div>
                </div>


                {
                    loading ?

                        <div className={styles.loader}>
                            <img
                                src="/portal/1203.gif"
                                // src="https://miro.medium.com/v2/resize:fit:1400/0*4Gzjgh9Y7Gu8KEtZ.gif"
                                alt="Loading..."
                                style={{ width: '50%', height: '50%' }} // Adjust size as needed
                            />
                        </div>
                        :

                        <table className={styles.table}>
                            <thead>
                                <tr>
                                    <th>Roll No.</th>
                                    <th>Full Name</th>
                                    <th>Father Name</th>
                                    <th>Class</th>
                                    <th>Phone Number</th>
                                    <th>Age</th>
                                    <th>Residential</th>
                                    <th>Year</th>
                                    <th>Status</th>
                                    <th>View</th>
                                    <th>Edit</th>
                                    <th>ID Card</th>
                                    <th>Delete</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredStudents// Create a shallow copy of the students array
                                    .reverse()    // Reverse the copy of the array
                                    .map((student) => (
                                        <tr key={student.id}>
                                            <td>{student.roll_number}</td>
                                            <td>{student.std_name}</td>
                                            <td>{student.std_fname}</td>
                                            <td>{student.std_class}</td>
                                            <td>{student.std_fphone}</td>
                                            <td>{student.std_age}</td>
                                            <td>{student.std_resident}</td>
                                            <td>{new Date(student.std_Adm_date).getFullYear()}</td>
                                            <td>{student.std_status == 1 ? 'Active' : 'Inactive'}</td>
                                            <td>
                                                <button
                                                    onClick={() => handleView(student)}
                                                    title="View"
                                                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 20 }}
                                                >
                                                    💼
                                                </button>
                                            </td>
                                            <td>
                                                <button
                                                    onClick={() => handleEdit(student)}
                                                    title="Edit"
                                                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 20 }}
                                                >
                                                    ✏️
                                                </button>
                                            </td>
                                            <td>
                                                <button
                                                    onClick={() => handleGenerateCard(student)}
                                                    title="GenerateCard"
                                                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 20 }}
                                                >
                                                    🆔
                                                </button>
                                            </td>
                                            <td>
                                                <button
                                                    onClick={() => handleDelete(student)}
                                                    title="Delete"
                                                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 20 }}
                                                >
                                                    🗑️
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                }
            </div>
        </SessionGuard>
    );
}
