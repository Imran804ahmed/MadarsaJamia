'use client';
import { useParams } from 'next/navigation';
import styles from './EditSlip.module.css';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import SessionGuard from '../../components/SessionGuard';
import { ShowFinPageTo } from '../../utils/constants';
import { getAuthHeaders } from '../../utils/getAuthHeaders.js';
// import { decryptValue } from '../../../../encryption';
// decryptValue is server-only (lib/encryption.js) and must not be imported into a client page.
import { superHeadOf, subHeadsOf, topLevelOptions } from '../../../../lib/finance/heads.mjs';

// Fixed width/viewport used only while capturing the receipt/voucher for PDF/JPG
// export, so downloaded files stay full quality regardless of the actual
// (possibly narrow, responsive) screen the export was triggered from.
const RECEIPT_CAPTURE_WIDTH = 1300;

// Each fund's own letterhead/branding color, reused to accent the receipt's
// underlines and amount so the overlaid text feels designed for that specific
// background image rather than one generic black-on-white overlay.
const fundAccentColors = {
  complex_jamia_ali: '#9f1239',
  madarsa_jamia_ali: '#15803d',
  fikreakhirat_welfare: '#a3195b',
};

// html2canvas can hang silently (e.g. a background-tab render, or a stuck
// image load) instead of throwing — race it against a timeout so the user
// always sees a clear failure instead of nothing happening.
function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`${label} timed out after ${ms / 1000}s`)), ms)),
  ]);
}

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
  const [student, setStudent] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const searchParams = useSearchParams();
  const std_Id = searchParams.get('id');

  const [popupVisible, setPopupVisible] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const [popupType, setPopupType] = useState('success'); // 'success' | 'error'
  const [isTermVisible, setIsTermVisible] = useState(true);

  const handleCheckboxChange = (e) => {
    setIsTermVisible(e.target.checked); // Update checkbox visibility state

  };

  const [formData, setFormData] = useState({
    id: std_Id,
    slip_method: "Complex Jamia Ali",
    Pay_mode: "IN",
    receipt_no: "",
    book_no: "",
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

  // Currency shown alongside the amount and stored with the slip (older slips have none and show Rs.).
  const [currency, setCurrency] = useState('Rs.');

  const [showReceipt, setShowReceipt] = useState(false); // New state to control when to display the receipt

  useEffect(() => {
    // Signature is always the name of whoever is currently logged in —
    // not the slip's original creator — so pull it from the session set at login.
    try {
      const { user_name } = JSON.parse(localStorage.getItem('userDetails') || '{}');
      if (user_name) {
        setFormData((prev) => ({
          ...prev,
          signature: user_name,
        }));
      }
    } catch {
      // ignore malformed/missing userDetails
    }
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await fetch('/api/finance/slips', { headers: getAuthHeaders() });
        const response = await data.json();
        console.log('------>', response.data);

        const foundStudent = response.data.find(s => String(s.id) === String(std_Id));
        console.log('foundStudent------>', foundStudent);
        // setStudent(foundStudent);
        if (foundStudent) {
          if (foundStudent.currency) setCurrency(foundStudent.currency === 'PKR' ? 'Rs.' : `${foundStudent.currency}.`);
          setFormData((prevFormData) => ({
            ...prevFormData,
            slip_method: foundStudent?.slip_method || "Complex Jamia Ali",
            Pay_mode: foundStudent?.Pay_mode || "IN",
            receipt_no: foundStudent?.receipt_no || "",
            book_no: foundStudent?.book_no || "",
            slip_date: foundStudent?.slip_date ? new Date(new Date(foundStudent?.slip_date).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().split('T')[0] : "",
            Person_gender: foundStudent?.Person_gender || "",
            sliper_name: foundStudent?.sliper_name || "",
            sliper_phone: foundStudent?.sliper_phone || "",
            sliper_amount: foundStudent?.sliper_amount || "",
            // sliper_phone: decryptValue(foundStudent?.sliper_phone) || "",
            // sliper_amount: decryptValue(foundStudent?.sliper_amount) || "",
            amount_purpose: foundStudent?.amount_purpose || "",
            sub_head: foundStudent?.sub_head || "", // slip-only sub head of an IN slip
            amount_term: foundStudent?.amount_term || "",
            transac_method: foundStudent?.transac_method || "",
            // signature intentionally not loaded from the saved slip — it always reflects
            // whoever is currently logged in editing it, set by the effect above.
            Feedback: foundStudent?.Feedback || "",
          }));
        }
      } catch (error) {
        console.log(error);
      }
    };

    fetchData();
  }, [std_Id]);


  const handleSavePDF = async () => {
    if (typeof window === 'undefined') return;

    const element = document.getElementById('receiptSheet');
    if (!element) {
      console.error('Save as PDF: #receiptSheet not found — is the receipt preview open?');
      setPopupMessage('Save as PDF failed: receipt preview is not open.');
      setPopupType('error');
      setPopupVisible(true);
      setTimeout(() => setPopupVisible(false), 6000);
      return;
    }

    const html2canvas = (await import('html2canvas')).default;
    const jsPDF = (await import('jspdf')).jsPDF;

    // Force a fixed desktop-size width during capture so the export stays full
    // quality/consistent even when generated from a narrow phone screen (the
    // on-screen preview is fluid/responsive, the exported file always isn't).
    const prevWidth = element.style.width;
    try {
      element.style.width = `${RECEIPT_CAPTURE_WIDTH}px`;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

      const canvas = await withTimeout(html2canvas(element, {
        scale: 2,
        useCORS: true,
      }), 20000, 'Save as PDF');

      const imgData = canvas.toDataURL('image/jpeg');

      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: [210, 90] // Custom size in mm (width x height for landscape A5)
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const imgHeight = (canvas.height * pageWidth) / canvas.width;

      pdf.addImage(imgData, 'JPEG', 0, 0, pageWidth, imgHeight);
      pdf.save(`${formData.sliper_name}-${String(formData.receipt_no).replace(/[\\/]/g, '-')}.pdf`);
    } catch (error) {
      console.error('Save as PDF failed:', error);
      setPopupMessage(`Save as PDF failed: ${error?.message || error}`);
      setPopupType('error');
      setPopupVisible(true);
      setTimeout(() => setPopupVisible(false), 6000);
    } finally {
      element.style.width = prevWidth;
    }
  };

  const handleSaveJPG = async () => {
    if (typeof window === 'undefined') return;

    const element = document.getElementById('receiptSheet');
    if (!element) {
      console.error('Save as JPG: #receiptSheet not found — is the receipt preview open?');
      setPopupMessage('Save as JPG failed: receipt preview is not open.');
      setPopupType('error');
      setPopupVisible(true);
      setTimeout(() => setPopupVisible(false), 6000);
      return;
    }

    const html2canvas = (await import('html2canvas')).default;

    const prevWidth = element.style.width;
    try {
      element.style.width = `${RECEIPT_CAPTURE_WIDTH}px`;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

      // Ensure the full height is captured
      const canvas = await withTimeout(html2canvas(element, {
        scale: 2,
        useCORS: true,
      }), 20000, 'Save as JPG');

      // Convert canvas to image and create a download link
      const imgData = canvas.toDataURL('image/jpeg');

      // Create an anchor tag to trigger download
      const a = document.createElement('a');
      a.href = imgData;
      a.download = `${formData.sliper_name}-${String(formData.receipt_no).replace(/[\\/]/g, '-')}.jpg`;
      a.click(); // Trigger the download
    } catch (error) {
      console.error('Save as JPG failed:', error);
      setPopupMessage(`Save as JPG failed: ${error?.message || error}`);
      setPopupType('error');
      setPopupVisible(true);
      setTimeout(() => setPopupVisible(false), 6000);
    } finally {
      element.style.width = prevWidth;
    }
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

  // Super head / sub head: amount_purpose stores the sub head when one is chosen, else the head itself.
  // Transfer legs (book TRF) move money between super heads, so they get no sub head.
  const purposeHead = superHeadOf(formData.slip_method, formData.amount_purpose);
  // OUT must name a sub head; IN goes to the super head only (an old IN slip that still has a
  // sub head shows it, so it can be cleared).
  const isOutSlip = formData.Pay_mode === 'OUT';
  const purposeIsSub = formData.amount_purpose !== purposeHead;
  const purposeSubHeads = String(formData.book_no || '').trim() === 'TRF' || (!isOutSlip && !purposeIsSub)
    ? [] : subHeadsOf(formData.slip_method, purposeHead);
  const handleHeadChange = (e) => setFormData((f) => ({ ...f, amount_purpose: e.target.value }));
  const handleSubHeadChange = (e) => setFormData((f) => ({ ...f, amount_purpose: e.target.value || purposeHead }));

  const handleSubmit = async (e) => {
    e.preventDefault();

    const form = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      if (value !== null && value !== undefined) {
        form.append(key, String(value));
      }
    });

    try {
      const response = await fetch("/api/finance/slips", {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ ...formData, currency }),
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

      setPopupMessage("Slip Updated successfully!");
      setPopupType("success");
      setPopupVisible(true);

      // The receipt preview may have been toggled hidden — #receiptSheet must
      // be mounted before we can capture it, otherwise the download silently fails.
      setShowReceipt(false);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await handleSaveJPG();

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
      { value: "Hifz Student Fund / حفظ طلبہ فنڈ", label: "Hifz Student Fund / حفظ طلبہ فنڈ" },
      { value: "Fitrah/Fidyah - فطرہ/فدیہ", label: "Fitrah/Fidyah - فطرہ/فدیہ" },
      { value: "Jamia Ali / مدرسہ اخراجات", label: "Jamia Ali / مدرسہ اخراجات" },
      { value: "Salaries / تنخواہیں", label: "Salaries / تنخواہیں" },
      { value: "Sadqa Bakra /بکرا صدقہ", label: "Sadqa Bakra /بکرا صدقہ" },
      { value: "Jamia Branch (Al Ghaffar) / الغفار", label: "Jamia Branch (Al Ghaffar) / الغفار" },
      { value: "Qurbani khalin / قربانی کی کھالیں", label: "Qurbani khalin / قربانی کی کھالیں" },
      { value: "Muhazarat / محاضرات", label: "Muhazarat / محاضرات" },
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
  const slip_picture = selectedSlip ? selectedSlip.slipPicture : 'madarsa_jamia_ali'; // Default value if no match
  const slip_Receipt = selectedSlip ? selectedSlip.slipReceipt : '2072'; // Default value if no match
  const slip_Book = selectedSlip ? selectedSlip.slipBook : '23'; // Default value if no match

  // Underline/highlight color on the receipt matches each fund's own branding color
  const accentColor = fundAccentColors[slip_picture] || '#0f172a';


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

        <main className={styles.pageShell}>
          <header className={styles.pageHeader}>
            <div>
              <p className={styles.breadcrumb}>Finance Dashboard / Edit Receipt</p>
              <h1 className={styles.heading}>Update Receipt</h1>
              <p className={styles.subtitle}>Review and update receipt details while keeping the official slip preview ready for export</p>
            </div>
            <button type="button" className={styles.backButton} onClick={() => router.push('/Finances')}>
              Back to Finance
            </button>
          </header>

          <form className={styles.container} onSubmit={handleSubmit}>
            <div className={styles.sectionHeader}>
              <div>
                <p className={styles.sectionKicker}>Receipt Form</p>
                <h2>Editable Receipt Information</h2>
              </div>
              <span className={styles.formStatus}>{formData.slip_method}</span>
            </div>

            <div className={styles.formGrid}>

              <div className={styles.DevInputField}>
                <label htmlFor="slip_method" className={styles.InputLabel}>
                  Select Slip:
                </label>
                <select
                  className={styles.InputField}
                  name="slip_method"
                  value={formData.slip_method}
                  onChange={handleChange}
                  disabled
                >
                  {slips.map((slip) => (
                    <option key={slip.value} value={slip.value}>
                      {slip.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.DevInputField}>
                <label htmlFor="receipt_no" className={styles.InputLabel}>Receipt Number:</label>
                <input
                  type="text"
                  className={styles.InputField}
                  placeholder="Receipt Number"
                  name="receipt_no"
                  value={formData.receipt_no}
                  onChange={handleChange}
                  required
                  disabled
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
                  disabled
                />
              </div>

              <div className={styles.DevInputField}>
                <label htmlFor="slip_date" className={styles.InputLabel}>Current Date:</label>
                <input
                  type="date"
                  className={styles.InputField}
                  name="slip_date"
                  value={formData.slip_date}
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
                  <option value="">Select</option>
                  <option value="Mr.">Mr</option>
                  <option value="Mrs.">Mrs</option>
                  <option value="Miss.">Miss</option>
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
                <label htmlFor="currency" className={styles.InputLabel}>Currency:</label>
                <select
                  className={styles.InputField}
                  name="currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  <option value="Rs.">Rs.</option>
                  <option value="USD">USD</option>
                  <option value="AED">AED</option>
                  <option value="SAR">SAR</option>
                  <option value="GBP">GBP</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>

              {/* <div className={styles.DevInputField}>
              <label htmlFor="amount_purpose" className={styles.InputLabel}>Amount Purpose:</label>
              <input
                type="text"
                className={styles.InputField}
                placeholder="Amount Purpose"
                name="amount_purpose"
                value={formData.amount_purpose}
                onChange={handleChange}
              />
            </div> */}

              <div className={styles.DevInputField}>
                <label htmlFor="amount_purpose" className={styles.InputLabel}>Amount Purpose:</label>
                <select
                  className={styles.InputField}
                  name="amount_purpose"
                  value={purposeHead}
                  onChange={handleHeadChange}
                  required
                >
                  <option value="" disabled>Select</option>
                  {topLevelOptions(formData.slip_method, AmountPurposeArray[slip_picture]).map((term) => (
                    <option key={term.value} value={term.value}>
                      {term.label}{subHeadsOf(formData.slip_method, term.value).length ? ' (Super Head)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {purposeSubHeads.length > 0 && (
                <div className={styles.DevInputField}>
                  <label htmlFor="sub_head" className={styles.InputLabel}>{isOutSlip ? 'Sub Head:' : 'Sub Head (old slip):'}</label>
                  <select className={styles.InputField} name="purpose_sub_head" required={isOutSlip}
                    value={purposeIsSub ? formData.amount_purpose : ''}
                    onChange={handleSubHeadChange}>
                    {isOutSlip
                      ? <option value="" disabled>Select Sub Head</option>
                      : <option value="">None – {purposeHead} only</option>}
                    {purposeSubHeads.map((sub) => <option key={sub} value={sub}>{sub}</option>)}
                  </select>
                </div>
              )}

              {/* IN: optional sub head printed on the receipt only; the money stays on the super head. */}
              {formData.Pay_mode === 'IN' && String(formData.book_no || '').trim() !== 'TRF' && subHeadsOf(formData.slip_method, purposeHead).length > 0 && (
                <div className={styles.DevInputField}>
                  <label htmlFor="sub_head" className={styles.InputLabel}>Sub Head (slip only):</label>
                  <select className={styles.InputField} name="sub_head" value={formData.sub_head || ''} onChange={handleChange}>
                    <option value="">None</option>
                    {subHeadsOf(formData.slip_method, purposeHead).map((sub) => <option key={sub} value={sub}>{sub}</option>)}
                  </select>
                </div>
              )}

              <div className={styles.DevInputField}>
                <div style={{ display: 'flex' }}>

                  <div style={{
                    marginRight: '5px',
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
                  disabled={payTermArray[slip_picture].length == 1}
                >
                  <option value="" disabled>Select</option>
                  {payTermArray[slip_picture].map((term) => (
                    <option key={term.value} value={term.value}>
                      {term.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* <div className={styles.DevInputField}>
              <label htmlFor="amount_term" className={styles.InputLabel}>Payment Term:</label>
              <select
                className={styles.InputField}
                name="amount_term"
                value={formData.amount_term}
                onChange={handleChange}
              >
                <option value=" ">Select</option>
                {payTermArray[slip_picture].map((term) => (
                  <option key={term.value} value={term.value}>
                    {term.label}
                  </option>
                ))}
              </select>
            </div> */}


              <div className={styles.DevInputField}>
                <label htmlFor="transac_method" className={styles.InputLabel}>Payment Method:</label>
                <select
                  className={styles.InputField}
                  name="transac_method"
                  value={formData.transac_method}
                  onChange={handleChange}
                  required>
                  <option value="" disabled>Select</option>
                  <option value="FK Faysal Account (1482)">Faysal Account (1482)</option>
                  <option value="Meezan Account (4157)">Meezan Account (4157)</option>
                  <option value="Cash">Cash</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>

              <div className={styles.DevInputField}>
                <label htmlFor="signature" className={styles.InputLabel}>Signature:</label>
                <input
                  className={styles.InputField}
                  type="text"
                  name="signature"
                  value={formData.signature}
                  readOnly
                />
              </div>

              {/* <div className={styles.DevInputField}>
              <label htmlFor="Feedback" className={styles.InputLabel}>Feedback</label>
              <input
                style={{ textAlign: 'right' }}
                type="text"
                className={[styles.InputField]}
                placeholder="Feedback"
                name="Feedback"
                value={formData.Feedback}
                onChange={handleChange}
              />
            </div> */}

              {formData.Pay_mode !== 'OUT' && (
                <div className={styles.DevInputField}>
                  <label htmlFor="Feedback" className={styles.InputLabel}>Feedback:</label>
                  <select
                    className={styles.InputField}
                    name="Feedback"
                    value={formData.Feedback}
                    onChange={handleChange}
                    required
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
              )}
            </div>

            <div className={styles.formFooter}>
              <button
                type="button"
                className={styles.viewButton}
                onClick={viewslipfunction}
              >
                {showReceipt ? 'View Slip' : 'Hide Slip'}
              </button>

              <button
                type="submit"
                className={styles.submitButton}
              >
                Update Slip
              </button>
            </div>


          </form>

          {/* Display the receipt data after the form is submitted */}
          {!showReceipt && (
            // {showReceipt && (
            <section className={styles.previewSection}>
              <div className={styles.sectionHeader}>
                <div>
                  <p className={styles.sectionKicker}>{formData.Pay_mode === 'OUT' ? 'Voucher Preview' : 'Receipt Preview'}</p>
                  <h2>{formData.Pay_mode === 'OUT' ? 'Payment Voucher' : 'Official Receipt'}</h2>
                </div>
                <span className={styles.previewBadge}>{formData.receipt_no || 'Receipt'}</span>
              </div>
              <div className={styles.previewScroller}>
                {formData.Pay_mode === 'OUT' ? (
                  <div id="receiptSheet" style={voucherContainerStyle}>
                    <div style={voucherHeaderStyle}>
                      <div style={voucherHeaderTopRowStyle}>
                        <div>
                          <h2 style={voucherInstNameStyle}>Jamia Ali Madarsa</h2>
                          <p style={voucherInstSubStyle}>{formData.slip_method}</p>
                        </div>
                        <img src="/jamia_ali_white_logo.png" alt="Jamia Ali Logo" style={voucherLogoStyle} />
                      </div>
                      <div style={voucherTitleRowStyle}>
                        <h3 style={voucherTitleStyle}>PAYMENT VOUCHER</h3>
                      </div>
                    </div>

                    <div style={voucherBodyStyle}>
                      <div style={voucherRowStyle}>
                        <div style={voucherFieldStyle}><span style={voucherLabelStyle}>Voucher No.</span><span style={voucherValueStyle}>{formData.receipt_no || '─'}</span></div>
                        <div style={voucherFieldStyle}><span style={voucherLabelStyle}>Book No.</span><span style={voucherValueStyle}>{formData.book_no || '─'}</span></div>
                        <div style={voucherFieldStyle}><span style={voucherLabelStyle}>Date</span><span style={voucherValueStyle}>{formData.slip_date ? new Date(formData.slip_date).toLocaleDateString('en-GB') : '─'}</span></div>
                      </div>

                      <div style={voucherRowStyle}>
                        <div style={{ ...voucherFieldStyle, flex: 2 }}><span style={voucherLabelStyle}>Paid To</span><span style={voucherValueStyle}>{formData.sliper_name ? `${formData.Person_gender} ${formData.sliper_name}` : '─'}</span></div>
                        <div style={voucherFieldStyle}><span style={voucherLabelStyle}>Phone</span><span style={voucherValueStyle}>{formData.sliper_phone || '─'}</span></div>
                      </div>

                      <div style={voucherRowStyle}>
                        <div style={voucherFieldStyle}><span style={voucherLabelStyle}>Amount</span><span style={voucherAmountValueStyle}>{formData.sliper_amount ? `${currency} ${formData.sliper_amount}/-` : '─'}</span></div>
                        <div style={{ ...voucherFieldStyle, flex: 1.4 }}>
                          <span style={voucherLabelStyle}>Payment Method</span>
                          <span style={voucherBadgeStyle}>{formData.transac_method || '─'}</span>
                        </div>
                      </div>

                      <div style={voucherRowStyle}>
                        <div style={{ ...voucherFieldStyle, flex: 1 }}><span style={voucherLabelStyle}>Expense Head / Purpose</span><span style={voucherValueStyle}>{formData.amount_purpose || '─'}</span></div>
                      </div>

                      <div style={{ ...voucherRowStyle, marginTop: '10mm' }}>
                        <div style={voucherSignStyle}>
                          <span style={voucherValueStyle}>{formData.signature || '─'}</span>
                          <span style={voucherSignLabelStyle}>Authorized By</span>
                        </div>
                        <div style={voucherSignStyle}>
                          <span style={voucherValueStyle}>&nbsp;</span>
                          <span style={voucherSignLabelStyle}>Received By (Signature)</span>
                        </div>
                      </div>
                    </div>

                    <div style={voucherFooterStyle}>
                      This is a computer generated payment voucher.
                    </div>
                  </div>
                ) : (
                  <div id="receiptSheet" style={{
                    ...containerStyle,
                    backgroundImage: `url(/${slip_picture}.jpg)`,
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
                      width: formData.slip_method == 'Complex Jamia Ali' ? '80%' : '100%'
                      // backgroundPosition: 'center',
                      // border: borderColor,
                      // backgroundColor: 'red',
                      // width: '100%', // Set width explicitly
                    }}>

                      <div style={{
                        // backgroundColor: 'yellow',
                        // margin: '150px 10px 0px 10px',
                        // width: formData.slip_method == 'complex_jamia_ali' ? '80%' : '100%'

                      }}>

                        <div style={{ display: 'flex', justifyContent: 'space-around' }}>

                          <div style={{ display: 'flex', alignItems: 'center', width: '30%' }}>
                            <p style={{ ...CommanTextHeading }}>Receipt No.</p>
                            <p style={{ ...CommanTextHeading, borderBottom: `2px solid ${accentColor}`, width: '60%', textAlign: 'center' }}>
                              {formData.receipt_no ? formData.receipt_no : '─'}
                            </p>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', width: '35%' }}>
                            <p style={{ ...CommanTextHeading }}>Book No.</p>
                            <p style={{ ...CommanTextHeading, borderBottom: `2px solid ${accentColor}`, width: '60%', textAlign: 'center' }}>
                              {formData.book_no ? formData.book_no : '─'}
                            </p>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', width: '35%' }}>
                            <p style={{ ...CommanTextHeading }}>Date:</p>
                            <p style={{ ...CommanTextHeading, borderBottom: `2px solid ${accentColor}`, width: '80%', textAlign: 'center' }}>
                              {formData.slip_date ? new Date(formData.slip_date).toLocaleDateString('en-GB') : '─'}
                            </p>
                            <p style={{ ...CommanTextHeadingUrdu }}>{':' + 'تاریخ'}</p>
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4mm', }}>

                          <div style={{ display: 'flex', alignItems: 'center', width: '50%', }}>
                            <p style={{ ...CommanTextHeading }}>Name:</p>
                            <p style={{ ...CommanTextHeading, borderBottom: `2px solid ${accentColor}`, width: '90%', textAlign: 'center' }}>
                              {formData.sliper_name ? formData.Person_gender + ' ' + formData.sliper_name : '─'}
                              {/* {formData.sliper_name} */}
                            </p>
                            <p style={{ ...CommanTextHeadingUrdu }} >{':' + 'نام'}</p>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'flex-end', width: '45%', }}>

                            <p style={{ ...CommanTextHeading }}>Ph:</p>
                            <p style={{ ...CommanTextHeading, borderBottom: `2px solid ${accentColor}`, width: '75%', textAlign: 'center' }}>
                              {formData.sliper_phone ? formData.sliper_phone : '─'}
                            </p>
                            <p style={{ ...CommanTextHeadingUrdu }}>{':' + 'فون نمبر'}</p>
                          </div>

                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4mm', }}>
                          <div style={{ display: 'flex', alignItems: 'center', width: '40%' }}>
                            <p style={{ ...CommanTextHeading }}>Amount:</p>
                            <p style={{ ...CommanTextHeading, borderBottom: `2px solid ${accentColor}`, width: '60%', textAlign: 'center', fontWeight: 800, color: '#000' }}>
                              {currency + ' ' + formData.sliper_amount + '/-'}
                            </p>
                            <p style={{ ...CommanTextHeadingUrdu }}>{':' + 'رقم'} </p>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', width: '60%', justifyContent: 'flex-end', }}>
                            <p style={{ ...CommanTextHeading }}>Purpose:</p>
                            <p style={{ ...CommanTextHeading, borderBottom: `2px solid ${accentColor}`, width: '90%', textAlign: 'center' }}>
                              {formData.amount_purpose ? formData.amount_purpose : '─'}
                              {formData.Pay_mode === 'IN' && formData.sub_head ? ` – ${formData.sub_head}` : ''}
                            </p>
                            <p style={{ ...CommanTextHeadingUrdu }}>{':' + 'مقصد'}</p>
                          </div>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4mm' }}>
                          <div style={{ display: isTermVisible ? 'flex' : 'none', alignItems: 'center', width: '50%', }}>
                            <p style={{ ...CommanTextHeading }}>Term: </p>
                            <p style={{ ...CommanText, borderBottom: `2px solid ${accentColor}`, width: '60%', textAlign: 'center' }}>
                              {formData.amount_term ? formData.amount_term : '─'}
                            </p>
                            <p style={{ ...CommanTextHeadingUrdu }}>{':' + 'مد'}</p>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', width: isTermVisible ? '60%' : '100%', }}>
                            <p style={{ ...CommanTextHeading }}>Payment Mode:</p>
                            <p style={{ ...CommanText, borderBottom: `2px solid ${accentColor}`, width: isTermVisible ? '45%' : formData.slip_method == 'Complex Jamia Ali' ? '73%' : '79%', textAlign: 'center' }}>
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
                              borderBottom: formData.Feedback ? `2px solid ${accentColor}` : 'none'
                            }}
                          >
                            <p style={{ ...CommanTextHeadingUrdu, width: '100%', textAlign: 'center' }}> {formData.Feedback} </p>

                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', width: '40%' }}>
                            <p style={{ ...CommanTextHeading }}>Executor:</p>
                            <p style={{ ...CommanText, borderBottom: `2px solid ${accentColor}`, width: '45%', textAlign: 'center' }}>
                              {formData.signature ? formData.signature : "─"}
                            </p>
                            <p style={{ ...CommanTextHeadingUrdu }}> {':' + 'اجراء کنندہ'}</p>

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
              </div>
            </section>
          )}

          {!showReceipt && (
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
  borderRadius: '14px',
  boxShadow: '0 14px 34px rgba(15, 23, 42, 0.22)', // Deeper, softer shadow for a premium card feel
  fontFamily: 'Segoe UI, sans-serif',
  backgroundColor: 'white', // Clean background
  boxSizing: 'border-box', // Ensure padding doesn't overflow the container
  overflow: 'visible', // Let the previewScroller handle horizontal scroll instead of silently clipping text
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
  fontSize: 'clamp(11px, 4vw, 18px)',
  fontFamily: 'lora',
  // fontWeight: 'bold'
};
const CommanTextHeadingUrdu = {
  fontSize: 'clamp(12px, 4.4vw, 20px)',
  // fontFamily: 'Jameel',
  // fontFamily: 'Faiz',
  fontFamily: 'Jameel Noori Nastaleeq Kasheeda',
  // fontWeight: 'bold'
};
const CommanText = {
  fontSize: 'clamp(10px, 3.6vw, 16px)',
  fontWeight: 'bold'
};

const voucherContainerStyle = {
  width: '90vw',
  maxWidth: '350mm',
  height: 'auto',
  margin: '20px auto',
  borderRadius: '14px',
  overflow: 'hidden',
  boxShadow: '0 10px 30px rgba(15, 23, 42, 0.18)',
  fontFamily: 'Segoe UI, sans-serif',
  backgroundColor: 'white',
  boxSizing: 'border-box',
};

const voucherHeaderStyle = {
  background: 'linear-gradient(135deg, #1e3a5f 0%, #2d4e80 100%)',
  padding: '10mm 12mm 5mm',
};

const voucherHeaderTopRowStyle = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: '10mm',
};

const voucherInstNameStyle = {
  margin: 0,
  color: '#ffffff',
  fontSize: '22px',
  fontWeight: 700,
  letterSpacing: '0.02em',
};

const voucherInstSubStyle = {
  margin: '2px 0 0',
  color: '#93c5fd',
  fontSize: '13px',
  fontWeight: 600,
};

const voucherLogoStyle = {
  height: '54px',
  width: 'auto',
  objectFit: 'contain',
};

const voucherTitleRowStyle = {
  borderTop: '1px solid rgba(255,255,255,0.25)',
  marginTop: '4mm',
  paddingTop: '3mm',
  textAlign: 'center',
};

const voucherTitleStyle = {
  margin: 0,
  color: '#fbbf24',
  letterSpacing: '3px',
  fontSize: '17px',
  fontWeight: 800,
};

const voucherBodyStyle = {
  padding: '8mm 12mm 4mm',
};

const voucherRowStyle = {
  display: 'flex',
  gap: '10mm',
  marginBottom: '5mm',
};

const voucherFieldStyle = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column',
  borderBottom: '1px solid #cbd5e1',
  paddingBottom: '2mm',
};

const voucherLabelStyle = {
  fontSize: '11px',
  fontWeight: 700,
  letterSpacing: '0.5px',
  color: '#64748b',
  textTransform: 'uppercase',
};

const voucherValueStyle = {
  fontSize: '15px',
  color: '#0f172a',
};

const voucherAmountValueStyle = {
  fontSize: '18px',
  fontWeight: 800,
  color: '#1e3a5f',
};

const voucherBadgeStyle = {
  display: 'inline-flex',
  marginTop: '2px',
  padding: '2px 10px',
  borderRadius: '999px',
  background: '#eff6ff',
  color: '#1d4ed8',
  fontSize: '13px',
  fontWeight: 700,
  width: 'fit-content',
};

const voucherSignStyle = {
  flex: 1,
  display: 'flex',
  flexDirection: 'column-reverse',
  alignItems: 'center',
  gap: '2mm',
  borderTop: '1px solid #0f172a',
  paddingTop: '2mm',
  textAlign: 'center',
};

const voucherSignLabelStyle = {
  fontSize: '11px',
  fontWeight: 700,
  color: '#475569',
};

const voucherFooterStyle = {
  background: 'linear-gradient(135deg, #1e3a5f 0%, #2d4e80 100%)',
  borderTop: '3px solid #fbbf24',
  textAlign: 'center',
  padding: '3mm 12mm',
  color: '#bfdbfe',
  fontSize: '12px',
  fontWeight: 600,
};
