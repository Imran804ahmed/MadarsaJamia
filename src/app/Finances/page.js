'use client';
import { useState, useEffect } from 'react';
import styles from './Finances.module.css';
import { useRouter } from 'next/navigation';
import SessionGuard from '../components/SessionGuard';
import { ShowFinPageTo } from '../utils/constants'

export default function Finances() {
    const router = useRouter();

    const [students, setStudents] = useState([]);
    const [popupVisible, setPopupVisible] = useState(false);
    const [popupMessage, setPopupMessage] = useState('');
    const [popupType, setPopupType] = useState('success'); // 'success' | 'error'

    const [selectedClass, setSelectedClass] = useState('');
    const [selectedYear, setSelectedYear] = useState('');
    const [selectedResident, setSelectedResident] = useState('');
    const [loading, setLoading] = useState(false);

    // useEffect(() => {
    //     const fetchData = async () => {
    //         try {
    //             const data = await fetch('api/morn_stds');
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
        // fetchFiltered();
        fetchData()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fetchData = async () => {
        try {
            const data = await fetch(`api/finance/slips`)
            const response = await data.json()
            setStudents(response.data)
            console.log("response--->", response)

        } catch (error) {
            console.log(error)
        }
    }



    const fetchFiltered = async () => {
        try {
            const params = new URLSearchParams();

            if (selectedClass) params.set('class', selectedClass);
            if (selectedResident) params.set('resident', selectedResident);
            if (selectedYear) params.set('year', selectedYear); // e.g. "2025"
            console.log('selectedClass--->', selectedClass)
            console.log("params.toString()--->", params.toString())
            setLoading(true);
            const res = await fetch(`api/morn_stds?${params.toString()}`);
            const json = await res.json();
            console.log('json.data-->', json.data)
            setStudents(json.data ?? []);
            setLoading(false);
        } catch (err) {
            console.error(err);
        }
    };

    const handleSearch = () => {
        fetchFiltered();
    };

    const clearFilters = async () => {
        // Clear filters
        setSelectedClass('');
        setSelectedYear('');
        setSelectedResident('');

        // Trigger fetch with the cleared filters
        setTimeout(async () => {
            try {
                const res = await fetch(`api/morn_stds`);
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

        if (!confirm(`Are you sure you want to delete receipt Id: ${student?.receipt_no} , ${student?.sliper_name} ?`)) {
            return; // user cancelled
        }

        try {
            const response = await fetch('api/finance/slips', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: student.id }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
            }

            const result = await response.json();

            if (result.success) {
                setPopupMessage(`Successfully Deleted Receipt ID ${student.receipt_no}`);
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
        // router.push(`/Finances/AddNewReceipt/`);
        router.push(`/Finances/GenerateReceipt`);
        // router.push(`/Finances/AddNewStdForm/${'Newstd'}`);
    };

    // const handleView = (student) => {
    //     sessionStorage.setItem('viewStudent', JSON.stringify(student));
    //     router.push(`/Finances/ViewProfile/${student.id}`);
    // };

    const handleView = (student) => {
        sessionStorage.setItem('viewStudent', JSON.stringify(student));
        const userData = { id: student.id };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/Finances/ViewProfile?${queryParams}`);
    };

    // const handleEdit = (student) => {
    //     // router.push(`/HifzStudents/EditProfile/${id}`);
    //     router.push(`/Finances/EditProfile/${student.roll_number}`);
    // };

    const handleEdit = (student) => {
        const userData = { id: student.id };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/Finances/EditSlip?${queryParams}`);
    };

    const handleGenerateCard = (student) => {
        // const userData = { name: 'John Doe', email: 'john@example.com' };
        sessionStorage.setItem('viewStudent', JSON.stringify(student));
        // router.push(`/HifzStudents/ViewProfile/${student.id}`);
        const userData = { id: student.id };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/Finances/GenerateReceipt?${queryParams}`);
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
            userRoll={ShowFinPageTo}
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
                    Create Online Slip
                </button>
                <h1 className={styles.heading}>Donors</h1>

                {/* <div className={styles.formGrid}>
                   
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

                 
                    <select
                        className={styles.dropdown}
                        value={selectedYear}
                        onChange={handleYearChange}
                    >
                        <option value="">Select Year</option>
                        {['2021', '2022', '2023', '2024', '2025'].map((year) => (
                            <option key={year} value={year}>{year}</option>
                        ))}
                    </select>

                   

                    <dev>
                    
                        <button className={styles.searchButton} onClick={handleSearch}>
                            Search
                        </button>
                        <button
                            className={styles.ClearButton}
                            onClick={clearFilters}>
                            Clear All
                        </button>
                    </dev>
                </div> */}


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
                                    <th>Receipt No.</th>
                                    <th>Book No.</th>
                                    <th>Slip Method</th>
                                    <th>Date</th>
                                    <th>Full Name</th>
                                    {/* <th>Phone Number</th> */}
                                    <th>Amount</th>
                                    <th>Amount Purpose</th>
                                    <th>Amount Term</th>
                                    <th>Payment Method</th>
                                    <th>Receiver</th>
                                    {/* <th>View</th> */}
                                    <th>Edit</th>
                                    {/* <th>View</th> */}
                                    <th>Delete</th>
                                </tr>
                            </thead>
                            <tbody>
                                {[...students]  // Create a shallow copy of the students array
                                    .reverse()    // Reverse the copy of the array
                                    .map((student) => (
                                        <tr key={student.id}>
                                            <td>{student.receipt_no}</td>
                                            <td>{student.book_no}</td>
                                            <td>{student.slip_method
                                            }</td>
                                            <td>{student.slip_date ? new Date(student.slip_date).toLocaleDateString('en-GB') : '-'}</td>
                                            <td>{student.sliper_name}</td>
                                            {/* <td>{student.sliper_phone}</td> */}
                                            <td>{student.sliper_amount}</td>
                                            <td>{student.amount_purpose}</td>
                                            <td>{student.amount_term}</td>
                                            <td>{student.transac_method}</td>
                                            <td>{student.signature
                                            }</td>
                                            {/* 
                                            <td>
                                                <button
                                                    onClick={() => handleView(student)}
                                                    title="View"
                                                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 20 }}
                                                >
                                                    💼
                                                </button>
                                            </td> */}
                                            <td>
                                                <button
                                                    onClick={() => handleEdit(student)}
                                                    title="Edit"
                                                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 20 }}
                                                >
                                                    ✏️
                                                </button>
                                            </td>
                                            {/* <td>
                                                <button
                                                    onClick={() => handleGenerateCard(student)}
                                                    title="GenerateCard"
                                                    style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 20 }}
                                                >
                                                    🆔
                                                </button>
                                            </td> */}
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
