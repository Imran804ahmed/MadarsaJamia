'use client';
import { useParams } from 'next/navigation';
import styles from './GenerateReceipt.module.css';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import SessionGuard from '../../components/SessionGuard';
import { ShowFinPageTo } from '../../utils/constants';

export default function GenerateReceiptLayout() {
  return (
    // <Suspense fallback={<div>Loading...</div>}>
    <Suspense>
      <GenerateReceipt />
    </Suspense>
  );
}

function GenerateReceipt() {
  const [student, setStudent] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const searchParams = useSearchParams();
  const std_Id = searchParams.get('id');
  const id = std_Id;

  const [popupVisible, setPopupVisible] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const [popupType, setPopupType] = useState('success'); // 'success' | 'error'

  const [formData, setFormData] = useState({
    Select_slip: "jamiaphase01",
    Receipt_Number: "",
    Book_Number: "",
    Current_Date: "",
    Person_gender: "",
    Person_Name: "",
    Person_phone_num: "",
    Person_Amount: "",
    Amount_Purpose: "",
    Payment_Term: "",
    Payment_Method: "",
    Signature: "",
    Feedback: "",
  });

  const [showReceipt, setShowReceipt] = useState(false); // New state to control when to display the receipt

  const handleSavePDF = async () => {
    if (typeof window === 'undefined') return;

    const html2canvas = (await import('html2canvas')).default;
    const jsPDF = (await import('jspdf')).jsPDF;

    const element = document.getElementById('receiptSheet');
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
    pdf.save(`${formData.Person_Name}.pdf`);
  };

  const handleSaveJPG = async () => {
    if (typeof window === 'undefined') return;

    const html2canvas = (await import('html2canvas')).default;

    const element = document.getElementById('receiptSheet');

    // Ensure the full height is captured
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      // scrollY: -window.scrollY,  // Adjust for page scrolling
      // scrollX: -window.scrollX,  // Adjust for page scrolling
      // height: element.scrollHeight, // Ensure the full height is captured
    });

    // Convert canvas to image and create a download link
    const imgData = canvas.toDataURL('image/jpeg');

    // Create an anchor tag to trigger download
    const a = document.createElement('a');
    a.href = imgData;
    a.download = `${formData.Person_Name}.jpg`;
    a.click(); // Trigger the download
  };

  const handleAmountNumber = (e) => {
    const { name, value } = e.target;

    // Remove any non-numeric characters (except commas)
    let formattedValue = value.replace(/[^\d]/g, '');

    // Format the number with commas as a thousand separator
    formattedValue = formattedValue.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

    // Update the form state with the formatted value
    setFormData((prevData) => ({
      ...prevData,
      [name]: formattedValue
    }));
  };
  const handleMobileNumber = (e) => {
    const { name, value } = e.target;
    let formattedValue = value.replace(/\D/g, '');
    if (formattedValue.length <= 11 && /^03/.test(formattedValue)) {
      setFormData({ ...formData, [name]: formattedValue });
    } else if (formattedValue.length <= 11) {
      setFormData({ ...formData, [name]: formattedValue });
    }
  };

  const handleChange = async (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Show the receipt after form submission
    // setShowReceipt(true);
  };
  const viewslipfunction = async (e) => {
    e.preventDefault();
    // Show the receipt after form submission
    setShowReceipt(!showReceipt);
  };

  const slips = [
    { value: 'jamiaphase01', label: 'Madarsa Jamia Ali', slipColor: '3px solid #11790aff' },
    { value: 'jamiaphase02', label: 'Complex Jamia Ali', slipColor: '3px solid #134b9eff' },
    { value: 'fikreakhiratWelfare1', label: 'Fikreakhirat Welfare', slipColor: '3px solid #7b3b56ff' },
    // { value: 'fikreakhiratWelfare', label: 'Fikreakhirat Welfare', slipColor: '3px solid #96a00bff' },
    // { value: 'Hadiya', label: 'Qurbani' }, // Uncomment if needed
  ];

  const selectedSlip = slips.find((slip) => slip.value === formData.Select_slip);
  const borderColor = selectedSlip ? selectedSlip.slipColor : '3px solid #ccc'; // Default border if no slip selected

  return (
    <SessionGuard
      userRoll={ShowFinPageTo}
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

        <h2 className={styles.heading}>Create New Receipt</h2>
        <form className={styles.container} onSubmit={handleSubmit}>

          <div className={styles.formGrid}>

            <div className={styles.DevInputField}>
              <label htmlFor="Select_slip" className={styles.InputLabel}>
                Select Slip:
              </label>
              <select
                className={styles.InputField}
                name="Select_slip"
                value={formData.Select_slip}
                onChange={handleChange}
              >
                {slips.map((slip) => (
                  <option key={slip.value} value={slip.value}>
                    {slip.label}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="Receipt_Number" className={styles.InputLabel}>Receipt Number:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Receipt Number"
                name="Receipt_Number"
                value={formData.Receipt_Number}
                onChange={handleChange}
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="Book_Number" className={styles.InputLabel}>Book Number:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Book Number"
                name="Book_Number"
                value={formData.Book_Number}
                onChange={handleChange}
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="Current_Date" className={styles.InputLabel}>Current Date:</label>
              <input
                type="date"
                className={styles.InputField}
                name="Current_Date"
                value={formData.Current_Date}
                onChange={handleChange}
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="Person_gender" className={styles.InputLabel}>Gender:</label>
              <select
                className={styles.InputField}
                name="Person_gender"
                value={formData.Person_gender}
                onChange={handleChange}
              >
                <option value=" ">Select</option>
                <option value="Mr.">Mr</option>
                <option value="Mrs.">Mrs</option>
                <option value="Miss.">Miss</option>
                <option value="M/s.">M/s</option>

              </select>
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="Person_Name" className={styles.InputLabel}>Person Name:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Person Name"
                name="Person_Name"
                value={formData.Person_Name}
                onChange={handleChange}
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="Person_phone_num" className={styles.InputLabel}>Person Phone Number:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Person Phone Number"
                name="Person_phone_num"
                value={formData.Person_phone_num}
                onChange={handleMobileNumber}
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="Person_Amount" className={styles.InputLabel}>Amount:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Person Amount"
                name="Person_Amount"
                value={formData.Person_Amount}
                onChange={handleAmountNumber}
              />
            </div>

            {/* <div className={styles.DevInputField}>
              <label htmlFor="Amount_Purpose" className={styles.InputLabel}>Amount Purpose:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Amount Purpose"
                name="Amount_Purpose"
                value={formData.Amount_Purpose}
                onChange={handleChange}
              />
            </div> */}

            <div className={styles.DevInputField}>
              <label htmlFor="Amount_Purpose" className={styles.InputLabel}>Amount Purpose:</label>
              <select
                className={styles.InputField}
                name="Amount_Purpose"
                value={formData.Amount_Purpose}
                onChange={handleChange}
              >
                <option value=" ">Select</option>
                <option value="Land">Land</option>
                <option value="Construction">Construction</option>
                <option value="Cement">Cement</option>
                <option value="Labour">Labour</option>
                <option value="Crush">Crush</option>
                <option value="Saria">Saria</option>
                <option value="Water Profing">Water Profing</option>
                <option value="Salaries">Salaries</option>
                <option value="Foods">Foods</option>
                <option value="Education Sport">Education Sport</option>
                <option value="Rashan">Rashan</option>
                <option value="Books">Books</option>
                <option value="Quran">Quran</option>
                {/* <option value="Hadiya">Qurbani</option> */}
              </select>
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="Payment_Term" className={styles.InputLabel}>Payment Term:</label>
              <select
                className={styles.InputField}
                name="Payment_Term"
                value={formData.Payment_Term}
                onChange={handleChange}
              >
                <option value=" ">Select</option>
                <option value="Zakat / زکوۃ">Zakat / زکوۃ</option>
                <option value="Sadqah / صدقہ">Sadqah / صدقہ</option>
                <option value="Fitrah / فطرہ">Fitrah / فطرہ</option>
                <option value="Donation / عطیہ">Donation / عطیہ</option>
                <option value="Hadiya / ہدیہ">Hadiya / ہدیہ</option>
              </select>
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="Payment_Method" className={styles.InputLabel}>Payment Method:</label>
              <select
                className={styles.InputField}
                name="Payment_Method"
                value={formData.Payment_Method}
                onChange={handleChange}
              >
                <option value=" ">Select</option>
                <option value="FK Faysal Account">FK Faysal Account</option>
                <option value="Meezan Account">Meezan Account</option>
                <option value="Ub Faysal Account">Ub Faysal Account</option>
                <option value="Ab Faysal Account">Ab Faysal Account</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="Signature" className={styles.InputLabel}>Signature:</label>
              <select
                className={styles.InputField}
                name="Signature"
                value={formData.Signature}
                onChange={handleChange}
              >
                <option value=" ">Select</option>
                <option value="Aqeel Ahmed">Aqeel Ahmed</option>
                <option value="Manzoor Ahmed">Manzoor Ahmed</option>
                <option value="Ubaid Ur Rehman">Ubaid Ur Rehman</option>
              </select>
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="Feedback" className={styles.InputLabel}>Feedback</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Feedback"
                name="Feedback"
                value={formData.Feedback}
                onChange={handleChange}
              />
            </div>

          </div>

          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <div style={{ display: 'flex', marginTop: '20px', justifyContent: 'space-around', alignItems: 'center', width: '30%' }}>

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.viewButton}
                  onClick={viewslipfunction}  // Separate the function for "View Slip"
                >
                  {showReceipt ? 'Hide Slip' : 'View Slip'}
                </button>
              </div>


              <div className={styles.formActions}>
                <button
                  type="submit"
                  className={styles.submitButton}
                >
                  Create Slip
                </button>
              </div>
            </div>
          </div>


        </form>

        {/* Display the receipt data after the form is submitted */}
        {showReceipt && (
          // {showReceipt && (
          <div id="receiptSheet" style={{
            ...containerStyle,
            backgroundImage: `url(/portal/${formData.Select_slip}.jpg)`,
            backgroundRepeat: 'no-repeat',
            // backgroundSize: 'cover',
            backgroundSize: '100%',
            // width: '80%',
            // height:'400px',
            // height: '550px',
            // margin:'30px',
            // padding: '45mm 10mm 5mm 10mm',
            padding: '13% 3% 1% 3%',

          }}>

            <div style={{
              width: formData.Select_slip == 'jamiaphase02' ? '80%' : '100%'
              // backgroundPosition: 'center',
              // border: borderColor,
              // backgroundColor: 'red',
              // width: '100%', // Set width explicitly
            }}>

              <div style={{
                // backgroundColor: 'yellow',
                // margin: '150px 10px 0px 10px',
                // width: formData.Select_slip == 'jamiaphase02' ? '80%' : '100%'

              }}>

                <div style={{ display: 'flex', justifyContent: 'space-around' }}>

                  <div style={{ display: 'flex', alignItems: 'center', width: '30%' }}>
                    <p style={{ ...CommanTextHeading }}>Receipt No.</p>
                    <p style={{ ...CommanTextHeading, borderBottom: '2px solid black', width: '60%', textAlign: 'center' }}>
                      {formData.Receipt_Number ? formData.Receipt_Number : '─'}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', width: '35%' }}>
                    <p style={{ ...CommanTextHeading }}>Book No.</p>
                    <p style={{ ...CommanTextHeading, borderBottom: '2px solid black', width: '60%', textAlign: 'center' }}>
                      {formData.Book_Number ? formData.Book_Number : '─'}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', width: '35%' }}>
                    <p style={{ ...CommanTextHeading }}>Date:</p>
                    <p style={{ ...CommanTextHeading, borderBottom: '2px solid black', width: '80%', textAlign: 'center' }}>
                      {formData.Current_Date ? new Date(formData.Current_Date).toLocaleDateString('en-GB') : '─'}
                    </p>
                    <p style={{ ...CommanTextHeading }}>{':' + 'تاریخ'}</p>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4mm', }}>

                  <div style={{ display: 'flex', alignItems: 'center', width: '40%', }}>
                    <p style={{ ...CommanTextHeading }}>Ph:</p>
                    <p style={{ ...CommanTextHeading, borderBottom: '2px solid black', width: '60%', textAlign: 'center' }}>
                      {formData.Person_phone_num ? formData.Person_phone_num : '─'}
                    </p>
                    <p style={{ ...CommanTextHeading }}>{':' + 'فون نمبر'}</p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', width: '55%', }}>
                    <p style={{ ...CommanTextHeading }}>Name:</p>
                    <p style={{ ...CommanTextHeading, borderBottom: '2px solid black', width: '90%', textAlign: 'center' }}>
                      {formData.Person_Name ? formData.Person_gender + ' ' + formData.Person_Name : '─'}
                      {/* {formData.Person_Name} */}
                    </p>
                    <p style={{ ...CommanTextHeading }} >{':' + 'نام'}</p>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4mm', }}>
                  <div style={{ display: 'flex', alignItems: 'center', width: '40%' }}>
                    <p style={{ ...CommanTextHeading }}>Amount:</p>
                    <p style={{ ...CommanTextHeading, borderBottom: '2px solid black', width: '60%', textAlign: 'center' }}>
                      {formData.Person_Amount + '/- PKR'}
                    </p>
                    <p style={{ ...CommanTextHeading }}>{':' + 'رقم'} </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', width: '60%', justifyContent: 'flex-end', }}>
                    <p style={{ ...CommanTextHeading }}>Purpose:</p>
                    <p style={{ ...CommanTextHeading, borderBottom: '2px solid black', width: '90%', textAlign: 'center' }}>
                      {formData.Amount_Purpose ? formData.Amount_Purpose : '─'}
                    </p>
                    <p style={{ ...CommanTextHeading }}>{':' + 'مقصد'}</p>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4mm', }}>

                  <div style={{ display: 'flex', alignItems: 'center', width: '40%', }}>
                    <p style={{ ...CommanTextHeading }}>Term: </p>
                    <p style={{ ...CommanText, borderBottom: '2px solid black', width: '40%', textAlign: 'center' }}>
                      {formData.Payment_Term ? formData.Payment_Term : '─'}
                    </p>
                    <p style={{ ...CommanTextHeading }}>{':' + 'مد'}</p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', width: '70%', }}>
                    <p style={{ ...CommanTextHeading }}>Payment Mode:</p>
                    <p style={{ ...CommanText, borderBottom: '2px solid black', width: '45%', textAlign: 'center' }}>
                      {formData.Payment_Method ? formData.Payment_Method : '─'}
                    </p>
                    <p style={{ ...CommanTextHeading }}> {':' + 'ادائیگی کا طریقہ'}</p>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4mm', }}>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      width: '55%',
                      borderBottom: formData.Feedback ? '2px solid black' : 'none'
                    }}
                  >
                    <p style={{ ...CommanTextHeading, width: '100%', textAlign: 'center' }}> {formData.Feedback} </p>

                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', width: '40%' }}>
                    <p style={{ ...CommanTextHeading }}>Executor:</p>
                    <p style={{ ...CommanText, borderBottom: '2px solid black', width: '45%', textAlign: 'center' }}>
                      {formData.Signature ? formData.Signature : "─"}
                    </p>
                    <p style={{ ...CommanTextHeading }}> {':' + 'اجراء کنندہ'}</p>

                  </div>

                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '5mm' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      width: '100%',
                    }}
                  >
                    <p style={{ fontSize: '14px', width: '100%', textAlign: 'center' }}> This is computer generated receipt, therefore, no signature is required. </p>

                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {showReceipt && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', margin: '20px' }}>
            <button onClick={handleSavePDF} style={{ ...btnStyle, backgroundColor: '#f39c12' }}>💾 Save as PDF</button>
            <button onClick={handleSaveJPG} style={{ ...btnStyle, backgroundColor: '#3498db' }}>📸 Save as JPG</button>
            <button onClick={() => window.print()} style={{ ...btnStyle, backgroundColor: '#16a085' }}>🖨️ Print</button>
          </div>
        )

        }
      </Suspense>
    </SessionGuard>
  );
}

const containerStyle = {
  width: '90vw', // 90% of the viewport width
  maxWidth: '350mm', // Set max width to A4 size
  // height: '140mm', // Let the height adjust dynamically
  height: 'auto', // Let the height adjust dynamically
  padding: '20px', // Adjust padding to make it look good
  margin: '20px auto', // Center the container
  boxShadow: '0 10px 25px rgba(0,0,0,0.2)', // Keep the shadow
  fontFamily: 'Segoe UI, sans-serif',
  backgroundColor: 'white', // Clean background
  boxSizing: 'border-box', // Ensure padding doesn't overflow the container
  overflow: 'hidden', // Hide overflow if content exceeds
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

const CommanTextHeading = {
  fontSize: '18px',
  fontWeight: 'bold'
};
const CommanText = {
  fontSize: '16px',
  fontWeight: 'bold'
};
