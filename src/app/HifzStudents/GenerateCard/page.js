'use client';
import { useParams } from 'next/navigation';
import styles from './GenerateCard.module.css';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

export default function GenerateCardLayout() {
  return (
    // <Suspense fallback={<div>Loading...</div>}>
    <Suspense>
      <GenerateCard />
    </Suspense>
  );
}

function GenerateCard() {
  const [student, setStudent] = useState(null);
  const [language, setLanguage] = useState('english'); // New state for language toggle
  const [isEditing, setIsEditing] = useState(false); // New state for editing
  const searchParams = useSearchParams();
  const std_Id = searchParams.get('id');
  const id = std_Id;

  const [popupVisible, setPopupVisible] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const [popupType, setPopupType] = useState('success'); // 'success' | 'error'

  const [formData, setFormData] = useState({
    std_name_urdu: "",
    std_fname_urdu: "",
    std_Address_urdu: "",
    std_class_urdu: "",
    std_name: "",
    std_fname: "",
    std_fphone: '',
    std_class: "",
    std_status: 1,
    std_age: '',
    std_tutorname: "",
    std_sponser: "",
    std_picture: "",
    file: null,
    std_flom: "",
    std_floj: '',
    std_flov: '',
    std_llom: "",
    std_lloj: '',
    std_llov: '',
    std_daysofeducation: '',
    std_daysofleave: '',
    std_dayofabsence: '',
    std_absenceoflesson: '',
    std_puntualstatus: "",
    std_condofoutfit: "",
    std_tutorfeedback: "",
    std_supervisorfeedback: ""
  });

  useEffect(() => {
    const stored = sessionStorage.getItem('viewStudent');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.id == id) {
        console.log("parsed--->", parsed)
        setStudent(parsed);
        // setFormData(parsed);
        setFormData({
          id: id,
          roll_number: parsed.roll_number,
          std_name_urdu: parsed.std_name_urdu || parsed.std_name,
          std_fname_urdu: parsed.std_fname_urdu || parsed.std_fname,
          std_class_urdu: parsed.std_class_urdu || parsed.std_class,
          std_name: parsed.std_name || "",
          std_fname: parsed.std_fname || "",
          std_fphone: parsed.std_fphone || '',
          std_class: parsed.std_class || "",
          std_status: parsed.std_status || 1,
          std_age: parsed.std_age || '',
          std_tutorname: parsed.std_tutorname || "",
          std_sponser: parsed.std_sponser || "",
          std_Address_urdu: parsed.std_Address_urdu || parsed.std_fcurrentaddress,
          std_fcurrentaddress: parsed.std_fcurrentaddress || "",
          std_picture: parsed.std_picture || "",

        });
      }
    }
  }, [id]);

  const handleSavePDF = async () => {
    if (typeof window === 'undefined') return;

    const html2canvas = (await import('html2canvas')).default;
    const jsPDF = (await import('jspdf')).jsPDF;

    const element = document.getElementById('marksheet');
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
    });
    const imgData = canvas.toDataURL('image/jpeg');

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgHeight = (canvas.height * pageWidth) / canvas.width;

    pdf.addImage(imgData, 'JPEG', 0, 0, pageWidth, imgHeight);
    pdf.save(`student_card_${formData.std_name}.pdf`);
  };

  const getRowStyle = (index) => ({
    backgroundColor: index % 2 === 0 ? '#f9f9f9' : '#ffffff',
  });

  if (!student) return <p>Loading...</p>;

  const date = new Date();
  const options = { year: 'numeric', month: 'short' };
  const currentMonthYear = date.toLocaleDateString('en-US', options).toUpperCase();

  const buttonStyle = (selectedLanguage) => ({
    backgroundColor: language === selectedLanguage ? '#3498db' : '#7b8684ff', // Green for active, Blue for inactive
    color: 'white',
    padding: '10px 20px',
    fontSize: '16px',
    border: 'none',
    borderRadius: '10px',
    cursor: 'pointer',
    marginTop: '30px',
  });



  const toggleEdit = async (e) => {
    setIsEditing((prev) => !prev); // Toggle edit mode

    // When switching to edit mode, populate formData with current student data
    if (isEditing) {
      console.log('Edit mode toggled. Current formData:', formData); // Log the formData when toggling edit mode
      sessionStorage.setItem('viewStudent', JSON.stringify(formData));
      e.preventDefault();

      // Create FormData to send data including files
      const formDataToSend = new FormData();

      // Append all form data to FormData
      for (let key in formData) {
        if (formData[key] instanceof File) {
          formDataToSend.append(key, formData[key], formData[key].name);
        } else {
          formDataToSend.append(key, formData[key]);
        }
      }

      // Submit the form data to the backend
      try {
        const response = await fetch('/portal/api/users', {
          method: 'PUT',
          body: formDataToSend
        });

        if (!response.ok) {
          throw new Error('Failed to submit form');
        }

        const result = await response.json();
        console.log('result----->', result)
        setPopupMessage('Form submitted successfully!');
        setPopupType('success');
        setPopupVisible(true);

        // Set a timeout to refresh the page after 20 seconds
        setTimeout(() => {

          // const stored = sessionStorage.getItem('viewStudent');
          // console.log("stored----->", stored)
          // if (stored) {
          //   const parsed = JSON.parse(stored);
          //   if (parsed.id == id) {
          //     console.log("parsed--->", parsed)
          //     // setStudent(parsed);
          //     // setFormData(parsed);
          //     setFormData({
          //       roll_number: parsed.roll_number,
          //       std_name: parsed.std_name || "",
          //       std_fname: parsed.std_fname || "",
          //       std_fphone: parsed.std_fphone || '',
          //       std_class: parsed.std_class || "",
          //       std_status: parsed.std_status || 1,
          //       std_age: parsed.std_age || '',
          //       std_tutorname: parsed.std_tutorname || "",
          //       std_sponser: parsed.std_sponser || "",
          //       std_fcurrentaddress: parsed.std_fcurrentaddress || "",

          //     });
          //     setPopupVisible(false);
          //   }
          // }

          setPopupVisible(false);
          window.location.reload(); // Refresh the page after 20 seconds
        }, 1000); // 20000ms = 20 seconds
      } catch (error) {
        setPopupMessage(error.message);
        setPopupType('error');
        setPopupVisible(true);
      }
    }
  };



  return (
    <Suspense>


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

      {/* Language toggle buttons */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
        <button onClick={() => setLanguage('english')} style={buttonStyle('english')}>
          English
        </button>
        <button onClick={() => setLanguage('urdu')} style={buttonStyle('urdu')}>
          اردو
        </button>
      </div>

      <div id="marksheet" style={containerStyle}>
        {language === 'english' ? (
          <>
            {/* <h3 style={sectionHeader}>ID Card In English</h3> */}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div style={{ flex: 1, padding: '10px', border: '2px solid #2980b9', marginRight: '20px' }}>
                <img
                  src="/portal/FormTopImg-01.jpg"
                  alt="Form Top"
                  style={{ width: '100%', height: 'auto' }}
                />
                <h3 style={sectionHeader}>Student ID Card</h3>
                <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                  <img
                    src={formData.std_picture ? `/portal${formData.std_picture}` : 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSAfx2vNtYzU3olCPcwiDoejPcys0ZO5kGxxs0UD6xsaV3MpdUATBQLbmfPCl9KBdUIvzE&usqp=CAU'}
                    alt="student"
                    style={imageStyle}
                  />
                  <table style={fancyTableStyle}>
                    <tbody>
                      {[
                        ['Student Name:', 'std_name'],
                        ['Father Name:', 'std_fname'],
                        ['Age:', 'std_age'],
                        ['Class:', 'std_class'],
                      ].map((row, i) => (
                        <tr key={i} style={getRowStyle(i)}>
                          <td style={cellLeftStyle}>{row[0]}</td>
                          <td style={cellRightStyle}>
                            {isEditing ? (
                              <input
                                type="text"
                                value={formData[row[1]]} // Access student data by the key (row[1])
                                onChange={(e) => {
                                  const updatedFormData = { ...formData, [row[1]]: e.target.value }; // Dynamically set field name
                                  setFormData(updatedFormData);
                                  console.log('Updated formData:', updatedFormData);
                                }}
                                style={{ height: '25px', padding: '5px', fontSize: '14px', width: '100%', borderRadius: '5px' }}
                              />
                            ) : (
                              row[1] === 'std_age' ? `${formData[row[1]]} Years` : formData[row[1]] // Special case for age
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                </div>
              </div>

              <div style={{ flex: 1, padding: '10px', border: '2px solid #2980b9' }}>
                <table style={fancyTableStyle}>
                  <tbody>
                    {[
                      ['Name of Tutor:', 'std_tutorname'],
                      // ['Student ID:', 'id'],
                      ['Contact:', 'std_fphone'],
                      ['Address:', 'std_fcurrentaddress'],
                    ].map((row, i) => (
                      <tr key={i} style={getRowStyle(i)}>
                        <td style={cellLeftStyle}>{row[0]}</td>
                        <td style={cellRightStyle}>
                          {isEditing ? (
                            <input
                              type="text"
                              value={formData[row[1]]} // Access student data by the key (row[1])
                              onChange={(e) => {
                                const updatedFormData = { ...formData, [row[1]]: e.target.value }; // Dynamically set field name
                                setFormData(updatedFormData);
                                console.log('Updated formData:', updatedFormData);
                              }}
                              style={{ height: '25px', padding: '5px', fontSize: '14px', width: '100%', borderRadius: '5px' }}
                            />
                          ) : (
                            row[1] === 'id' ? formData[row[1]] : formData[row[1]] // Handle student ID for display
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

              </div>
            </div>
          </>
        ) : (
          <>
            {/* <h3 style={sectionHeader}>ID Card In Urdu</h3> */}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div style={{ flex: 1, padding: '10px', border: '2px solid #2980b9' }}>
                <table style={fancyTableStyleForUrdu}>
                  <tbody>
                    {[
                      ['ٹیوٹر کا نام', 'std_tutorname'],
                      // ['طالب علم کا ID', id],
                      ['رابطہ نمبر', 'std_fphone'],
                      ['پتہ', 'std_Address_urdu'],
                    ].map((row, i) => (
                      <tr key={i} style={getRowStyle(i)}>
                        <td style={cellRightStyle}>
                          {isEditing ? (
                            <input
                              type="text"
                              value={formData[row[1]]} // Access student data by the key (row[1])
                              onChange={(e) => {
                                const updatedFormData = { ...formData, [row[1]]: e.target.value }; // Dynamically set field name
                                setFormData(updatedFormData);
                                console.log('Updated formData:', updatedFormData);
                              }}
                              style={{ height: '25px', padding: '5px', fontSize: '14px', width: '100%', borderRadius: '5px', textAlign: 'right' }}
                            />
                          ) : (
                            row[1] === 'id' ? formData[row[1]] : formData[row[1]] // Handle student ID for display
                          )}
                        </td>
                        <td style={cellLeftStyle}>{row[0]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ flex: 1, padding: '10px', border: '2px solid #2980b9', marginLeft: '20px' }}>
                <img
                  src="/portal/FormTopImg-01.jpg"
                  alt="Form Top"
                  style={{ width: '100%', height: 'auto' }}
                />
                <h3 style={sectionHeader}>Student ID Card</h3>
                <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
                  <table style={fancyTableStyleForUrdu}>
                    <tbody>
                      {[
                        ['طالب علم کا نام', 'std_name_urdu'],
                        ['والد کا نام', 'std_fname_urdu'],
                        ['عمر', 'std_age'],
                        ['کلاس', 'std_class_urdu'],
                      ].map((row, i) => (
                        <tr key={i} style={getRowStyle(i)}>
                          <td style={cellRightStyle}>
                            {isEditing ? (
                              <input
                                type="text"
                                value={formData[row[1]]} // Access student data by the key (row[1])
                                onChange={(e) => {
                                  const updatedFormData = { ...formData, [row[1]]: e.target.value }; // Dynamically set field name
                                  setFormData(updatedFormData);
                                  console.log('Updated formData:', updatedFormData);
                                }}
                                style={{ height: '25px', padding: '5px', fontSize: '14px', width: '100%', borderRadius: '5px', textAlign: 'right' }}
                              />
                            ) : (
                             
                                  formData[row[1]] // Default case for other fields
                            )}
                          </td>
                          <td style={cellLeftStyle}>{row[0]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <img
                    src={student.std_picture ? `/portal${student.std_picture}` : 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSAfx2vNtYzU3olCPcwiDoejPcys0ZO5kGxxs0UD6xsaV3MpdUATBQLbmfPCl9KBdUIvzE&usqp=CAU'}
                    alt="student"
                    style={imageStyle}
                  />
                </div>
              </div>
            </div>
          </>
        )}


      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', margin: '20px' }}>
        <button onClick={toggleEdit} style={btnStyle}>
          {isEditing ? '💾 Save' : '✏️ Edit'}
        </button>

        {
          isEditing ? (
            <button onClick={() => setIsEditing(false)} style={{ ...btnStyle, backgroundColor: '#c71f0cff' }}>❌ Cancel</button>
          ) : (
            <>
              <button onClick={handleSavePDF} style={{ ...btnStyle, backgroundColor: '#f39c12' }}>💾 Save as PDF</button>
              <button onClick={() => window.print()} style={{ ...btnStyle, backgroundColor: '#16a085' }}>🖨️ Print</button>
            </>
          )
        }
      </div>
    </Suspense>
  );
}

// Styles
const containerStyle = {
  width: '70%',
  padding: '20px',
  backgroundColor: 'white',
  margin: '50px auto',
  boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
  borderRadius: '6px',
  fontFamily: 'Segoe UI, sans-serif',
  fontSize: '14px',
  boxSizing: 'border-box',
};

const sectionHeader = {
  backgroundColor: '#2980b9',
  color: 'white',
  padding: '5px 10px',
  margin: '5px 0 10px 0px',
  fontWeight: 'bold',
  borderRadius: '5px',
  fontSize: '20px',
  textAlign: 'center', // This will 
  // fontFamily:'Arial'
  //  font-family: Arial, sans-serif;
};

const imageStyle = {
  width: '120px',
  height: '130px',
  objectFit: 'cover',
  border: '3px solid #2980b9',
  borderRadius: '10px',
};

const btnStyle = {
  backgroundColor: '#3498db',
  color: 'white',
  padding: '10px 20px',
  fontSize: '16px',
  border: 'none',
  borderRadius: '6px',
  cursor: 'pointer',
};

const fancyTableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: '14px',
  textAlign: 'left',
};

const fancyTableStyleForUrdu = {
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: '14px',
  textAlign: 'right',
};

const cellLeftStyle = {
  padding: '5px',
  width: '50%',
  fontWeight: 'bold',
};

const cellRightStyle = {
  padding: '6px',
  width: '50%',
};
