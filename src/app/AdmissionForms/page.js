'use client';
import styles from './AdmissionFroms.module.css';
import { useState } from 'react';

export default function AdmissionFroms() {
    const [formType, setFormType] = useState('Nazra'); // Default form type


    const handleSubmit = (e) => {
        e.preventDefault(); // prevent page reload
        alert("Form submitted!");
        // Here you can handle form data, validation, API calls, etc.
    };

    return (
        <>
            <div className={styles.cardsContainerTop}>
                <div
                    className={styles.cardTop}
                    onClick={() => setFormType('Nazra')}
                    style={{
                        backgroundColor: formType === 'Nazra' ? '#c0392b' : 'gray',
                        justifyContent: 'space-around',
                        alignItems: 'center',
                        padding: '20px',
                        display: 'flex'
                    }}
                >
                    <h1>
                        Nazra Student Form {formType === 'Nazra' && '💡'}
                    </h1>
                </div>

                <div
                    className={styles.cardTop}
                    onClick={() => setFormType('Hifz')}
                    style={{
                        backgroundColor: formType === 'Hifz' ? '#f5b041' : 'gray',
                        justifyContent: 'space-around',
                        alignItems: 'center',
                        padding: '20px',
                        display: 'flex'
                    }}
                >
                    <h1>
                        Hifz Student Form {formType === 'Hifz' && '💡'}
                    </h1>
                </div>

                <div
                    className={styles.cardTop}
                    onClick={() => setFormType('Darsenizami')}
                    style={{
                        backgroundColor: formType === 'Darsenizami' ? '#2e86c1' : 'gray',
                        justifyContent: 'space-around',
                        alignItems: 'center',
                        padding: '20px',
                        display: 'flex'
                    }}
                >
                    <h1>
                        Darsenizami Student Form {formType === 'Darsenizami' && '💡'}
                    </h1>
                </div>
            </div>

            <form className={styles.container} onSubmit={handleSubmit}>
                <h2 className={styles.sectionTitle}>Student Information ({formType})</h2>
                <div className={styles.formGrid}>
                    <input type="text" placeholder="GR Number" className={styles.InputField} />
                    <label className={styles.Label}>
                        Date of Admission
                        <input
                            type="date"
                            placeholder="Date Of Admission"
                            className={styles.InputField}
                        />
                    </label>
                    <input type="text" placeholder="Name" className={styles.InputField} />
                    <input type="text" placeholder="Father Name" className={styles.InputField} />
                    <input type="text" placeholder="B Form" className={styles.InputField} />
                    <input type="text" placeholder="Blood Group" className={styles.InputField} />
                    <input type="text" placeholder="Home Phone" className={styles.InputField} />
                    <input type="text" placeholder="Current Address" className={styles.InputField} />
                    <input type="text" placeholder="Postal Code" className={styles.InputField} />
                    <input type="text" placeholder="Any Disability" className={styles.InputField} />
                    <input type="text" placeholder="Emergency Contact Name" className={styles.InputField} />
                    <input type="text" placeholder="Emergency Contact Number" className={styles.InputField} />
                    <input type="text" placeholder="Emergency Mobile Number" className={styles.InputField} />
                    <input type="date" placeholder="Date Of Birth" className={styles.InputField} />
                    <select className={styles.InputField}>
                        <option value="">Select Gender</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                    </select>
                    <select className={styles.InputField}>
                        <option value="">Resident/Non-Resident</option>
                        <option value="resident">Resident</option>
                        <option value="nonresident">Non-Resident</option>
                    </select>
                    <input className={styles.InputField} type="file" />
                </div>

                <h2 className={styles.sectionTitle}>Father Information</h2>
                <div className={styles.formGrid}>
                    <input type="text" placeholder="Name" className={styles.InputField} />
                    <input type="text" placeholder="Father CNIC" className={styles.InputField} />
                    <input type="text" placeholder="Father Education" className={styles.InputField} />
                    <input type="text" placeholder="Father Mobile" className={styles.InputField} />
                    <input type="email" placeholder="Father Email" className={styles.InputField} />
                    <input type="text" placeholder="Father Habits" className={styles.InputField} />
                    <input type="text" placeholder="Father Occupation" className={styles.InputField} />
                </div>

                <h2 className={styles.sectionTitle}>Mother Information</h2>
                <div className={styles.formGrid}>
                    <input type="text" placeholder="Name" className={styles.InputField} />
                    <input type="text" placeholder="Mother CNIC" className={styles.InputField} />
                    <input type="text" placeholder="Mother Education" className={styles.InputField} />
                    <input type="text" placeholder="Mother Mobile Number" className={styles.InputField} />
                    <input type="text" placeholder="Mother Habits" className={styles.InputField} />
                </div>

                <h2 className={styles.sectionTitle}>Guardian Information</h2>
                <div className={styles.formGrid}>
                    <input type="text" placeholder="Guardian Name" className={styles.InputField} />
                    <input type="text" placeholder="Guardian CNIC" className={styles.InputField} />
                    <input type="text" placeholder="Guardian Education" className={styles.InputField} />
                    <input type="text" placeholder="Guardian Mobile" className={styles.InputField} />
                    <input type="text" placeholder="Guardian Habits" className={styles.InputField} />
                </div>

                <div className={styles.formActions}>
                    <button type="submit" className={styles.submitButton}>Submit Form</button>
                </div>
            </form>
        </>
    );
}
