'use client';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';


export default function ViewProfileLayout() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ViewProfile />
    </Suspense>
  );
}

function ViewProfile() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  console.log("id---->", id);
  const [student, setStudent] = useState(null);
  const [studentMarks, setStudentMarks] = useState({});

  const classSubjects = {
    Oula: [
      { name: "subj1", subName: "Arabic Grammar (Sarf and Nahv)" },
      { name: "subj2", subName: "Arabic Rhetoric (Bayan, Ma'ani, and Badī')" },
      { name: "subj3", subName: "Logic (Mantiq)" },
      { name: "subj4", subName: "Islamic Studies (Aqa'id and Fiqh)" },
      { name: "subj5", subName: "History (Tarikh)" },
      { name: "subj6", subName: "Quranic Exegesis (Tafsir)" },
      { name: "subj7", subName: "Principles of Jurisprudence (Usul al-Fiqh)" },
      { name: "subj8", subName: "Theology (Ilm al-Kalam)" }
    ],
    Sania: [
      { name: "subj1", subName: "Tafsir" },
      { name: "subj2", subName: "Hadith" },
      { name: "subj3", subName: "Fiqh" },
      { name: "subj4", subName: "Aqa'id" },
      { name: "subj5", subName: "Arabic Grammar" }
    ],
    Salisa: [
      { name: "subj1", subName: "Tafsir" },
      { name: "subj2", subName: "Hadith" },
      { name: "subj3", subName: "Fiqh" },
      { name: "subj4", subName: "Aqa'id" },
      { name: "subj5", subName: "Arabic Grammar" }
    ],
    Rabia: [
      { name: "subj1", subName: "Tafsir" },
      { name: "subj2", subName: "Hadith" },
      { name: "subj3", subName: "Fiqh" },
      { name: "subj4", subName: "Aqa'id" },
      { name: "subj5", subName: "Arabic Grammar" }
    ],
    Khamisa: [
      { name: "subj1", subName: "Tafsir" },
      { name: "subj2", subName: "Hadith" },
      { name: "subj3", subName: "Fiqh" },
      { name: "subj4", subName: "Aqa'id" },
      { name: "subj5", subName: "Arabic Grammar" }
    ],
    Sadisa: [
      { name: "subj1", subName: "Tafsir" },
      { name: "subj2", subName: "Hadith" },
      { name: "subj3", subName: "Fiqh" },
      { name: "subj4", subName: "Aqa'id" },
      { name: "subj5", subName: "Arabic Grammar" }
    ],
    Sabia: [
      { name: "subj1", subName: "Tafsir" },
      { name: "subj2", subName: "Hadith" },
      { name: "subj3", subName: "Fiqh" },
      { name: "subj4", subName: "Aqa'id" },
      { name: "subj5", subName: "Arabic Grammar" }
    ],
    Dorah: [
      { name: "subj1", subName: "Sahih-al-Bukhari" },
      { name: "subj2", subName: "Sahih Muslim" },
      { name: "subj3", subName: "Sunan Abu Dawood" },
      { name: "subj4", subName: "Tirmidhi" },
      { name: "subj5", subName: "Nasai" }
    ]
  };

  useEffect(() => {
    const stored = sessionStorage.getItem('viewStudent');

    if (!stored) return;

    const parsed = JSON.parse(stored);
    if (parsed.id != id) return;

    setStudent(parsed);
    console.log("parsed --->", parsed);
    console.log("parsed.std_class --->", parsed.std_class);

    const fetchMarks = async () => {
      try {
        const data = await fetch(`/portal/api/morn_stds_table?std_class=${parsed.std_class}&roll_number=${parsed.roll_number}`);

        const response = await data.json();
        console.log("response.data-4545---->", response.data);
        setStudentMarks(response?.data)
        const foundStudentmarks = response.data;
        console.log("foundStudentmarks----->", foundStudentmarks);
        // setStudentMarks(foundStudentmarks);
      } catch (error) {
        console.log("error----->", error);
        // setError('Failed to load student data');
      }
    };

    fetchMarks();

  }, [id]);


  const handleSavePDF = async () => {
    if (typeof window === 'undefined') return;

    const html2canvas = (await import('html2canvas')).default;
    const jsPDF = (await import('jspdf')).jsPDF;

    const element = document.getElementById('marksheet');

    // Capture the element to canvas
    const canvas = await html2canvas(element, {
      scale: 2, // Adjust scale if necessary
      useCORS: true, // Ensure CORS is handled correctly
    });

    // Convert canvas to base64 image (JPEG format to avoid PNG issues)
    const imgData = canvas.toDataURL('image/jpeg');  // Change PNG to JPEG

    // Log image data to ensure it's valid
    console.log(imgData); // Check if the image data is correct

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();  // 210mm for A4
    const pageHeight = pdf.internal.pageSize.getHeight(); // 297mm for A4

    // Calculate image height while maintaining aspect ratio
    const imgHeight = (canvas.height * pageWidth) / canvas.width;

    // Add image to the PDF
    pdf.addImage(imgData, 'JPEG', 0, 0, pageWidth, imgHeight); // Use JPEG format here

    // Save the PDF
    pdf.save(`monthly_report_${student.name}.pdf`);
  };


  const getRowStyle = (index) => ({
    backgroundColor: index % 2 === 0 ? '#f9f9f9' : '#ffffff',
  });

  if (!student) return <p>Loading...</p>;

  const date = new Date();
  const options = { year: 'numeric', month: 'short' };
  const currentMonthYear = date.toLocaleDateString('en-US', options).toUpperCase();

  return (
    <Suspense>
      <div id="marksheet" style={containerStyle}>
        <img
          src="/portal/FormTopImg-01.jpg"
          alt="Form Top"
          style={{ width: '100%', height: 'auto' }}
        />

        <div style={{ borderTop: "5px solid #2980b9", marginBottom: 2 }}></div>

        <div style={{ display: 'flex' }}>
          <div style={{ textAlign: 'center', width: '80%', paddingRight: 1, borderRight: 1, borderColor: 'white' }}>
            <h2 style={{ backgroundColor: '#2980b9', color: 'white', padding: '5px 0' }}>Monthly Report of Students </h2>
          </div>
          <div style={{ textAlign: 'center', width: '20%' }}>
            <h2 style={{ backgroundColor: '#2980b9', color: 'white', padding: '5px 0' }}>{currentMonthYear}</h2>
            {/* <h2 style={{ backgroundColor: '#2980b9', color: 'white', padding: '5px 0' }}>JUN 2025</h2> */}
          </div>
        </div>

        <div style={{ borderBottom: "5px solid #2980b9", marginTop: 2 }}></div>

        <h3 style={sectionHeader}>Student Details</h3>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
          {/* <img src={student.picture} alt="student" style={imageStyle} /> */}
          <img
            src={
              student.std_picture
                ? `/portal${student.std_picture}`
                : 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSAfx2vNtYzU3olCPcwiDoejPcys0ZO5kGxxs0UD6xsaV3MpdUATBQLbmfPCl9KBdUIvzE&usqp=CAU'
            }
            alt="student"
            style={imageStyle}
          />
          <table style={fancyTableStyle}>
            <tbody>
              {[['Student full name:', student.std_name + ' ' + `s/o` + ' ' + student.std_fname], ['Age:', `${student.std_age} Years`], ['Name of Tutor:', student.std_tutorname], ['Name of Sponsor:', student.std_sponser
              ]].map((row, i) => (
                <tr key={i} style={getRowStyle(i)}>
                  <td style={cellLeftStyle}>{row[0]}</td>
                  <td style={cellRightStyle}>{row[1]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 style={sectionHeader}>Educational Details</h3>
        <table style={fancyTableStyle}>
          <tbody>
            {classSubjects[student.std_class]?.map((subj, i) => (
              <tr key={i} style={getRowStyle(i)}>

                <td style={cellLeftStyle}>{subj.subName}</td>

                <td style={cellRightStyle}>
                  {studentMarks[subj.name] ??
                    student[subj.name] ??
                    '-'}
                </td>

              </tr>
            ))}
          </tbody>
        </table>

        <h3 style={sectionHeader}>Performance and Appearance</h3>
        <table style={fancyTableStyle}>
          <tbody>
            {[['Punctuality Status:', student.std_puntualstatus], ['Condition of Outfit:', student.std_condofoutfit]].map((row, i) => (
              <tr key={i} style={getRowStyle(i)}>
                <td style={cellLeftStyle}>{row[0]}</td>
                <td style={cellRightStyle}>{row[1]}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3 style={sectionHeader}>Teaching Feedback</h3>
        <table style={fancyTableStyle}>
          <tbody>
            {[['Tutor Feedback:', student.std_tutorfeedback], ['Supervisor Feedback:', student.std_supervisorfeedback]].map((row, i) => (
              <tr key={i} style={getRowStyle(i)}>
                <td style={cellLeftStyle}>{row[0]}</td>
                <td style={cellRightStyle}>{row[1]}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <p style={{ textAlign: 'center', marginTop: '20px', fontStyle: 'italic', color: '#555' }}>
          Generated on: {new Date().toLocaleDateString()}
        </p>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', margin: '20px' }}>
        <button onClick={handleSavePDF} style={btnStyle}>💾 Save as PDF</button>
        <button onClick={() => window.print()} style={{ ...btnStyle, backgroundColor: '#16a085' }}>🖨️ Print</button>
      </div>
    </Suspense>
  );
}

// [Style definitions remain unchanged...]


// Styles
const containerStyle = {
  width: '210mm',
  minHeight: '297mm',
  padding: '2mm 5mm',
  backgroundColor: 'white',
  margin: 'auto',
  boxShadow: '0 10px 25px rgba(0,0,0,0.2), 0 10px 10px rgba(0,0,0,0.1)',
  borderRadius: '6px',
  fontFamily: 'Segoe UI, sans-serif',
  fontSize: '14px',
  boxSizing: 'border-box',
};

const sectionHeader = {
  backgroundColor: '#2980b9',
  color: 'white',
  padding: '5px 10px',
  margin: '10px 0 10px',
  fontWeight: 'bold',
  borderRadius: '6px',
  boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
};

const imageStyle = {
  width: '120px',
  height: '120px',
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
  boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
};

const fancyTableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: '14px',
  textAlign: 'left',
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
