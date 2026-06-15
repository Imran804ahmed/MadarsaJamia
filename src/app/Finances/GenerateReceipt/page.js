'use client';
import { useParams } from 'next/navigation';
import styles from './GenerateReceipt.module.css';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import SessionGuard from '../../components/SessionGuard';
import { ShowFinPageTo } from '../../utils/constants';
import { getAuthHeaders } from '../../utils/getAuthHeaders.js';
import { Inter, Lora, JameelNooriNastaleeqKasheeda } from 'next/font/google';

export default function GenerateReceiptLayout() {
  return (
    // <Suspense fallback={<div>Loading...</div>}>
    <Suspense>
      <GenerateReceipt />
    </Suspense>
  );
}

function GenerateReceipt() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [popupVisible, setPopupVisible] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const [popupType, setPopupType] = useState('success'); // 'success' | 'error'
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Initialize state for the checkbox
  const [isTermVisible, setIsTermVisible] = useState(true);

  const handleCheckboxChange = (e) => {
    setIsTermVisible(e.target.checked); // Update checkbox visibility state

  };

  const [formData, setFormData] = useState({
    slip_method: "Complex Jamia Ali",
    receipt_no: "",
    book_no: "",
    Pay_Mode: "IN",
    slip_date: "",
    Person_gender: "",
    sliper_name: "",
    sliper_phone: "",
    sliper_amount: "",
    amount_purpose: "",
    amount_term: "",
    transac_method: "",
    signature: "",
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
      orientation: 'landscape',
      unit: 'mm',
      format: [210, 90] // Custom size in mm (width x height for landscape A5)
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgHeight = (canvas.height * pageWidth) / canvas.width;

    pdf.addImage(imgData, 'JPEG', 0, 0, pageWidth, imgHeight);
    pdf.save(`${formData.sliper_name}-${formData.receipt_no}.pdf`);
  };

  const handleSaveJPG = async () => {
    if (typeof window === 'undefined') return;

    const html2canvas = (await import('html2canvas')).default;

    const element = document.getElementById('receiptSheet');

    // Ensure the full height is captured
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
    });

    // Convert canvas to image and create a download link
    const imgData = canvas.toDataURL('image/jpeg');

    // Create an anchor tag to trigger download
    const a = document.createElement('a');
    a.href = imgData;
    a.download = `${formData.sliper_name}-${formData.receipt_no}.jpg`;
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
    setIsSubmitting(true);

    const form = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      if (value !== null && value !== undefined) {
        form.append(key, String(value));
      }
    });

    try {
      const response = await fetch("/portal/api/finance/slips", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(formData),
      });

      // Get the response as JSON
      const responseJson = await response.json();  // This will parse the response as JSON
      console.log("Response JSON:", responseJson);

      if (!response.ok) {
        let msg = "Failed to submit form";
        try {
          msg = responseJson?.message || msg;
        } catch (_) { }
        throw new Error(msg);
      }

      const result = responseJson; // Use the parsed response
      console.log("result--->", result);

      setPopupMessage("Slip created successfully!");
      setPopupType("success");
      setPopupVisible(true);

      if (formData.Pay_Mode == 'IN') {
        handleSaveJPG()
      }

      setTimeout(() => {
        setPopupVisible(false);
        router.back();
      }, 2000);
    } catch (error) {
      console.log("error-3-->", error);
      setPopupMessage(error.message || "Something went wrong");
      setPopupType("error");
      setPopupVisible(true);

      setTimeout(() => {
        setPopupVisible(false);
      }, 3000);
    } finally {
      setIsSubmitting(false);
    }
  };


  const viewslipfunction = async (e) => {
    e.preventDefault();
    // Show the receipt after form submission
    setShowReceipt(!showReceipt);
    // router.back();
  };

  const AmountPurposeArray = {
    madarsa_jamia_ali: [
      { value: "Food / راشن", label: "Food / راشن" },
      { value: "Student Fund / طلبہ فنڈ", label: "Student Fund / طلبہ فنڈ" },
      { value: "Fitrah/Fidyah - فطرہ/فدیہ", label: "Fitrah/Fidyah - فطرہ/فدیہ" },
      { value: "Jamia Ali / مدرسہ اخراجات", label: "Jamia Ali / مدرسہ اخراجات" },
      { value: "Salaries / تنخواہیں", label: "Salaries / تنخواہیں" },
      { value: "Sadqa Bakra /بکرا صدقہ", label: "Sadqa Bakra /بکرا صدقہ" },
      { value: "Jamia Branch (Al Ghaffar) / الغفار", label: "Jamia Branch (Al Ghaffar) / الغفار" },
      { value: "Qurbani khalin / قربانی کی کھالیں", label: "Qurbani khalin / قربانی کی کھالیں" },
      { value: "Takmeel Bukari / تکمیل بخآری شریف", label: "Takmeel Bukari / تکمیل بخآری شریف" },
      { value: "Col Box / چندہ باکس", label: "Col Box / چندہ باکس" },
      { value: "Aitakaf / عطیہ برائے معتکفین", label: "Aitakaf / عطیہ برائے معتکفین" },
    ],
    complex_jamia_ali: [
      { value: "Land / زمین", label: "Land / زمین" },
      { value: "Construction / تعمیرات", label: "Construction / تعمیرات" },
      { value: "Cement / سیمنٹ", label: "Cement / سیمنٹ" },
      { value: "Labour / مزدوری", label: "Labour / مزدوری" },
      { value: "Crush / کرش", label: "Crush / کرش" },
      { value: "Iron-rod / سریا", label: "Iron-rod / سریا" },
      { value: "Water Profing / واٹر پروفنگ-ڈامر", label: "Water Profing / واٹر پروفنگ-ڈامر" },
      { value: "Salaries / تنخواہیں", label: "Salaries / تنخواہیں" },
      { value: "Complex Expenses / کمپلیکس", label: "Complex Expenses / کمپلیکس" },
    ],
    fikreakhirat_welfare: [
      { value: "Food / راشن", label: "Food / راشن" },
      { value: "Salaries / تنخواہیں", label: "Salaries / تنخواہیں" },
      { value: "Fitrah/Fidyah - فطرہ/فدیہ", label: "Fitrah/Fidyah - فطرہ/فدیہ" },
      { value: "Yatim kf/zk یتیم کفالت", label: "Yatim kf/zk یتیم کفالت" },
      { value: "Winter Relief / سردیوں کا سامان", label: "Winter Relief / سردیوں کا سامان" },
      { value: "1 time food / ایک وقت کا کھانا", label: "1 time food / ایک وقت کا کھانا" },
      { value: "Makatib / مکتب", label: "Makatib / مکتب" },
      { value: "Ghazzah/Fls غزہ / فلسطین", label: "Ghazzah/Fls غزہ / فلسطین" },
      { value: "Rozgar / روزگار", label: "Rozgar / روزگار" },
      { value: "For Weddings / شادی فنڈ", label: "For Weddings / شادی فنڈ" },
      { value: "Col Box / چندہ باکس", label: "Col Box / چندہ باکس" },
      { value: "Aitakaf / عطیہ برائے معتکفین", label: "Aitakaf / عطیہ برائے معتکفین" },
      { value: "Medical / میڈیکل", label: "Medical / میڈیکل" },
      { value: "Welfare Expenses / ویلفیر اخراجات", label: "Welfare Expenses / ویلفیر اخراجات" },
    ]
  };

  const payTermArray = {
    complex_jamia_ali: [
      { value: "Nafli-Sadqah / نفلی صدقہ", label: "Nafli-Sadqah / نفلی صدقہ" },
      // { value: "Donation / عطیہ", label: "Donation / عطیہ" },
      // { value: "Sadqah / صدقہ", label: "Sadqah / صدقہ" }
    ],
    madarsa_jamia_ali: [
      { value: "Zakat / زکوۃ", label: "Zakat / زکوۃ" },
      { value: "Sadqah / صدقہ", label: "Sadqah / صدقہ" },
      // { value: "Nafli-Sadqah / نفلی صدقہ", label: "Nafli-Sadqah / نفلی صدقہ" },
      // { value: "Hadiya / ہدیہ", label: "Hadiya / ہدیہ" },
      // { value: "Fitrah / فطرہ", label: "Fitrah / فطرہ" },
      // { value: "Donation / عطیہ", label: "Donation / عطیہ" }
    ],
    fikreakhirat_welfare: [
      { value: "Zakat / زکوۃ", label: "Zakat / زکوۃ" },
      { value: "Sadqah / صدقہ", label: "Sadqah / صدقہ" },
      // { value: "Nafli-Sadqah / نفلی صدقہ", label: "Nafli-Sadqah / نفلی صدقہ" },
      // { value: "Hadiya / ہدیہ", label: "Hadiya / ہدیہ" },
      // { value: "Fitrah / فطرہ", label: "Fitrah / فطرہ" },
      // { value: "Donation / عطیہ", label: "Donation / عطیہ" }
    ],
  };


  const slips = [
    { value: 'Complex Jamia Ali', label: 'Complex Jamia Ali', slipColor: '3px solid #134b9e', slipPicture: 'complex_jamia_ali', slipReceipt: '1672', slipBook: '30' },
    { value: 'Madarsa Jamia Ali', label: 'Madarsa Jamia Ali', slipColor: '3px solid #11790a', slipPicture: 'madarsa_jamia_ali', slipReceipt: '2072', slipBook: '23' },
    { value: 'Fikreakhirat Welfare', label: 'Fikreakhirat Welfare', slipColor: '3px solid #7b3b56', slipPicture: 'fikreakhirat_welfare', slipReceipt: '2000', slipBook: '40' },
  ];

  const selectedSlip = slips.find((slip) => slip.value === formData.slip_method);
  // console.log("selectedSlip--->", selectedSlip)
  const slip_picture = selectedSlip ? selectedSlip.slipPicture : 'madarsa_jamia_ali'; // Default value if no match
  const slip_Receipt = selectedSlip ? selectedSlip.slipReceipt : '2072'; // Default value if no match
  const slip_Book = selectedSlip ? selectedSlip.slipBook : '23'; // Default value if no match

  const pay_mode_Array = [
    { value: "IN", label: "IN" },
    { value: "OUT", label: "OUT" }

  ];

  const selectedPayMode = pay_mode_Array.find((slip) => slip.value === formData.Pay_Mode);
  console.log("selectedPayMode--->", selectedPayMode);

  useEffect(() => {
    // If Pay_Mode is 'OUT', reset receipt_no and book_no, otherwise fetch data
    if (formData.Pay_Mode === 'OUT') {
      fetchData(formData.slip_method, formData.Pay_Mode);
    } else if (formData.Pay_Mode !== 'OUT' && selectedPayMode) {
      fetchData(formData.slip_method, formData.Pay_Mode);
    }
    setIsTermVisible(true)
  }, [formData.Pay_Mode, formData.slip_method]);

  useEffect(() => {
    let length = payTermArray[slip_picture] ? payTermArray[slip_picture].length : 'null';
    console.log('length--->', length);

    if (formData.slip_method === 'Complex Jamia Ali') {
      // Default to the first option if the selected value doesn't exist
      setFormData((prev) => ({
        ...prev,
        amount_term: payTermArray[slip_picture][0].value,
      }));
    }
    else {
      setFormData((prev) => ({
        ...prev,
        amount_term: '',
      }));
    }
  }, [formData.slip_method]);


  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      slip_date: new Date().toISOString().split('T')[0],
    }));
  }, []);




  const fetchData = async (search1, search2) => {
    try {
      const data = await fetch(`/portal/api/finance/slips?dept=${search1}&payMode=${search2}`, { headers: getAuthHeaders() });
      const response = await data.json();
      console.log("response.data---->", response.data)

      if (response.data && response.data.length > 0) {
        // Get the latest receipt number by finding the max receipt number
        if (search2 === 'OUT') {
          // Get the alphabet part and the numeric part from receipt_no
          const latestReceiptNo = Math.max(...response.data.map(item => {
            // Split the receipt_no into the alphabet part and numeric part
            const [alphaPart, numericPart] = item.receipt_no.split('-');

            // Extract the numeric part before the '/'
            const numericValue = numericPart.split('/')[0];

            // Parse the numeric part and return the integer for comparison
            return parseInt(numericValue, 10);
          }));

          // Extract the starting alphabet from one of the entries (assuming all start with the same letter)
          const latestReceiptAlpha = response.data[0]?.receipt_no.split('-')[0]; // Assuming all are the same alphabet

          // Handle the book_no logic, you can modify this part based on your needs
          const latestBookNo = Math.max(...response.data.map(item => {
            return item.book_no === '' ? 0 : 1; // Handling empty book_no
          }));

          console.log("latestReceiptNo--->: ", latestReceiptNo);
          console.log("Starting Alphabet--->: ", latestReceiptAlpha);

          const newReceiptNo = `${latestReceiptAlpha}-${String(latestReceiptNo + 1).padStart(2, '0')}/01`;
          console.log("New Receipt No--->: ", newReceiptNo);
          console.log("Book No---->: ", latestBookNo);

          setFormData((prevFormData) => ({
            ...prevFormData,
            receipt_no: newReceiptNo,
            book_no: latestBookNo,
          }));
        }

        else {
          const latestReceiptNo = Math.max(...response.data.map(item => item.receipt_no));
          const latestBookNo = Math.max(...response.data.map(item => item.book_no));

          const newReceiptNo = latestReceiptNo + 1;
          console.log("New Receipt No--->: ", newReceiptNo);
          console.log("Book No---->: ", latestBookNo);

          setFormData((prevFormData) => ({
            ...prevFormData,
            receipt_no: newReceiptNo,
            book_no: latestBookNo,
          }));
        }
      } else {
        console.log("No slips found.");
        setFormData((prevFormData) => ({
          ...prevFormData,
          receipt_no: '',
          book_no: '',
        }));
      }
    } catch (error) {
      console.log("Error fetching data:", error);
    }
  };


  return (
    <SessionGuard
      userRoll={ShowFinPageTo}
    >
      <Suspense >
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

        <main className={styles.pageShell}>
          <header className={styles.pageHeader}>
            <div>
              <p className={styles.breadcrumb}>Finance Dashboard / Create New Receipt</p>
              <h1 className={styles.heading}>Create New Receipt</h1>
              <p className={styles.subtitle}>Generate and manage donation, income, and expense receipts</p>
            </div>
            <button type="button" className={styles.backButton} onClick={() => router.push('/Finances')}>
              Back to Finance
            </button>
          </header>

        <form className={styles.container} onSubmit={handleSubmit}>
          <div className={styles.sectionHeader}>
            <div>
              <p className={styles.sectionKicker}>Receipt Form</p>
              <h2>Receipt Information</h2>
            </div>
            <span className={styles.formStatus}>{formData.Pay_Mode || 'IN'} Receipt</span>
          </div>

          <div className={styles.formGrid}>

            <div className={styles.DevInputField}>
              <label htmlFor="Pay_Mode" className={styles.InputLabel}>Select Pay Mode:</label>
              <select
                className={styles.InputField}
                name="Pay_Mode"
                value={formData.Pay_Mode}
                onChange={handleChange}
              >
                {/* <option value=" ">Select Pay Mode</option> */}
                {pay_mode_Array.map((slip) => (
                  <option key={slip.value} value={slip.value}>
                    {slip.label}
                  </option>
                ))}

              </select>
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="slip_method" className={styles.InputLabel}>
                Select Slip:
              </label>
              <select
                className={styles.InputField}
                name="slip_method"
                value={formData.slip_method}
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
              <label htmlFor="receipt_no" className={styles.InputLabel} >Receipt Number:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Receipt Number"
                name="receipt_no"
                value={formData.receipt_no}
                onChange={handleChange}
                required
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="book_no" className={styles.InputLabel}>Book Number:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Book Number"
                name="book_no"
                value={formData.book_no}
                onChange={handleChange}
                required
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="slip_date" className={styles.InputLabel}>Current Date:</label>
              <input
                type="date"
                className={styles.InputField}
                name="slip_date"
                value={formData.slip_date || new Date().toISOString().split('T')[0]} // Default to current date
                onChange={handleChange}
                required
              />
            </div>


            <div className={styles.DevInputField}>
              <label htmlFor="Person_gender" className={styles.InputLabel}>Gender:</label>
              <select
                className={styles.InputField}
                name="Person_gender"
                value={formData.Person_gender}
                onChange={handleChange}
                required
              >
                <option value="" disabled>Select</option>
                <option value="Mr.">Mr</option>
                <option value="Mrs.">Mrs</option>
                <option value="Miss.">Miss</option>
                <option value="M/s.">M/s</option>
                <option value="Mohtarma.">Mohtarma</option>

              </select>
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="sliper_name" className={styles.InputLabel}>Person Name:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Person Name"
                name="sliper_name"
                value={formData.sliper_name}
                onChange={handleChange}
                required
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="sliper_phone" className={styles.InputLabel}>Person Phone Number:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Person Phone Number"
                name="sliper_phone"
                value={formData.sliper_phone}
                onChange={handleMobileNumber}
              />
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="sliper_amount" className={styles.InputLabel}>Amount:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Donor Amount"
                name="sliper_amount"
                value={formData.sliper_amount}
                onChange={handleAmountNumber}
                required
              />
            </div>



            <div className={styles.DevInputField}>
              <label htmlFor="amount_purpose" className={styles.InputLabel}>Amount Purpose:</label>
              <select
                className={styles.InputField}
                name="amount_purpose"
                value={formData.amount_purpose}
                onChange={handleChange}
                required
              >
                <option value="" disabled>Select</option>
                {AmountPurposeArray[slip_picture].map((term) => (
                  <option key={term.value} value={term.value}>
                    {term.label}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.DevInputField}>
              <div style={{ display: 'flex' }}>

                <div style={{
                  marginRight:'5px',
                  borderRadius: '5px',
                }} >
                  <input
                    type="checkbox"
                    id="show_term"
                    checked={isTermVisible}  // Use the state variable for checkbox
                    onChange={handleCheckboxChange}  // Handle checkbox change separately
                  />
                </div>
                <label htmlFor="amount_term" className={styles.InputLabel}>Payment Term:</label>
              </div>
              <select
                className={styles.InputField}
                name="amount_term"
                value={formData.amount_term}
                onChange={handleChange}
                required
                disabled={payTermArray[slip_picture].length === 1}
              >
                <option value="" disabled>Select</option>
                {payTermArray[slip_picture].map((term) => (
                  <option key={term.value} value={term.value}>
                    {term.label}
                  </option>
                ))}
              </select>

              {/* "Show Term" Checkbox */}

            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="transac_method" className={styles.InputLabel}>Payment Method:</label>
              <select
                className={styles.InputField}
                name="transac_method"
                value={formData.transac_method}
                onChange={handleChange}
                required
              >
                <option value="" disabled>Select</option>
                <option value="FK Faysal Account (1482)">Faysal Account (1482)</option>
                <option value="Meezan Account (4157)">Meezan Account (4157)</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
              </select>
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="signature" className={styles.InputLabel}>Signature:</label>
              <select
                className={styles.InputField}
                name="signature"
                value={formData.signature}
                onChange={handleChange}
                required
              >
                <option value="" disabled>Select</option>
                <option value="Aqeel Ahmed">Aqeel Ahmed</option>
                <option value="Manzoor Ahmed">Manzoor Ahmed</option>
                <option value="Imran Ahmed">Imran Ahmed</option>

                {/* <option value="Ubaid Ur Rehman">Ubaid Ur Rehman</option> */}
              </select>
            </div>

            <div className={styles.DevInputField}>
              <label htmlFor="Feedback" className={styles.InputLabel}>Feedback:</label>
              <select
                className={styles.InputField}
                name="Feedback"
                value={formData.Feedback}
                onChange={handleChange}
                required={formData.Pay_Mode == 'IN'}
              >
                <option value="" disabled>Select</option>
                <option style={{ ...CommanTextHeadingUrdu }} value="اللہ تبارک تعالیٰ قبول فرمائیں">اللہ تبارک تعالیٰ قبول فرمائیں</option>
                <option style={{ ...CommanTextHeadingUrdu }} value="جزاکم اللہ خیرا">جزاکم اللہ خیرا</option>
                <option style={{ ...CommanTextHeadingUrdu }} value="دین دنیا کی ترقیاں عطا ہوں">دین دنیا کی ترقیاں عطا ہوں</option>
                <option style={{ ...CommanTextHeadingUrdu }} value="اولاد میں رزق میں برکتیں عطا ہوں">اولاد میں رزق میں برکتیں عطا ہوں</option>
                <option style={{ ...CommanTextHeadingUrdu }} value="آخرت میں نجات کا ذریعہ بنائیں">آخرت میں نجات کا ذریعہ بنائیں</option>
                <option style={{ ...CommanTextHeadingUrdu }} value="عطیات آخرت میں نجات کا ذریعہ بنیں">عطیات آخرت میں نجات کا ذریعہ بنیں</option>
                <option style={{ ...CommanTextHeadingUrdu }} value="آپکا / آپکے اپنوں کے حق میں صدقہ جاریہ قبول ہو">آپکا / آپکے اپنوں کے حق میں صدقہ جاریہ قبول ہو</option>
                <option value="JAZAKALLAH">JAZAKALLAH</option>
                <option value="SHUKRIA">SHUKRIA</option>
                <option value="THANK YOU">THANK YOU</option>
              </select>
            </div>

          </div>

          <div className={styles.formFooter}>
            <button
              type="button"
              className={styles.viewButton}
              onClick={viewslipfunction}
            >
              {showReceipt ? 'Hide Slip' : 'Preview Receipt'}
            </button>

            <button
              type="submit"
              className={styles.submitButton}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating...' : 'Create Slip'}
            </button>
          </div>


        </form>

        {/* Display the receipt data after the form is submitted */}
        {showReceipt && (
          // {showReceipt && (
          <section className={styles.previewSection}>
            <div className={styles.sectionHeader}>
              <div>
                <p className={styles.sectionKicker}>Receipt Preview</p>
                <h2>Official Receipt</h2>
              </div>
              <span className={styles.previewBadge}>{formData.slip_method}</span>
            </div>
            <div className={styles.previewScroller}>
          <div id="receiptSheet" style={{
            ...containerStyle,
            backgroundImage: `url(/portal/${slip_picture}.jpg)`,
            backgroundRepeat: 'no-repeat',
            backgroundSize: '100%',
            padding: '13% 3% 1% 3%',

          }}>

            <div style={{
              width: formData.slip_method == 'Complex Jamia Ali' ? '80%' : '100%'
            }}>

              <div>

                <div style={{ display: 'flex', justifyContent: 'space-around' }}>

                  <div style={{ display: 'flex', alignItems: 'center', width: '30%' }}>
                    <p style={{ ...CommanTextHeading }}>Receipt No.</p>
                    <p style={{ ...CommanTextHeading, borderBottom: '2px solid black', width: '60%', textAlign: 'center' }}>
                      {formData.receipt_no ? formData.receipt_no : '─'}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', width: '35%' }}>
                    <p style={{ ...CommanTextHeading }}>Book No.</p>
                    <p style={{ ...CommanTextHeading, borderBottom: '2px solid black', width: '60%', textAlign: 'center' }}>
                      {formData.book_no ? formData.book_no : '─'}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', width: '35%' }}>
                    <p style={{ ...CommanTextHeading }}>Date:</p>
                    <p style={{ ...CommanTextHeading, borderBottom: '2px solid black', width: '80%', textAlign: 'center' }}>
                      {formData.slip_date ? new Date(formData.slip_date).toLocaleDateString('en-GB') : '─'}
                    </p>
                    <p style={{ ...CommanTextHeadingUrdu }}>{':' + 'تاریخ'}</p>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4mm', }}>

                  <div style={{ display: 'flex', alignItems: 'center', width: '50%', }}>
                    <p style={{ ...CommanTextHeading }}>Name:</p>
                    <p style={{ ...CommanTextHeading, borderBottom: '2px solid black', width: '90%', textAlign: 'center' }}>
                      {formData.sliper_name ? formData.Person_gender + ' ' + formData.sliper_name : '─'}
                      {/* {formData.sliper_name} */}
                    </p>
                    <p style={{ ...CommanTextHeadingUrdu }} >{':' + 'نام'}</p>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-end', width: '45%', }}>

                    <p style={{ ...CommanTextHeading }}>Ph:</p>
                    <p style={{ ...CommanTextHeading, borderBottom: '2px solid black', width: '75%', textAlign: 'center' }}>
                      {formData.sliper_phone ? formData.sliper_phone : '─'}
                    </p>
                    <p style={{ ...CommanTextHeadingUrdu }}>{':' + 'فون نمبر'}</p>
                  </div>

                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4mm', }}>
                  <div style={{ display: 'flex', alignItems: 'center', width: '40%' }}>
                    <p style={{ ...CommanTextHeading }}>Amount:</p>
                    <p style={{ ...CommanTextHeading, borderBottom: '2px solid black', width: '60%', textAlign: 'center' }}>
                      {'Rs.' + formData.sliper_amount + '/-'}
                    </p>
                    <p style={{ ...CommanTextHeadingUrdu }}>{':' + 'رقم'} </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', width: '60%', justifyContent: 'flex-end', }}>
                    <p style={{ ...CommanTextHeading }}>Purpose:</p>
                    <p style={{ ...CommanTextHeading, borderBottom: '2px solid black', width: '90%', textAlign: 'center' }}>
                      {formData.amount_purpose ? formData.amount_purpose : '─'}
                    </p>
                    <p style={{ ...CommanTextHeadingUrdu }}>{':' + 'مقصد'}</p>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4mm' }}>
                  <div style={{ display: isTermVisible ? 'flex' : 'none', alignItems: 'center', width: '50%', }}>
                    <p style={{ ...CommanTextHeading }}>Term: </p>
                    <p style={{ ...CommanText, borderBottom: '2px solid black', width: '60%', textAlign: 'center' }}>
                      {formData.amount_term ? formData.amount_term : '─'}
                    </p>
                    <p style={{ ...CommanTextHeadingUrdu }}>{':' + 'مد'}</p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', width: isTermVisible ? '60%' : '100%', }}>
                    <p style={{ ...CommanTextHeading }}>Payment Mode:</p>
                    <p style={{ ...CommanText, borderBottom: '2px solid black', width: isTermVisible ? '45%': formData.slip_method == 'Complex Jamia Ali' ?  '73%':'79%', textAlign: 'center' }}>
                      {formData.transac_method ? formData.transac_method : '─'}
                    </p>
                    <p style={{ ...CommanTextHeadingUrdu }}> {':' + 'ادائیگی کا طریقہ'}</p>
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
                    <p style={{ ...CommanTextHeadingUrdu, width: '100%', textAlign: 'center' }}> {formData.Feedback} </p>

                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', width: '40%' }}>
                    <p style={{ ...CommanTextHeading }}>Executor:</p>
                    <p style={{ ...CommanText, borderBottom: '2px solid black', width: '45%', textAlign: 'center' }}>
                      {formData.signature ? formData.signature : "─"}
                    </p>
                    <p style={{ ...CommanTextHeadingUrdu, }}> {':' + 'اجراء کنندہ'}</p>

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
          </div>
          </section>
        )}

        {showReceipt && (
          <div className={styles.exportActions}>
            <button className={styles.pdfButton} onClick={handleSavePDF}>Save as PDF</button>
            <button className={styles.jpgButton} onClick={handleSaveJPG}>Save as JPG</button>
            <button className={styles.printButton} onClick={() => window.print()}>Print</button>
          </div>
        )

        }
        </main>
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
  fontFamily: 'lora',
};
const CommanTextHeadingUrdu = {
  fontSize: '20px',
  fontFamily: 'Jameel Noori Nastaleeq Kasheeda',
};
const CommanText = {
  fontSize: '16px',
  fontWeight: 'bold'
};
