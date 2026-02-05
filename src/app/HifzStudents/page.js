'use client';
import { useState, useEffect } from 'react';
import styles from './NazraStudents.module.css';
import { useRouter } from 'next/navigation';
import Link from 'next/link'
import SessionGuard from '../components/SessionGuard';
import { ShowHifzPageTo } from '../utils/constants'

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
                headers: { 'Content-Type': 'application/json' },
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
            const res = await fetch(`api/users?${params.toString()}`);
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
            student.roll_number.toLowerCase().includes(lowerCaseQuery) // Search by roll number
        );
    });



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
                const res = await fetch(`api/users`);
                const json = await res.json();
                console.log('json.data-->', json.data)
                setStudents(json.data ?? []);

            } catch (err) {
                console.error(err);
            }
        }, 100);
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

            <div className={styles.container}>
                <button
                    onClick={handleAddNewStudent}
                    className={styles.addButton}
                >
                    Add New Student
                </button>
                <h1 className={styles.heading}>Hafiz Students</h1>
                <h3 className={styles.Subheading} >Total Students: {students.length}</h3>
                <div className={styles.formGrid} style={{ display: 'flex', justifyContent: 'space-between', gap: '20px' }}>

                    <input
                        type="text"
                        className={styles.dropdown}
                        style={{ flex: 1 }}
                        placeholder="Search by name or roll number"
                        value={searchQuery} // Default value
                        onChange={(e) => handleSearchChange(e)} // Update the state on change
                    />

                    {/* Resident Dropdown */}
                    <select
                        className={styles.dropdown}
                        name="std_resident"
                        value={selectedResident}
                        onChange={handleResidentChange}
                        style={{ flex: 1 }}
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
                        style={{ flex: 1 }}
                    >
                        <option value="">Select Year</option>
                        {['2021', '2022', '2023', '2024', '2025', '2026'].map((year) => (
                            <option key={year} value={year}>{year}</option>
                        ))}
                    </select>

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
                                    <th>Name</th>
                                    <th>Father Name</th>
                                    <th>Class</th>
                                    <th>Phone Number</th>
                                    <th>Age</th>
                                    <th>Last Update</th>
                                    <th>View</th>
                                    <th>Edit</th>
                                    <th>ID Card</th>
                                    <th>Delete</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredStudents // Use the filtered array here
                                    .reverse()  // Reverse the filtered data if needed
                                    .map((student) => {
                                        // Extract day, month, and year from student.std_lastupdate
                                        const date = new Date(student.std_lastupdate);

                                        // Convert to Islamabad (Asia/Karachi) time zone
                                        const options = {
                                            timeZone: 'Asia/Karachi',
                                            hour12: true,  // For 12-hour format
                                            hour: '2-digit',
                                            minute: '2-digit',
                                            // second: '2-digit',
                                            day: '2-digit',
                                            month: '2-digit',
                                            year: 'numeric',
                                        };

                                        const formattedDate = new Intl.DateTimeFormat('en-GB', options).format(date);

                                        return (
                                            <tr key={student.id}>
                                                <td>{student.roll_number}</td>
                                                <td>{student.std_name}</td>
                                                <td>{student.std_fname}</td>
                                                <td>{student.std_class}</td>
                                                <td>{student.std_fphone}</td>
                                                <td>{student.std_age}</td>
                                                <td>{formattedDate}</td>

                                                {/* <td>{student.std_status == 1 ? 'Active' : 'Inactive'}</td> */}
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
                                                        title="Delete"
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
                                        );
                                    })}
                            </tbody>

                        </table>


                }


            </div>
        </SessionGuard>
    );
}
