'use client';
import { useParams } from 'next/navigation';
import styles from './GenerateCard.module.css';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import SessionGuard from '../../components/SessionGuard';
import { ShowMornPageTo } from '../../utils/constants'
import { getAuthHeadersFormData } from '../../utils/getAuthHeaders.js';
import { sharpCardPhotos } from '../../utils/sharpCardPhotos';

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
    std_Issue_date: "",
    std_Exp_date: "",
    std_picture: "",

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
          // std_Issue_date: parsed.std_Issue_date || "",
          std_Issue_date: parsed.std_Issue_date ? new Date(new Date(parsed.std_Issue_date).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0] : "",
          std_Exp_date: parsed.std_Exp_date ? new Date(new Date(parsed.std_Exp_date).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0] : "",
          std_picture: parsed.std_picture || "",

        });
      }
    }
  }, [id]);

  const handleSavePDF = async () => {
    if (typeof window === 'undefined') return;

    const html2canvas = (await import('html2canvas')).default;
    const jsPDF = (await import('jspdf')).jsPDF;

    const cardFormat = [85.6, 53.98]; // standard CR-80 card size (mm), landscape

    const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: cardFormat,
    });

    const addCardPage = async (elementId, isFirstPage) => {
      const element = document.getElementById(elementId);
      const canvas = await html2canvas(element, {
        onclone: sharpCardPhotos,
        scale: 3,
        useCORS: true,
      });
      const imgData = canvas.toDataURL('image/jpeg');

      if (!isFirstPage) {
        pdf.addPage(cardFormat, 'landscape');
      }

      const pageWidth = pdf.internal.pageSize.getWidth();
      const imgHeight = (canvas.height * pageWidth) / canvas.width;
      pdf.addImage(imgData, 'JPEG', 0, 0, pageWidth, imgHeight);
    };

    await addCardPage('cardFront', true);
    await addCardPage('cardBack', false);

    pdf.save(`student_card_${formData.std_name}.pdf`);
  };

  if (!student) return <p>Loading...</p>;

  const date = new Date();
  const options = { year: 'numeric', month: 'short' };
  const currentMonthYear = date.toLocaleDateString('en-US', options).toUpperCase();

  const toggleEdit = async (e) => {
    setIsEditing((prev) => !prev); // Toggle edit mode

    // When switching to edit mode, populate formData with current student data
    if (isEditing) {
      console.log('Edit mode toggled. Current formData:', formData); // Log the formData when toggling edit mode
      sessionStorage.setItem('viewStudent', JSON.stringify(formData));
      e.preventDefault();

      // Create FormData to send data including files
      const formDataToSend = new FormData();

      // Conditionally set data based on language selection
      if (language === 'english') {
        // Set only English fields
        formDataToSend.append('id', id);
        formDataToSend.append('roll_number', formData.roll_number);
        formDataToSend.append('std_name', formData.std_name);
        formDataToSend.append('std_fname', formData.std_fname);
        formDataToSend.append('std_fphone', formData.std_fphone);
        formDataToSend.append('std_class', formData.std_class);
        formDataToSend.append('std_status', formData.std_status);
        formDataToSend.append('std_age', formData.std_age);
        formDataToSend.append('std_tutorname', formData.std_tutorname);
        formDataToSend.append('std_sponser', formData.std_sponser);
        formDataToSend.append('std_picture', formData.std_picture);
        formDataToSend.append('std_Issue_date', formData.std_Issue_date);
        formDataToSend.append('std_Exp_date', formData.std_Exp_date);
      } else if (language === 'urdu') {
        // Set only Urdu fields
        formDataToSend.append('id', id);
        formDataToSend.append('roll_number', formData.roll_number);
        formDataToSend.append('std_name_urdu', formData.std_name_urdu);
        formDataToSend.append('std_fname_urdu', formData.std_fname_urdu);
        formDataToSend.append('std_Address_urdu', formData.std_Address_urdu);
        formDataToSend.append('std_class_urdu', formData.std_class_urdu);
        formDataToSend.append('std_age', formData.std_age);
        formDataToSend.append('std_tutorname', formData.std_tutorname);
        formDataToSend.append('std_sponser', formData.std_sponser);
        formDataToSend.append('std_picture', formData.std_picture);
        formDataToSend.append('std_Issue_date', formData.std_Issue_date);
        formDataToSend.append('std_Exp_date', formData.std_Exp_date);
      }

      // Submit the form data to the backend
      try {
        const response = await fetch('/portal/api/morn_stds', {
          method: 'PUT',
          headers: getAuthHeadersFormData(),
          body: formDataToSend,
        });

        if (!response.ok) {
          throw new Error('Network response was not ok');
        }

        const result = await response.json();
        console.log('result----->', result);

        if (result.success) {
          setPopupMessage('Form submitted successfully!');
          setPopupType('success');
          setPopupVisible(true);

          // Set a timeout to refresh the page after 1 second
          setTimeout(() => {
            setPopupVisible(false);
            // window.location.reload(); // Refresh the page after 1 second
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
                  // std_Issue_date: parsed.std_Issue_date || "",
                  std_Issue_date: parsed.std_Issue_date ? new Date(new Date(parsed.std_Issue_date).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0] : "",
                  std_Exp_date: parsed.std_Exp_date ? new Date(new Date(parsed.std_Exp_date).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0] : "",
                  // std_Exp_date: parsed.std_Exp_date ? new Date(parsed.std_Exp_date).toISOString().split('T')[0] : "",
                  std_picture: parsed.std_picture || "",

                });
              }
            }
          }, 2000); // 1000ms = 1 second
        } else {
          throw new Error(result.message || 'Something went wrong while submitting the form');
        }

      } catch (error) {
        console.log("error-1-->", error);
        setPopupMessage(error.message || 'Failed to submit form');
        setPopupType('error');
        setPopupVisible(true);

        // Set a timeout to hide the error popup after 3 seconds
        setTimeout(() => {
          setPopupVisible(false);
        }, 3000); // 3000ms = 3 seconds
      }
    }
  };

  return (
     <SessionGuard
            userRoll={ShowMornPageTo}
        >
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

      <div className={styles.pageWrap}>

        {/* Language toggle buttons */}
        <div className={styles.langToggle}>
          <div className={styles.langToggleInner}>
            <button
              onClick={() => setLanguage('english')}
              className={`${styles.langBtn} ${language === 'english' ? styles.langBtnActive : ''}`}
            >
              🇬🇧 English
            </button>
            <button
              onClick={() => setLanguage('urdu')}
              className={`${styles.langBtn} ${language === 'urdu' ? styles.langBtnActive : ''}`}
            >
              اردو
            </button>
          </div>
        </div>

        <div id="marksheet" className={styles.cardsStack}>
          {language === 'english' ? (
            <>
              <div id="cardFront" className={styles.idCard}>
                <img
                  src="/portal/FormTopImg-01.jpg"
                  alt="Form Top"
                  className={styles.bannerImg}
                />
                <h3 className={styles.cardTitle}>Student ID Card</h3>
                <div className={styles.infoBlock}>
                  <div className={styles.photoWrap}>
                    <div
                      role="img"
                      aria-label="student"
                      className={styles.studentPhoto}
                      data-card-photo
                      style={{ backgroundImage: `url("${formData.std_picture ? `/portal${formData.std_picture}` : 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSAfx2vNtYzU3olCPcwiDoejPcys0ZO5kGxxs0UD6xsaV3MpdUATBQLbmfPCl9KBdUIvzE&usqp=CAU'}")` }}
                    />
                    {formData.roll_number && (
                      <span className={styles.rollBadge}>#{formData.roll_number}</span>
                    )}
                  </div>
                  <table className={styles.infoTable}>
                    <tbody>
                      {[
                        ['Student Name:', 'std_name'],
                        ['Father/Gurdian:', 'std_fname'],
                        ['Age:', 'std_age'],
                        ['Class:', 'std_class'],
                      ].map((row, i) => (
                        <tr key={i} className={styles.infoRow}>
                          <td className={styles.infoLabel}>{row[0]}</td>
                          <td className={styles.infoValue}>
                            {isEditing ? (
                              <input
                                type="text"
                                value={formData[row[1]]} // Access student data by the key (row[1])
                                onChange={(e) => {
                                  const updatedFormData = { ...formData, [row[1]]: e.target.value }; // Dynamically set field name
                                  setFormData(updatedFormData);
                                  console.log('Updated formData:', updatedFormData);
                                }}
                                className={styles.editInput}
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

              <div id="cardBack" className={styles.idCard}>
                <h3 className={styles.cardTitle}>Card Details</h3>
                <table className={styles.infoTable}>
                  <tbody>
                    {[
                      ['Roll Number:', 'roll_number'],
                      ['Contact:', 'std_fphone'],
                      ['Address:', 'std_fcurrentaddress'],
                      ['Issue Date:', 'std_Issue_date'],
                      ['Expire Date:', 'std_Exp_date'],
                    ].map((row, i) => (
                      <tr key={i} className={styles.infoRow}>
                        <td className={styles.infoLabel}>{row[0]}</td>
                        <td className={styles.infoValue}>
                          {isEditing ? (
                            row[1] === 'std_Exp_date' ? (
                              <input
                                type="date"
                                value={formData[row[1]]}
                                onChange={(e) => {
                                  const updatedFormData = { ...formData, [row[1]]: e.target.value };
                                  setFormData(updatedFormData);
                                  console.log('Updated formData:', updatedFormData);
                                }}
                                className={styles.editInput}
                              />
                            ) :
                              row[1] === 'std_Issue_date' ? (
                                <input
                                  type="date"
                                  value={formData[row[1]]}
                                  onChange={(e) => {
                                    const updatedFormData = { ...formData, [row[1]]: e.target.value };
                                    setFormData(updatedFormData);
                                    console.log('Updated formData:', updatedFormData);
                                  }}
                                  className={styles.editInput}
                                />
                              )
                                : (
                                  <input
                                    type="text"
                                    value={formData[row[1]]} // Access student data by the key (row[1])
                                    onChange={(e) => {
                                      const updatedFormData = { ...formData, [row[1]]: e.target.value }; // Dynamically set field name
                                      setFormData(updatedFormData);
                                      console.log('Updated formData:', updatedFormData);
                                    }}
                                    className={styles.editInput}
                                  />
                                )
                          ) : (
                            row[1] === 'id' ? formData[row[1]] : formData[row[1]] // Handle student ID for display
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>

                </table>

              </div>
            </>
          ) : (
            <>
              <div id="cardFront" className={styles.idCard}>
                <img
                  src="/portal/FormTopImg-01.jpg"
                  alt="Form Top"
                  className={styles.bannerImg}
                />
                <h3 className={styles.cardTitle}>Student ID Card</h3>
                <div className={styles.infoBlock}>
                  <table className={`${styles.infoTable} ${styles.infoTableRtl}`}>
                    <tbody>
                      {[
                        ['طالب علم کا نام', 'std_name_urdu'],
                        ['والد کا نام', 'std_fname_urdu'],
                        ['عمر', 'std_age'],
                        ['کلاس', 'std_class_urdu'],
                      ].map((row, i) => (
                        <tr key={i} className={styles.infoRow}>
                          <td className={styles.infoValue}>
                            {isEditing ? (
                              <input
                                type="text"
                                value={formData[row[1]]} // Access student data by the key (row[1])
                                onChange={(e) => {
                                  const updatedFormData = { ...formData, [row[1]]: e.target.value }; // Dynamically set field name
                                  setFormData(updatedFormData);
                                  console.log('Updated formData:', updatedFormData);
                                }}
                                className={styles.editInput}
                              />
                            ) : (

                              formData[row[1]] // Default case for other fields
                            )}
                          </td>
                          <td className={styles.infoLabel}><p>{':' + row[0]}</p></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className={styles.photoWrap}>
                    <div
                      role="img"
                      aria-label="student"
                      className={styles.studentPhoto}
                      data-card-photo
                      style={{ backgroundImage: `url("${student.std_picture ? `/portal${student.std_picture}` : 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSAfx2vNtYzU3olCPcwiDoejPcys0ZO5kGxxs0UD6xsaV3MpdUATBQLbmfPCl9KBdUIvzE&usqp=CAU'}")` }}
                    />
                    {formData.roll_number && (
                      <span className={styles.rollBadge}>#{formData.roll_number}</span>
                    )}
                  </div>
                </div>
              </div>

              <div id="cardBack" className={styles.idCard}>
                <h3 className={styles.cardTitle} dir="rtl">تفصیلات</h3>
                <table className={`${styles.infoTable} ${styles.infoTableRtl}`}>
                  <tbody>
                    {[
                      // ['ٹیوٹر کا نام', 'std_tutorname'],
                      // ['طالب علم کا ID', id],
                      ['رول نمبر', 'roll_number'],
                      ['رابطہ نمبر', 'std_fphone'],
                      ['پتہ', 'std_Address_urdu'],
                      ['میعاد شروع', 'std_Issue_date'],
                      ['میعاد ختم', 'std_Exp_date'],
                    ].map((row, i) => (
                      <tr key={i} className={styles.infoRow}>
                        <td className={styles.infoValue}>
                          {isEditing ? (
                            row[1] === 'std_Exp_date' ? (
                              <input
                                type="date"
                                value={formData[row[1]]}
                                onChange={(e) => {
                                  const updatedFormData = { ...formData, [row[1]]: e.target.value };
                                  setFormData(updatedFormData);
                                  console.log('Updated formData:', updatedFormData);
                                }}
                                className={styles.editInput}
                              />
                            ) :
                              row[1] === 'std_Issue_date' ? (
                                <input
                                  type="date"
                                  value={formData[row[1]]}
                                  onChange={(e) => {
                                    const updatedFormData = { ...formData, [row[1]]: e.target.value };
                                    setFormData(updatedFormData);
                                    console.log('Updated formData:', updatedFormData);
                                  }}
                                  className={styles.editInput}
                                />
                              )

                                : (
                                  <input
                                    type="text"
                                    value={formData[row[1]]} // Access student data by the key (row[1])
                                    onChange={(e) => {
                                      const updatedFormData = { ...formData, [row[1]]: e.target.value }; // Dynamically set field name
                                      setFormData(updatedFormData);
                                      console.log('Updated formData:', updatedFormData);
                                    }}
                                    className={styles.editInput}
                                  />
                                )
                          ) : (
                            row[1] === 'id' ? formData[row[1]] : formData[row[1]] // Handle student ID for display
                          )}
                        </td>
                        <td className={styles.infoLabel}><p>{':' + row[0]}</p></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}


        </div>

        <div className={styles.actionsBar}>
          <button onClick={toggleEdit} className={`${styles.actionBtn} ${isEditing ? styles.btnSave : styles.btnEdit}`}>
            {isEditing ? '💾 Save' : '✏️ Edit'}
          </button>

          {
            isEditing ? (
              <button onClick={() => setIsEditing(false)} className={`${styles.actionBtn} ${styles.btnCancel}`}>❌ Cancel</button>
            ) : (
              <>
                <button onClick={handleSavePDF} className={`${styles.actionBtn} ${styles.btnPdf}`}>💾 Save as PDF</button>
                <button onClick={() => window.print()} className={`${styles.actionBtn} ${styles.btnPrint}`}>🖨️ Print</button>
              </>
            )
          }
        </div>
      </div>
    </Suspense>
    </SessionGuard>
  );
}
