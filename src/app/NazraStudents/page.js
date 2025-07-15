'use client';
import styles from './NazraStudents.module.css';
import { useRouter } from 'next/navigation';

export default function NazraStudents() {
    const router = useRouter();

    const students = [
        { id: 1, name: 'Ahmed Khan', fatherName: 'Tariq Khan', class: 'Nazrah', rollNumber: 1001, status: 'Active' },
        { id: 2, name: 'Zain Ali', fatherName: 'Imran Ali', class: 'Nazrah', rollNumber: 1002, status: 'Inactive' },
        { id: 3, name: 'Hassan Raza', fatherName: 'Raza Hussain', class: 'Nazrah', rollNumber: 1003, status: 'Active' },
        { id: 4, name: 'Ayesha Noor', fatherName: 'Noor Ahmed', class: 'Nazrah', rollNumber: 1004, status: 'Inactive' },
        { id: 5, name: 'Fatima Zahra', fatherName: 'Zahoor Shah', class: 'Nazrah', rollNumber: 1005, status: 'Active' },
        { id: 6, name: 'Usman Farooq', fatherName: 'Farooq Khan', class: 'Nazrah', rollNumber: 1006, status: 'Inactive' },
        { id: 7, name: 'Mariam Javed', fatherName: 'Javed Akhtar', class: 'Nazrah', rollNumber: 1007, status: 'Active' },
        { id: 8, name: 'Ali Haider', fatherName: 'Haider Ali', class: 'Nazrah', rollNumber: 1008, status: 'Inactive' },
        { id: 9, name: 'Sana Gul', fatherName: 'Gul Rehman', class: 'Nazrah', rollNumber: 1009, status: 'Active' },
        { id: 10, name: 'Bilal Ashraf', fatherName: 'Ashraf Hussain', class: 'Nazrah', rollNumber: 1010, status: 'Inactive' },
        { id: 11, name: 'Iqra Tariq', fatherName: 'Tariq Mahmood', class: 'Nazrah', rollNumber: 1011, status: 'Active' },
        { id: 12, name: 'Omar Dar', fatherName: 'Nasir Dar', class: 'Nazrah', rollNumber: 1012, status: 'Active' },
        { id: 13, name: 'Zoya Shahid', fatherName: 'Shahid Khan', class: 'Nazrah', rollNumber: 1013, status: 'Inactive' },
        { id: 14, name: 'Rayan Malik', fatherName: 'Malik Usman', class: 'Nazrah', rollNumber: 1014, status: 'Active' },
        { id: 15, name: 'Laiba Nisar', fatherName: 'Nisar Ahmed', class: 'Nazrah', rollNumber: 1015, status: 'Inactive' },
        { id: 16, name: 'Hamza Yousaf', fatherName: 'Yousaf Khan', class: 'Nazrah', rollNumber: 1016, status: 'Active' },
        { id: 17, name: 'Nimra Saeed', fatherName: 'Saeed Qureshi', class: 'Nazrah', rollNumber: 1017, status: 'Active' },
        { id: 18, name: 'Taha Siddiqui', fatherName: 'Siddiqui Ahmed', class: 'Nazrah', rollNumber: 1018, status: 'Inactive' },
        { id: 19, name: 'Alina Haris', fatherName: 'Haris Khan', class: 'Nazrah', rollNumber: 1019, status: 'Active' },
        { id: 20, name: 'Yahya Abbas', fatherName: 'Abbas Raza', class: 'Nazrah', rollNumber: 1020, status: 'Inactive' },
    ];

    const handleView = (id) => {
        // alert(`View profile of student ID: ${id}`);
        router.push(`/NazraStudents/ViewProfile/${id}`);
   
    };

    const handleEdit = (id) => {
        // alert(`Edit student ID: ${id}`);
         router.push(`/NazraStudents/EditProfile/${id}`);
    };

    const handleDelete = (id) => {
        if (confirm(`Are you sure you want to delete student ID: ${id}?`)) {
            alert(`Deleted student ID: ${id}`);
        }
    };

    return (
        <div className={styles.container}>
            <h1 className={styles.heading}>Nazrah Students</h1>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Roll No.</th>
                        <th>Name</th>
                        <th>Father Name</th>
                        <th>Class</th>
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
                            <td>{student.rollNumber}</td>
                            <td>{student.name}</td>
                            <td>{student.fatherName}</td>
                            <td>{student.class}</td>
                            <td>{student.status}</td>
                            <td>
                                <button
                                    onClick={() => handleView(student.id)}
                                    title="View"
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        cursor: 'pointer',
                                        // padding: 0,
                                        fontSize: 20
                                    }}
                                >
                                    💼
                                </button>
                            </td>
                            <td>
                                <button
                                    onClick={() => handleEdit(student.id)}
                                    title="Edit"
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        cursor: 'pointer',
                                        // padding: 0,
                                        fontSize: 20
                                    }}
                                >
                                    ✏️
                                </button>

                            </td>
                            <td>
                                <button
                                    onClick={() => handleDelete(student.id)}
                                    title="Delete"
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        cursor: 'pointer',
                                        // padding: 0,
                                        fontSize: 20
                                    }}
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
