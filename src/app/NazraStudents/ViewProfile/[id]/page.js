'use client';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function ViewProfile() {
  const { id } = useParams();
  const [student, setStudent] = useState(null);

  useEffect(() => {
    const dummyData = Array.from({ length: 20 }, (_, i) => ({
      id: (i + 1).toString(),
      name: `Sameer Khan S/o Khayal Khan`,
      fatherName: `Khayal Khan`,
      class: 'Nazrah',
      rollNumber: 1000 + i,
      status: i % 2 === 0 ? 'Active' : 'Inactive',
      picture: `https://randomuser.me/api/portraits/lego/${i % 10}.jpg`,
      age: 16,
      tutor: 'Molana Nasir Ali',
      sponsor: 'Mr. Saadat C.o (Jouhar)',
      education: {
        firstSurah: 'Al Anfaal',
        firstJuz: '09',
        firstVerse: '22',
        lastSurah: 'Al Anaam',
        lastJuz: '08',
        lastVerse: '130',
        daysPresent: 26,
        daysLeave: 0,
        daysAbsent: '--',
        lessonAbsent: 3,
      },
      performance: {
        punctuality: 'Better',
        outfit: 'Appropriate',
      },
      feedback: {
        tutor: 'The performance is Good.',
        supervisor: 'The overall condition is satisfactory',
      }
    }));

    const found = dummyData.find((s) => s.id === id);
    setStudent(found);
  }, [id]);

  const handleSavePDF = async () => {
    if (typeof window === 'undefined') return;

    const html2canvas = (await import('html2canvas')).default;
    const jsPDF = (await import('jspdf')).jsPDF;

    const element = document.getElementById('marksheet');
    const canvas = await html2canvas(element, {
      scale: 4,
      useCORS: true,
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const imgHeight = (canvas.height * pageWidth) / canvas.width;

    pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, imgHeight);
    pdf.save(`monthly_report_${student.name}.pdf`);
  };

  const getRowStyle = (index) => ({
    backgroundColor: index % 2 === 0 ? '#f9f9f9' : '#ffffff',
  });

  if (!student) return <p>Loading...</p>;

  return (
    <>
      

      <div id="marksheet" style={containerStyle}>
        {/* Header image (use img tag not next/image for PDF) */}
        <img
          src="/FormTopImg.svg"
          alt="Form Top"
          style={{ width: '100%', height: 'auto' }}
        />

        <div style={{ borderTop: "5px solid #2980b9", marginBottom: 2 }}></div>

        <div style={{ display: 'flex' }}>
          <div style={{ textAlign: 'center', width: '80%', paddingRight: 1, borderRight: 1, borderColor: 'white' }}>
            <h2 style={{ backgroundColor: '#2980b9', color: 'white', padding: '5px 0' }}>Monthly Report of Students</h2>
          </div>
          <div style={{ textAlign: 'center', width: '20%' }}>
            <h2 style={{ backgroundColor: '#2980b9', color: 'white', padding: '5px 0' }}>JUN 2025</h2>
          </div>
        </div>

        <div style={{ borderBottom: "5px solid #2980b9", marginTop: 2 }}></div>

        <h3 style={sectionHeader}>Student Details</h3>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start', }}>
          <img src={student.picture} alt="student" style={imageStyle} />
          <table style={fancyTableStyle}>
            <tbody>
              {[['Student full name:', student.name], ['Age:', `${student.age} Years`], ['Name of Tutor:', student.tutor], ['Name of Sponsor:', student.sponsor]].map((row, i) => (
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
            {[['First Lesson of Month (Surah):', student.education.firstSurah],
              ['Juz #:', student.education.firstJuz],
              ['Verse #:', student.education.firstVerse],
              ['Last Lesson of Month (Surah):', student.education.lastSurah],
              ['Juz #:', student.education.lastJuz],
              ['Verse #:', student.education.lastVerse],
              ['Total days of Education:', student.education.daysPresent],
              ['Total days of Leave:', student.education.daysLeave],
              ['Total days of Absent:', student.education.daysAbsent],
              ['Absence of Lesson:', student.education.lessonAbsent]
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
            {[['Punctuality Status:', student.performance.punctuality], ['Condition of Outfit:', student.performance.outfit]].map((row, i) => (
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
            {[['Tutor Feedback:', student.feedback.tutor], ['Supervisor Feedback:', student.feedback.supervisor]].map((row, i) => (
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
    </>
  );
}

// Styles
const containerStyle = {
  width: '210mm',
  minHeight: '297mm',
  padding: '5mm 8mm ',
  backgroundColor: 'white',
  margin: 'auto',
  boxShadow: '0 0 10px rgba(0,0,0,0.15)',
  fontFamily: 'Segoe UI, sans-serif',
  fontSize: '14px',
  boxSizing: 'border-box',
  marginBottom:20
};

const sectionHeader = {
  backgroundColor: '#2980b9',
  color: 'white',
  padding: '8px 16px',
  margin: '20px 0 10px',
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
  fontSize: '15px',
  textAlign: 'left',
};

const cellLeftStyle = {
  padding: '8px',
  width: '50%',
  fontWeight: 'bold',
};

const cellRightStyle = {
  padding: '8px',
  width: '50%',
};
