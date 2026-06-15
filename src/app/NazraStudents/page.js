'use client';
import { useState, useEffect } from 'react';
import styles from './NazraStudents.module.css';
import { useRouter } from 'next/navigation';
import { getAuthHeaders } from '../utils/getAuthHeaders.js';

export default function HifzStudents() {
    const router = useRouter();

    const [students, setStudents] = useState([])
    useEffect(() => {
        const fetchData = async () => {
            try {
                const data = await fetch('api/users', { headers: getAuthHeaders() })
                const response = await data.json()
                setStudents(response.data)
                console.log("response--->", response)

            } catch (error) {
                console.log(error)
            }
        }

        fetchData()

    }, [])

    // const students = [
    //     { id: 1, name: 'Ahmed Khan', fatherName: 'Tariq Khan', class: 'Nazrah', rollNumber: 1001, status: 'Active' },
    //     { id: 2, name: 'Zain Ali', fatherName: 'Imran Ali', class: 'Nazrah', rollNumber: 1002, status: 'Inactive' },
    //     { id: 3, name: 'Hassan Raza', fatherName: 'Raza Hussain', class: 'Nazrah', rollNumber: 1003, status: 'Active' },
    //     // other students...
    // ];

    // const handleView = (student) => {
    //     sessionStorage.setItem('viewStudent', JSON.stringify(student));
    //     router.push(`/NazraStudents/ViewProfile/${student.id}`);
    // };

    const handleView = (student) => {
        sessionStorage.setItem('viewStudent', JSON.stringify(student));
        const userData = { id: student.id };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/NazraStudents/ViewProfile?${queryParams}`);
    };

    // const handleEdit = (id) => {
    //     router.push(`/NazraStudents/EditProfile/${id}`);
    // };
    const handleEdit = (student) => {
        const userData = { id: student.roll_number };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/NazraStudents/EditProfile?${queryParams}`);
    };

    const handleDelete = (id) => {
        if (confirm(`Are you sure you want to delete student ID: ${id}?`)) {
            alert(`Deleted student ID: ${id}`);
        }
    };

    const handleAddNewStudent = () => {
        console.log("Add New Student button clicked");
        router.push(`/NazraStudents/EditProfile/${'Newstd'}`);
    };

    return (
        <div className={styles.container}>
            <button
                onClick={handleAddNewStudent}
                className={styles.addButton}
            >
                Add New Student
            </button>
            <h1 className={styles.heading}>Nazrah Students</h1>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Roll No.</th>
                        <th>Name</th>
                        <th>Father Name</th>
                        <th>Class</th>
                        <th>Phone Numer</th>
                        <th>Age</th>
                        <th>Status</th>
                        <th>View</th>
                        <th>Edit</th>
                        <th>Delete</th>
                    </tr>
                </thead>
                <tbody>
                    {students.map((student) => (
                        <tr key={student.id}>
                            <td>{student.id}</td>
                            <td>{student.roll_number}</td>
                            <td>{student.std_name}</td>
                            <td>{student.std_fname}</td>
                            <td>{student.std_class}</td>
                            <td>{student.std_fphone}</td>
                            <td>{student.std_age}</td>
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
                                    onClick={() => handleDelete(student.id)}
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
        </div>
    );
}
