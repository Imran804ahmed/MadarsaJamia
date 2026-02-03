'use client';
import { useParams } from 'next/navigation';
import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import SessionGuard from '../../components/SessionGuard';
import { ShowHifzPageTo } from '../../utils/constants';

export default function ViewProfileLayout() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ViewProfile />
    </Suspense>
  );
}

function ViewProfile() {
  const [student, setStudent] = useState(null);
  const searchParams = useSearchParams();
  const std_Id = searchParams.get('id');
  const id = std_Id;
  console.log("id--->", id);

  useEffect(() => {
    const stored = sessionStorage.getItem('viewStudent');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.id == id) {
        setStudent(parsed);
        console.log("parsed--->", parsed);
        console.log("parsed.id--->", parsed.id);
        console.log("id--->", id);
      }
    }
  }, [id]);

  const phoneNumber = '03121170309'; // Replace with your WhatsApp number (with country code)

  // You can also pre-fill a message
  const message = 'Hello, I need some help!';

  const handleClick = () => {
    const whatsappLink = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappLink, '_blank');
  };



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
    console.log(imgData);

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const imgHeight = (canvas.height * pageWidth) / canvas.width;

    pdf.addImage(imgData, 'JPEG', 0, 0, pageWidth, imgHeight);
    pdf.save(`monthly_report_${student.std_name + ' ' + `s/o` + ' ' + student.std_fname}.pdf`);
  };

  const getRowStyle = (index) => ({
    backgroundColor: index % 2 === 0 ? '#f9f9f9' : '#ffffff',
  });

  if (!student) return <p>Loading...</p>;

  const date = new Date();
  const options = { year: 'numeric', month: 'short' };
  const currentMonthYear = date.toLocaleDateString('en-US', options).toUpperCase();

  return (
    <SessionGuard
      userRoll={ShowHifzPageTo}
    >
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
            </div>
          </div>

          <div style={{ borderBottom: "5px solid #2980b9", marginTop: 2 }}></div>

          <h3 style={sectionHeader}>Student Details</h3>
          <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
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
                {[['Student full name:', student.std_name + ' ' + `s/o` + ' ' + student.std_fname], ['Age:', `${student.std_age} Years`], ['Name of Tutor:', student.std_tutorname || '-'], ['Name of Sponsor:', student.std_sponser || '-'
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
              {[
                ['First Lesson of Month (Surah):', student.std_flom || 'None'],
                ['Juz #:', student.std_floj || '0'],
                ['Verse #:', student.std_flov || '0'],
                ['Last Lesson of Month (Surah):', student.std_llom || 'None'],
                ['Juz #:', student.std_lloj || '0'],
                ['Verse #:', student.std_llov || '0'],
                ['Total days of Education:', student.std_daysofeducation || '0'],
                ['Total days of Leave:', student.std_daysofleave || '0'],
                ['Total days of Absent:', student.std_dayofabsence || '0'],
                ['Absence of Lesson:', student.std_absenceoflesson || '0']
              ].map((row, i) => (
                <tr key={i} style={getRowStyle(i)}>
                  <td style={cellLeftStyle}>{row[0]}</td>
                  <td style={cellRightStyle}>{row[1]}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3 style={sectionHeader}>Performance and Appearance</h3>
          <table style={fancyTableStyle}>
            <tbody>
              {[['Punctuality Status:', student.std_puntualstatus || 'None'], ['Condition of Outfit:', student.std_condofoutfit || 'None']].map((row, i) => (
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
              {[['Tutor Feedback:', student.std_tutorfeedback || 'None'], ['Supervisor Feedback:', student.std_supervisorfeedback || 'None']].map((row, i) => (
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
          <button onClick={handleClick} style={{ ...btnStyle, backgroundColor: '#16a085' }}>🖨️ Send to whatsapp</button>
        </div>
      </Suspense>
    </SessionGuard>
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
  width: '125px',
  height: '125px',
  // width: 120,
  // height: 130,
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
