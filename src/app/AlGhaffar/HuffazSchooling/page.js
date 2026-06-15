'use client';
import styles from '../../HifzStudents/HifzStudents.module.css';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import SessionGuard from '../../components/SessionGuard';
import { getAuthHeaders } from '../../utils/getAuthHeaders.js';

export default function HuffazSchoolingPage() {
    const router = useRouter();

    const [students, setStudents] = useState([]);
    const [popupVisible, setPopupVisible] = useState(false);
    const [popupMessage, setPopupMessage] = useState('');
    const [popupType, setPopupType] = useState('success');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedYear, setSelectedYear] = useState('');
    const [selectedResident, setSelectedResident] = useState('');
    const [selectedHafizStatus, setSelectedHafizStatus] = useState('');
    const [loading, setLoading] = useState(false);

    const fetchFiltered = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            if (selectedResident) params.set('resident', selectedResident);
            if (selectedHafizStatus) params.set('hafiz_status', selectedHafizStatus);
            if (selectedYear) params.set('year', selectedYear);
            const res = await fetch(`/portal/api/huffaz_schooling_stds?${params.toString()}`, { headers: getAuthHeaders() });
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
    }, [selectedResident, selectedHafizStatus, selectedYear]);

    const filteredStudents = students.filter((student) => {
        const query = searchQuery.toLowerCase();
        return (
            String(student.std_name || '').toLowerCase().includes(query) ||
            String(student.roll_number || '').toLowerCase().includes(query)
        );
    });

    const visibleStudents = [...filteredStudents].reverse();

    const clearFilters = async () => {
        setSelectedYear('');
        setSelectedResident('');
        setSelectedHafizStatus('');
        setSearchQuery('');
        try {
            setLoading(true);
            const res = await fetch('/portal/api/huffaz_schooling_stds', { headers: getAuthHeaders() });
            const json = await res.json();
            setStudents(json.data ?? []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (student) => {
        if (!confirm(`Are you sure you want to delete student ID: ${student.roll_number}?`)) return;
        try {
            const response = await fetch('/portal/api/huffaz_schooling_stds', {
                method: 'DELETE',
                headers: getAuthHeaders(),
                body: JSON.stringify({ roll_number: student.roll_number }),
            });
            const result = await response.json();
            if (result.success) {
                setPopupMessage(`Successfully deleted student ${student.roll_number}`);
                setPopupType('success');
                setPopupVisible(true);
                setTimeout(() => { setPopupVisible(false); fetchFiltered(); }, 2000);
            } else {
                setPopupMessage(result.error || 'Delete failed');
                setPopupType('error');
                setPopupVisible(true);
                setTimeout(() => setPopupVisible(false), 3000);
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleAddNewStudent = () => {
        router.push('/AlGhaffar/HuffazSchooling/AddNewStdForm');
    };

    const handleEdit = (student) => {
        router.push(`/AlGhaffar/HuffazSchooling/EditProfile?id=${student.roll_number}`);
    };

    const handleFeeVoucher = (student) => {
        sessionStorage.setItem('feeVoucherStudent', JSON.stringify(student));
        router.push(`/AlGhaffar/HuffazSchooling/FeeVoucher?roll=${student.roll_number}`);
    };

    return (
        <SessionGuard>
            {popupVisible && (
                <div className={styles.popupOverlay}>
                    <div className={`${styles.popupBox} ${popupType === 'error' ? styles.errorBox : styles.successBox}`}>
                        <div className={styles.icon}>{popupType === 'success' ? '✅' : '❌'}</div>
                        <p>{popupMessage}</p>
                    </div>
                </div>
            )}
            <div className={styles.pageContainer}>

                {/* Page Header */}
                <div className={styles.pageHeader}>
                    <div className={styles.headerContent}>
                        <div className={styles.headerLeft}>
                            <h1 className={styles.pageTitle}>Huffaz Schooling System</h1>
                            <p className={styles.pageSubtitle}>Al-Ghaffar Jamia Sub Branch — Manage Huffaz schooling student records</p>
                        </div>
                        <div className={styles.headerRight}>
                            <div className={styles.totalStudentsCard}>
                                <div className={styles.studentCount}>{students.length}</div>
                                <div className={styles.studentLabel}>Total Students</div>
                            </div>
                            <button
                                onClick={handleAddNewStudent}
                                className={styles.addNewBtn}
                                title="Add a new Huffaz Schooling student"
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

                {/* Filters */}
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
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className={styles.filterGroup}>
                            <label htmlFor="residentSelect" className={styles.filterLabel}>Resident Status</label>
                            <select
                                id="residentSelect"
                                className={styles.filterSelect}
                                value={selectedResident}
                                onChange={(e) => setSelectedResident(e.target.value)}
                            >
                                <option value="">All Status</option>
                                <option value="Resident">Resident</option>
                                <option value="Non-Resident">Non-Resident</option>
                            </select>
                        </div>

                        <div className={styles.filterGroup}>
                            <label htmlFor="hafizStatusSelect" className={styles.filterLabel}>Hafiz Status</label>
                            <select
                                id="hafizStatusSelect"
                                className={styles.filterSelect}
                                value={selectedHafizStatus}
                                onChange={(e) => setSelectedHafizStatus(e.target.value)}
                            >
                                <option value="">All</option>
                                <option value="Hafiz">Hafiz</option>
                                <option value="Non-Hafiz">Non-Hafiz</option>
                            </select>
                        </div>

                        <div className={styles.filterGroup}>
                            <label htmlFor="yearSelect" className={styles.filterLabel}>Year</label>
                            <select
                                id="yearSelect"
                                className={styles.filterSelect}
                                value={selectedYear}
                                onChange={(e) => setSelectedYear(e.target.value)}
                            >
                                <option value="">All Years</option>
                                {['2021', '2022', '2023', '2024', '2025', '2026'].map((year) => (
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

                {/* Content */}
                <div className={styles.contentSection}>
                    {loading ? (
                        <div className={styles.loadingContainer}>
                            <div className={styles.loaderSpinner}></div>
                            <p className={styles.loaderText}>Loading students...</p>
                        </div>
                    ) : filteredStudents.length === 0 ? (
                        <div className={styles.emptyState}>
                            <div className={styles.emptyIcon}>🏫</div>
                            <h3 className={styles.emptyTitle}>No Students Found</h3>
                            <p className={styles.emptyDescription}>
                                {searchQuery || selectedResident || selectedYear
                                    ? 'Try adjusting your filters to find what you\'re looking for.'
                                    : 'No students have been added yet. Click "Add New Student" to get started.'}
                            </p>
                            {(searchQuery || selectedResident || selectedYear) && (
                                <button className={styles.resetBtn} onClick={clearFilters}>
                                    Reset Filters
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className={styles.resultInfo}>
                                Showing <strong>{filteredStudents.length}</strong> of <strong>{students.length}</strong> students
                            </div>

                            {/* Desktop Table */}
                            <div className={styles.tableWrapper}>
                                <table className={styles.studentsTable}>
                                    <thead>
                                        <tr>
                                            <th>Roll No.</th>
                                            <th>Name</th>
                                            <th>Father Name</th>
                                            <th>Resident</th>
                                            <th>Hafiz Status</th>
                                            <th>Phone</th>
                                            <th>Age</th>
                                            <th>Last Fee Paid</th>
                                            <th>Last Update</th>
                                            <th colSpan="4" className={styles.actionsHeader}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {visibleStudents.map((student) => {
                                            const date = new Date(student.std_lastupdate);
                                            const formattedDate = new Intl.DateTimeFormat('en-GB', {
                                                timeZone: 'Asia/Karachi',
                                                hour12: true,
                                                hour: '2-digit',
                                                minute: '2-digit',
                                                day: '2-digit',
                                                month: '2-digit',
                                                year: 'numeric',
                                            }).format(date);

                                            return (
                                                <tr key={student.id} className={styles.tableRow}>
                                                    <td className={styles.rollNoCell}>{student.roll_number}</td>
                                                    <td className={styles.nameCell}>{student.std_name}</td>
                                                    <td>{student.std_fname}</td>
                                                    <td>{student.std_resident}</td>
                                                    <td>{student.std_hafiz_status || '—'}</td>
                                                    <td>{student.std_fphone}</td>
                                                    <td>{student.std_age}</td>
                                                    <td>
                                                        {student.last_voucher_no ? (
                                                            <span title={`Voucher: ${student.last_voucher_no}`} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                                                <span style={{ fontWeight: 700, color: '#047857', fontSize: '12px' }}>{student.last_fee_month} {student.last_fee_year}</span>
                                                                <span style={{ color: '#64748b', fontSize: '11px' }}>{student.last_voucher_no}</span>
                                                            </span>
                                                        ) : <span style={{ color: '#94a3b8', fontSize: '12px' }}>—</span>}
                                                    </td>
                                                    <td>{formattedDate}</td>
                                                    <td className={styles.actionCell}>
                                                        <button className={`${styles.actionBtn} ${styles.viewBtn}`} title="View"
                                                            aria-label={`View ${student.std_name}`}>👁️</button>
                                                    </td>
                                                    <td className={styles.actionCell}>
                                                        <button className={`${styles.actionBtn} ${styles.editBtn}`} title="Edit"
                                                            aria-label={`Edit ${student.std_name}`}
                                                            onClick={() => handleEdit(student)}>✏️</button>
                                                    </td>
                                                    <td className={styles.actionCell}>
                                                        <button className={`${styles.actionBtn}`} title="Fee Voucher"
                                                            aria-label={`Fee Voucher ${student.std_name}`}
                                                            style={{ background: '#0f766e', color: 'white', borderRadius: '6px', padding: '4px 8px', border: 'none', cursor: 'pointer', fontSize: '14px' }}
                                                            onClick={() => handleFeeVoucher(student)}>💰</button>
                                                    </td>
                                                    <td className={styles.actionCell}>
                                                        <button className={`${styles.actionBtn} ${styles.deleteBtn}`} title="Delete"
                                                            aria-label={`Delete ${student.std_name}`}
                                                            onClick={() => handleDelete(student)}>🗑️</button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* Mobile Card List */}
                            <div className={styles.cardList}>
                                {visibleStudents.map((student) => {
                                    const date = new Date(student.std_lastupdate);
                                    const formattedDate = new Intl.DateTimeFormat('en-GB', {
                                        timeZone: 'Asia/Karachi',
                                        hour12: true,
                                        hour: '2-digit',
                                        minute: '2-digit',
                                        day: '2-digit',
                                        month: '2-digit',
                                        year: 'numeric',
                                    }).format(date);

                                    return (
                                        <article key={student.id} className={styles.studentCard}>
                                            <div className={styles.cardHeader}>
                                                <div>
                                                    <p className={styles.cardLabel}>Roll No.</p>
                                                    <p className={styles.cardValue}>{student.roll_number}</p>
                                                </div>
                                                <span className={styles.cardStatus}>{student.std_resident}</span>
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
                                                    <span className={styles.cardLabel}>Hafiz Status</span>
                                                    <span className={styles.cardValue}>{student.std_hafiz_status || '—'}</span>
                                                </div>
                                                <div className={styles.cardField}>
                                                    <span className={styles.cardLabel}>Last Update</span>
                                                    <span className={styles.cardValue}>{formattedDate}</span>
                                                </div>
                                                {student.last_voucher_no && (
                                                    <div className={styles.cardField}>
                                                        <span className={styles.cardLabel}>Last Fee Paid</span>
                                                        <span className={styles.cardValue} style={{ color: '#047857' }}>
                                                            {student.last_fee_month} {student.last_fee_year} &mdash; {student.last_voucher_no}
                                                        </span>
                                                    </div>
                                                )}
                                            </div>
                                            <div className={styles.cardActions}>
                                                <button className={`${styles.actionBtn} ${styles.viewBtn}`} title="View"
                                                    aria-label={`View ${student.std_name}`}>👁️</button>
                                                <button className={`${styles.actionBtn} ${styles.editBtn}`} title="Edit"
                                                    aria-label={`Edit ${student.std_name}`}
                                                    onClick={() => handleEdit(student)}>✏️</button>
                                                <button className={styles.actionBtn} title="Fee Voucher"
                                                    aria-label={`Fee Voucher ${student.std_name}`}
                                                    style={{ background: '#0f766e', color: 'white', borderRadius: '6px', padding: '4px 8px', border: 'none', cursor: 'pointer', fontSize: '14px' }}
                                                    onClick={() => handleFeeVoucher(student)}>💰</button>
                                                <button className={`${styles.actionBtn} ${styles.deleteBtn}`} title="Delete"
                                                    aria-label={`Delete ${student.std_name}`}
                                                    onClick={() => handleDelete(student)}>🗑️</button>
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
