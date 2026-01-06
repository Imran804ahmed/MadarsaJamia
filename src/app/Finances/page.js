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

    const [selectedDept, setSelectedDept] = useState('');
    const [selectedYear, setSelectedYear] = useState('');
    const [selectedPayTerm, setSelectedPayTerm] = useState('');
    const [complexJamiaAliTotal, setComplexJamiaAliTotal] = useState('');
    const [complexJamiaAliTotalSubTotal, setComplexJamiaAliTotalSubTotal] = useState(null);
    const [madarsaJamiaAliTotal, setMadarsaJamiaAliTotal] = useState('');
    const [madarsaJamiaAliSubTotal, setMadarsaJamiaAliSubTotal] = useState(null);
    const [fikreakhiratTotal, setFikreakhiratTotal] = useState('');
    const [fikreakhiratSubTotal, setFikreakhiratSubTotal] = useState(null);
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

    // useEffect(() => {
    //     // setSubTotal(null)
    //     fetchFiltered();

    // }, [selectedPayTerm]);

    // useEffect(() => {
    //     // setSubTotal(null)
    //     fetchFiltered();

    // }, [selectedDept]);

    // useEffect(() => {
    //     // setSubTotal(null)
    //     fetchFiltered();

    // }, [selectedYear]);

    useEffect(() => {
        // setSubTotal(null)
        if (selectedDept) {

            fetchFiltered();
        }
        else if (selectedPayTerm) {
            fetchFiltered();
        }

    }, [selectedDept, selectedPayTerm, selectedYear]);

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

            // Filter entries where slip_method is "Complex Jamia Ali"
            const complexJamiaAliEntries = response.data.filter(entry => entry.slip_method === 'Complex Jamia Ali');

            // Calculate the total amount
            const totalAmount = complexJamiaAliEntries.reduce((total, entry) => {
                // Clean up the amount, remove commas if any, then convert to float
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0); // Initial total value is 0

            // Pass the formatted amount to setComplexJamiaAliTotal
            setComplexJamiaAliTotal(new Intl.NumberFormat().format(totalAmount));



            // Filter entries where slip_method is "Complex Jamia Ali"
            const madarsaJamiaAliEntries = response.data.filter(entry => entry.slip_method === 'Madarsa Jamia Ali');

            // Calculate the total amount
            const total_Amount_Jamia = madarsaJamiaAliEntries.reduce((total, entry) => {
                // Convert sliper_amount to integer and add to total
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0); // Initial total value is 0

            // console.log("Total madarsaJamiaAliEntries:", total_Amount_Jamia);
            setMadarsaJamiaAliTotal(new Intl.NumberFormat().format(total_Amount_Jamia))


            // Filter entries where slip_method is "Complex Jamia Ali"
            const fikreakhiratEntries = response.data.filter(entry => entry.slip_method === 'Fikreakhirat Welfare');

            // Calculate the total amount
            const total_Amount_Fik = fikreakhiratEntries.reduce((total, entry) => {
                // Convert sliper_amount to integer and add to total
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0); // Initial total value is 0

            // console.log("Total fikreakhiratEntries:", total_Amount_Jamia);
            setFikreakhiratTotal(new Intl.NumberFormat().format(total_Amount_Fik))




            setStudents(response.data)
            console.log("response--->", response)

        } catch (error) {
            console.log(error)
        }
    }



    const fetchFiltered = async () => {
        try {
            const params = new URLSearchParams();

            if (selectedDept) params.set('dept', selectedDept);
            if (selectedPayTerm) params.set('payterm', selectedPayTerm);
            if (selectedYear) params.set('year', selectedYear); // e.g. "2025"
            console.log('selectedDept--->', selectedDept)
            console.log("params.toString()--->", params.toString())
            setLoading(true);
            const res = await fetch(`api/finance/slips?${params.toString()}`);
            const json = await res.json();
            console.log('json.data-->', json.data)
            setStudents(json.data ?? []);

            const complexJamiaAliEntries = json.data.filter(entry => entry.slip_method === 'Complex Jamia Ali');
            const madarsaJamiaAliEntries = json.data.filter(entry => entry.slip_method === 'Madarsa Jamia Ali');
            const fikreakhiratEntries = json.data.filter(entry => entry.slip_method === 'Fikreakhirat Welfare');
            console.log("complexJamiaAliEntries---->", complexJamiaAliEntries)
            if (selectedDept == 'Complex Jamia Ali' && complexJamiaAliEntries && selectedPayTerm) {

                // Calculate the total amount
                const totalAmount = complexJamiaAliEntries.reduce((total, entry) => {
                    // Clean up the amount, remove commas if any, then convert to float
                    const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                    return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
                }, 0); // Initial total value is 0

                // Pass the formatted amount to setComplexJamiaAliTotal
                console.log("complexJamiaAliEntriesAmount--->", totalAmount)
                setComplexJamiaAliTotalSubTotal(new Intl.NumberFormat().format(totalAmount));
            }
            else if (selectedDept == 'Madarsa Jamia Ali' && madarsaJamiaAliEntries && selectedPayTerm) {

                // Calculate the total amount
                const totalAmount = madarsaJamiaAliEntries.reduce((total, entry) => {
                    // Clean up the amount, remove commas if any, then convert to float
                    const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                    return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
                }, 0); // Initial total value is 0

                console.log("madarsaJamiaAliEntriestotalAmount--->", totalAmount)
                // Pass the formatted amount to setComplexJamiaAliTotal
                setMadarsaJamiaAliSubTotal(new Intl.NumberFormat().format(totalAmount));
            }
            else if (selectedDept == 'Fikreakhirat Welfare' && fikreakhiratEntries && selectedPayTerm) {

                // Calculate the total amount
                const totalAmount = fikreakhiratEntries.reduce((total, entry) => {
                    // Clean up the amount, remove commas if any, then convert to float
                    const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                    return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
                }, 0); // Initial total value is 0

                console.log("fikreakhiratEntriestotalAmount--->", totalAmount)
                // Pass the formatted amount to setComplexJamiaAliTotal
                setFikreakhiratSubTotal(new Intl.NumberFormat().format(totalAmount));
            }

            else {
                setComplexJamiaAliTotalSubTotal(null)
                setMadarsaJamiaAliSubTotal(null)
                setFikreakhiratSubTotal(null)
            }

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
        setSelectedDept('');
        setSelectedYear('');
        setSelectedPayTerm('');

        // Trigger fetch with the cleared filters
        setTimeout(async () => {
            try {
                const data = await fetch(`api/finance/slips`)
                const response = await data.json()
                setStudents(response.data)
                console.log("response--->", response)

            } catch (error) {
                console.log(error)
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

    const handleDeptChange = (e) => {
        setSelectedDept(e.target.value);
    };

    const handleYearChange = (e) => {
        setSelectedYear(e.target.value);
    };
    const handlePayTermChange = (e) => {
        setSelectedPayTerm(e.target.value);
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
                {/* <button
                    onClick={handleAddNewStudent}
                    className={styles.addButton}
                >
                    Create Online Slip
                </button> */}
                {/* <h1 className={styles.heading}>Donors</h1> */}

                <div className={styles.cardsContainerTop}>
                    <div
                        className={styles.cardTop}
                        style={{
                            width: '100%',
                            backgroundColor: '#c0392b',
                        }}
                    >
                        <div
                            className={styles.cardContentTop}
                            style={{ color: 'white', padding: '0px', backgroundColor: '#791105ff', padding: '5px' }}
                        >
                            <h3>Complex Jamia Ali</h3>
                        </div>

                        <div style={{ padding: '10px' }}>

                            <div className={styles.cardContentTop}
                                style={{ display: 'flex', color: 'white', padding: '0px', alignItems: 'center', justifyContent: 'center' }}>

                                <div style={{ width: '50%' }}>
                                    <h2>Grand Total:</h2>
                                </div>

                                <div style={{ width: '50%' }}>
                                    <p>{complexJamiaAliTotal}</p>
                                </div>

                            </div>

                            {complexJamiaAliTotalSubTotal && selectedDept == 'Complex Jamia Ali' && selectedPayTerm ?
                                <div
                                    style={{ borderTop: '2px solid #ddd', paddingTop: '10px', display: 'flex', color: 'white', alignItems: 'center', justifyContent: 'center' }}>

                                    <div style={{ width: '50%' }}>
                                          <h4>{'Total '+ selectedPayTerm}:</h4>
                                    </div>

                                    <div style={{ width: '50%' }}>
                                        <p>{complexJamiaAliTotalSubTotal}</p>
                                    </div>

                                </div>
                                : null}
                        </div>
                    </div>

                    {/* Second Card */}
                    <div
                        className={styles.cardTop}
                        style={{
                            width: '100%',
                            backgroundColor: '#f5b041',
                        }}
                    >
                        <div
                            className={styles.cardContentTop}
                            style={{ color: 'white', padding: '0px', backgroundColor: '#a56909ff', padding: '5px' }}
                        >
                            <h3>Madarsa Jamia Ali</h3>
                        </div>

                        <div style={{ padding: '10px' }}>

                            <div className={styles.cardContentTop}
                                style={{ display: 'flex', color: 'white', padding: '0px', alignItems: 'center', justifyContent: 'center' }}>

                                <div style={{ width: '50%' }}>
                                    <h2>Grand Total:</h2>
                                </div>

                                <div style={{ width: '50%' }}>
                                    <p>{madarsaJamiaAliTotal}</p>
                                </div>

                            </div>

                            {madarsaJamiaAliSubTotal && selectedDept == 'Madarsa Jamia Ali' && selectedPayTerm ?
                                <div
                                     style={{ borderTop: '2px solid #ddd', paddingTop: '10px', display: 'flex', color: 'white', alignItems: 'center', justifyContent: 'center' }}>

                                    <div style={{ width: '50%' }}>
                                          <h4>{'Total '+ selectedPayTerm}:</h4>
                                    </div>

                                    <div style={{ width: '50%' }}>
                                        <p>{madarsaJamiaAliSubTotal}</p>
                                    </div>

                                </div>
                                : null}
                        </div>
                    </div>
                    {/* <div
                        className={styles.cardTop}
                        style={{
                            // backgroundColor: 'green',
                            backgroundColor: '#f5b041',
                            display: 'flex',          // Enables flex layout
                            justifyContent: 'space-around', // Optional: space between text and image
                            alignItems: 'center',     // Optional: vertically center items
                            padding: '20px'           // Optional: spacing
                        }}
                    >
                        <div
                            className={styles.cardImageTop}
                            style={{
                                // backgroundColor: 'red',

                                backgroundImage: "url('/portal/teacher-icon.png')",
                                // backgroundImage: "url('https://cdn-icons-png.flaticon.com/512/1995/1995574.png')",
                                backgroundSize: 'contain',
                                backgroundRepeat: 'no-repeat',
                                backgroundPosition: 'center',
                                width: '50%', // adjust as needed
                                height: '100%' // adjust as needed
                            }}
                        ></div>
                        <div
                            className={styles.cardContentTop}
                            style={{ color: 'white', padding: '0px' }}
                        >
                            <h3>Madarsa Jamia Ali</h3>
                            <p>{madarsaJamiaAliTotal}</p>

                        </div>
                    </div> */}

                    {/* Third Card */}
                    <div
                        className={styles.cardTop}
                        style={{
                            width: '100%',
                            backgroundColor: '#2e86c1',
                        }}
                    >
                        <div
                            className={styles.cardContentTop}
                            style={{ color: 'white', padding: '0px', backgroundColor: '#0b5384ff', padding: '5px' }}
                        >
                            <h3>Fikreakhirat Welfare</h3>
                        </div>

                        <div style={{ padding: '10px' }}>

                            <div className={styles.cardContentTop}
                                style={{ display: 'flex', color: 'white', padding: '0px', alignItems: 'center', justifyContent: 'center' }}>

                                <div style={{ width: '50%' }}>
                                    <h2>Grand Total:</h2>
                                </div>

                                <div style={{ width: '50%' }}>
                                    <p>{fikreakhiratTotal}</p>
                                </div>

                            </div>

                            {fikreakhiratSubTotal && selectedDept == 'Fikreakhirat Welfare' && selectedPayTerm ?
                                <div
                                     style={{ borderTop: '2px solid #ddd', paddingTop: '10px', display: 'flex', color: 'white', alignItems: 'center', justifyContent: 'center' }}>

                                    <div style={{ width: '50%' }}>
                                        <h4>{'Total '+ selectedPayTerm}:</h4>
                                    </div>

                                    <div style={{ width: '50%' }}>
                                        <p>{fikreakhiratSubTotal}</p>
                                    </div>

                                </div>
                                : null}
                        </div>
                    </div>

                    {/* <div
                        className={styles.cardTop}
                        style={{
                            // backgroundColor: 'green',
                            backgroundColor: '#2e86c1',
                            display: 'flex',          // Enables flex layout
                            justifyContent: 'space-around', // Optional: space between text and image
                            alignItems: 'center',     // Optional: vertically center items
                            padding: '20px'           // Optional: spacing
                        }}
                    >
                        <div
                            className={styles.cardImageTop}
                            style={{
                                // backgroundColor: 'red',
                                backgroundImage: "url('/portal/chest-icon.png')",
                                // backgroundImage: "url('https://www.pngmart.com/files/23/Gift-Icon-PNG-Isolated-HD.png')",
                                backgroundSize: 'contain',
                                backgroundRepeat: 'no-repeat',
                                backgroundPosition: 'center',
                                width: '50%', // adjust as needed
                                height: '120%' // adjust as needed
                            }}
                        ></div>
                        <div
                            className={styles.cardContentTop}
                            style={{ color: 'white', padding: '0px' }}
                        >
                            <h3>Fikreakhirat Welfare</h3>
                            <p>{fikreakhiratTotal}</p>

                        </div>
                    </div> */}

                </div>


                <div className={styles.formGrid}>

                    <button
                        onClick={handleAddNewStudent}
                        className={styles.addButton}
                    // style={{
                    //     backgroundColor:'#41709f',
                    //     color:'white'
                    // }}
                    >

                        {/* { 'Create New Slip'} */}
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-evenly', width: '90%' }}>

                            <p style={{ fontSize: '22px' }}>✚</p>
                            <p>Create New Slip</p>
                        </div>
                    </button>

                    <select
                        className={styles.dropdown}
                        value={selectedDept}
                        onChange={handleDeptChange}
                    >
                        <option value="">Select Dept</option>
                        <option value="Complex Jamia Ali">Complex Jamia Ali</option>
                        <option value="Madarsa Jamia Ali">Madarsa Jamia Ali</option>
                        <option value="Fikreakhirat Welfare">Fikreakhirat Welfare</option>
                    </select>


                    <select
                        className={styles.dropdown}
                        name="std_resident"
                        value={selectedPayTerm}
                        onChange={handlePayTermChange}
                    >
                        <option value="">Select Pay Term</option>
                        <option value="Zakat / زکوۃ">Zakat / زکوۃ</option>
                        <option value="Sadqah / صدقہ">Sadqah / صدقہ</option>
                        <option value="Nafli-Sadqah / نفلی صدقہ">Nafli-Sadqah / نفلی صدقہ</option>
                        <option value="Hadiya / ہدیہ">Hadiya / ہدیہ</option>
                        <option value="Fitrah / فطرہ">Fitrah / فطرہ</option>
                        <option value="Donation / عطیہ">Donation / عطیہ</option>
                    </select>


                    <select
                        className={styles.dropdown}
                        value={selectedYear}
                        onChange={handleYearChange}
                    >
                        <option value="">Select Year</option>
                        {['2021', '2022', '2023', '2024', '2025', '2026'].map((year) => (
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
                                    <th>Receipt No.</th>
                                    <th>Book No.</th>
                                    <th>C/D</th>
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
    {students.length === 0 ? (
        <tr>
            <td colSpan="11" style={{ textAlign: 'center' }}>No data found</td>
        </tr>
    ) : (
        [...students] // Create a shallow copy of the students array
            .reverse() // Reverse the copy of the array
            .map((student) => (
                <tr key={student.id}>
                    <td>{student.receipt_no}</td>
                    <td>{student.book_no}</td>
                    <td>{student.Pay_mode}</td>
                    <td>{student.slip_method}</td>
                    <td>{student.slip_date ? new Date(student.slip_date).toLocaleDateString('en-GB') : '-'}</td>
                    <td>{student.sliper_name}</td>
                    <td>{student.sliper_amount}</td>
                    <td>{student.amount_purpose}</td>
                    <td>{student.amount_term}</td>
                    <td>{student.transac_method}</td>
                    <td>{student.signature}</td>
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
                            onClick={() => handleDelete(student)}
                            title="Delete"
                            style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 20 }}
                        >
                            🗑️
                        </button>
                    </td>
                </tr>
            ))
    )}
</tbody>

                        </table>
                }
            </div>
        </SessionGuard>
    );
}
