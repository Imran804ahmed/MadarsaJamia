'use client';
import styles from '../EditFroms.module.css';
import { useState } from 'react';

export default function EditProfile() {
    const [formType, setFormType] = useState('Nazra'); // Default form type


    const handleSubmit = (e) => {
        e.preventDefault(); // prevent page reload
        alert("Form submitted!");
        // Here you can handle form data, validation, API calls, etc.
    };

    return (
        <>
            <h1 className={styles.heading}>Edit Student Profile</h1>
            <form className={styles.container} onSubmit={handleSubmit}>
              <h2 className={styles.sectionTitle}>Student Details</h2>
<div className={styles.formGrid}>
  <label>
    <span className={styles.inputLabel}>GR Number</span>
    <input type="text" className={styles.InputField} />
  </label>
  <label>
    <span className={styles.inputLabel}>Student Full Name</span>
    <input type="text" className={styles.InputField} />
  </label>
  <label>
    <span className={styles.inputLabel}>Age</span>
    <input type="text" className={styles.InputField} />
  </label>
  <label>
    <span className={styles.inputLabel}>Name of Tutor</span>
    <input type="text" className={styles.InputField} />
  </label>
  <label>
    <span className={styles.inputLabel}>Name of Sponsor</span>
    <input type="text" className={styles.InputField} />
  </label>
  <label>
    <span className={styles.inputLabel}>Upload File</span>
    <input type="file" className={styles.InputField} />
  </label>
</div>


                <h2 className={styles.sectionTitle}>Educational Details</h2>
                <div className={styles.formGrid}>
                    <input type="text" placeholder="First Lesson of Month (Surah)" className={styles.InputField} />
                    <input type="text" placeholder="Juz #" className={styles.InputField} />
                    <input type="text" placeholder="Verse #" className={styles.InputField} />
                    <br />
                    <input type="text" placeholder="Last Lesson of Month (Surah)" className={styles.InputField} />
                    <input type="text" placeholder="Juz #" className={styles.InputField} />
                    <input type="text" placeholder="Verse #" className={styles.InputField} />
                    <br />
                    <input type="text" placeholder="Total days of Education" className={styles.InputField} />
                    <input type="text" placeholder="Total days of Leave" className={styles.InputField} />
                    <input type="text" placeholder="Total days of Absent" className={styles.InputField} />
                    <input type="text" placeholder="Absence of Lesson" className={styles.InputField} />
                </div>

                <h2 className={styles.sectionTitle}>Performance and Appearance</h2>
                <div className={styles.formGrid}>
                    <select className={styles.InputField}>
                        <option value="">Punctuality Status</option>
                        <option value="male">Better</option>
                        <option value="female">Not Better</option>
                    </select>
                    <select className={styles.InputField}>
                        <option value="">Condition of Outfit</option>
                        <option value="male">Appropriate</option>
                        <option value="female">Not Appropriate</option>
                    </select>
                </div>


                <h2 className={styles.sectionTitle}>Teaching Feedback</h2>
                <div className={styles.formGrid}>
                    <select className={styles.InputField}>
                        <option value="">Tutor Feedback</option>
                        <option value="male">The performance is Good</option>
                        <option value="female">The performance is not Good</option>
                    </select>
                    <select className={styles.InputField}>
                        <option value="">Supervisor Feedback</option>
                        <option value="male">The overall condition is satisfactory</option>
                        <option value="female">The overall condition is not satisfactory</option>
                    </select>

                </div>

                <div className={styles.formActions}>
                    <button type="submit" className={styles.submitButton}>Submit Form</button>
                </div>
            </form>
        </>
    );
}
