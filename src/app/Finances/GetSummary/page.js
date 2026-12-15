'use client';
import { Fragment, useEffect, useState } from 'react';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ShowFinPageTo } from '../../utils/constants';
import SessionGuard from '../../components/SessionGuard';
import { getAuthHeaders } from '../../utils/getAuthHeaders.js';
import { superHeadOf, subHeadsOf } from '../../../../lib/finance/heads.mjs';

const fmt = (n) => new Intl.NumberFormat().format(n);


export default function GetSummaryLayout() {
  return (
    <Suspense>
      <GetSummary />
    </Suspense>
  );
}

function GetSummary() {
  const [studentMarks, setStudentMarks] = useState([]);
  const [amountterm, setAmountterm] = useState([]); // State to hold dynamic term names
  const [amountPurpose, setAmountPurpose] = useState([]); // State to hold dynamic term names
  const [reportData, setReportData] = useState([]); // State to hold dynamic term names
  const searchParams = useSearchParams();
  const dept = searchParams.get('id');

  console.log("dept---->", dept)

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const data = await fetch(`/portal/api/finance/slips?dept=${dept}`, { headers: getAuthHeaders() });
        const response = await data.json();
        console.log("response.data---->", response.data);
        setStudentMarks(response?.data);

        const uniqueAmountPurpose = [
          ...new Set(response?.data.map(item => item.amount_purpose))
        ];
        console.log("uniqueAmountPurpose--->", uniqueAmountPurpose);

        // Initialize an empty object to hold the filtered data for each transac_method
        const transacMethodsData = {};

        // Helper function to add or update the sum for the same purpose and term
        // Money is counted on the super head (Construction); a sub head (Cement, Labour, ...) is kept
        // only as a detail breakdown under it and is never added to the totals a second time.
        function addToArray(transacMethod, rawPurpose, Term, amount, payMode) {
          const numericAmount = parseFloat(String(amount).replace(/,/g, ''));
          const Purpose = superHeadOf(dept, rawPurpose);

          // Check if the transac_method exists in the object, if not, initialize it
          if (!transacMethodsData[transacMethod]) {
            transacMethodsData[transacMethod] = [];
          }

          let row = transacMethodsData[transacMethod].find(
            item => item.Purpose === Purpose && item.Term === Term
          );

          if (row) {
            if (payMode === 'IN') {
              row['Total-IN'] = parseFloat(row['Total-IN']) + numericAmount;
            } else if (payMode === 'OUT') {
              row['Total-OUT'] = parseFloat(row['Total-OUT']) + numericAmount;
            }
            row.Remaining = row['Total-IN'] - row['Total-OUT'];
          } else {
            const initialTotalIN = payMode === 'IN' ? numericAmount : 0;
            const initialTotalOUT = payMode === 'OUT' ? numericAmount : 0;

            row = {
              Purpose,
              Term,
              'Total-IN': initialTotalIN,  // Formatted for display
              'Total-OUT': initialTotalOUT, // Formatted for display
              Remaining: initialTotalIN - initialTotalOUT // Formatted for display
            };
            // Not enumerable, so it does not become a table column.
            Object.defineProperty(row, 'subHeads', { value: {}, enumerable: false });
            transacMethodsData[transacMethod].push(row);
          }

          if (subHeadsOf(dept, Purpose).length && (payMode === 'IN' || payMode === 'OUT')) {
            const label = rawPurpose === Purpose ? 'General' : rawPurpose;
            const detail = row.subHeads[label] || (row.subHeads[label] = { IN: 0, OUT: 0 });
            detail[payMode] += numericAmount;
          }
        }

        // Loop through each item in the response data
        response?.data.forEach(item => {
          if (uniqueAmountPurpose.includes(item.amount_purpose)) {
            addToArray(
              item.transac_method,
              item.amount_purpose,
              item.amount_term,
              item.sliper_amount,
              item.Pay_mode // Pass the Pay_mode here
            );
          }
        });

        // Now set the grouped data into the state
        setReportData(transacMethodsData);
        console.log("TransacMethodsData:", transacMethodsData);

        // Format 'Total-IN', 'Total-OUT', and 'Remaining' with commas
        Object.keys(transacMethodsData).forEach(transacMethod => {
          transacMethodsData[transacMethod].forEach(item => {
            item['Total-IN'] = new Intl.NumberFormat().format(item['Total-IN']);
            item['Total-OUT'] = new Intl.NumberFormat().format(item['Total-OUT']);
            item.Remaining = new Intl.NumberFormat().format(item.Remaining);
          });
        });

        // Create a new array 'amount_term' with unique values
        const uniqueAmountTerms = [
          ...new Set(response?.data.map(item => item.amount_term))
        ];
        setAmountterm(uniqueAmountTerms);

        setAmountPurpose(uniqueAmountPurpose);
      } catch (error) {
        console.log("error----->", error);
      }
    };

    fetchSummary();
  }, []);



  // Function to dynamically calculate the remaining totals for each transacMethod
  const calculateDynamicTotal = (transacMethodData) => {
    return new Intl.NumberFormat().format(
      transacMethodData.reduce((total, item) => {
        const remaining = item.Remaining
          ? parseFloat(item.Remaining.replace(/,/g, ''))  // Remove commas and multiply by 1000
          : 0;
        return total + remaining;
      }, 0)
    );
  };





  // const fetchTermNames = async () => {
  //   try {
  //     // Fetch term names from database based on amount_term value (example endpoint)
  //     const response = await fetch(`/api/get-term-names`);
  //     const data = await response.json();
  //     setAmountterm(data); // Set the terms dynamically from the response
  //   } catch (error) {
  //     console.log("Error fetching term names:", error);
  //   }
  // };

  const filteredData = studentMarks.filter(item => item.transac_method === "FK Faysal Account (1482)");

  const renderTableRows = () => {
    return filteredData.map((item, index) => (
      <tr key={item.id} style={getRowStyle(index)}>
        <td>{item.amount_purpose}</td>
        <td>{item.amount_term}</td>
        <td>{item.sliper_name}</td>

      </tr>
    ));
  };

  const getRowStyle = (index) => ({
    backgroundColor: index % 2 === 0 ? '#ffffff' : '#f9f9f9',
  });

  const handleSavePDF = async () => {
    if (typeof window === 'undefined') return;

    const html2canvas = (await import('html2canvas')).default;
    const jsPDF = (await import('jspdf')).jsPDF;

    const element = document.getElementById('marksheet');

    // Capture the element to canvas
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

    pdf.save('monthly_report.pdf');
  };

  const AmountPurposeArray = {
    'Complex Jamia Ali': [
      { value: "Land / زمین", label: "Land / زمین" },
      { value: "Construction / تعمیرات", label: "Construction / تعمیرات" },
      { value: "Cement / سیمنٹ", label: "Cement / سیمنٹ" },
      { value: "Labour / مزدوری", label: "Labour / مزدوری" },
      { value: "Crush / کرش", label: "Crush / کرش" },
      { value: "Iron-rod / سریا", label: "Iron-rod / سریا" },
      { value: "Water Profing / واٹر پروفنگ-ڈامر", label: "Water Profing / واٹر پروفنگ-ڈامر" },
      { value: "Salaries / تنخواہیں", label: "Salaries / تنخواہیں" },
    ]
  };

  const AmountPurposeArray1 =
  {
    'FK Faysal Account (1482)': [
      { Purpose: "Land / زمین", Term: "Nafli-Sadqah / نفلی صدقہ", TotalIN: '2000', TotalOUT: '1000', Remaining: '1000' },
      { purpose: "Construction / تعمیرات", term: "Sadqah / صدقہ", TotalIN: '2000', TotalOUT: '1000', Remaining: '1000' },
      { purpose: "Cement / سیمنٹ", term: "Donation / عطیہ", TotalIN: '2000', TotalOUT: '1000', Remaining: '1000' }
    ],
    'Meezan Account (4157)': [
      { Purpose: "Land / زمین", Term: "Nafli-Sadqah / نفلی صدقہ", TotalIN: '2000', TotalOUT: '1000', Remaining: '1000' },
      { purpose: "Construction / تعمیرات", term: "Sadqah / صدقہ", TotalIN: '2000', TotalOUT: '1000', Remaining: '1000' },
      { purpose: "Cement / سیمنٹ", term: "Donation / عطیہ", TotalIN: '2000', TotalOUT: '1000', Remaining: '1000' }
    ],
    'Cash': [
      { Purpose: "Land / زمین", Term: "Nafli-Sadqah / نفلی صدقہ", TotalIN: '2000', TotalOUT: '1000', Remaining: '1000' },
      { purpose: "Construction / تعمیرات", term: "Sadqah / صدقہ", TotalIN: '2000', TotalOUT: '1000', Remaining: '1000' },
      { purpose: "Cement / سیمنٹ", term: "Donation / عطیہ", TotalIN: '2000', TotalOUT: '1000', Remaining: '1000' }
    ],
  }

  const renderHeaders = () => {
    // Dynamically render the headers based on terms from the API response
    return amountterm.length > 0 ? amountterm.map((term, index) => (
      <th key={index}>{term}</th>
    )) : (
      // Default headers if terms are not available yet
      <>
        <th>Term1</th>
        <th>Term2</th>
        <th>Term3</th>
        <th>Term4</th>
        <th>Term5</th>
        <th>Term6</th>
      </>

    );
  };
  const renderHeaders1 = () => {
    // Dynamically render the headers based on terms from the API response
    return amountPurpose.length > 0 ? amountPurpose.map((term, index) => (
      <th key={index}>{term}</th>
    )) : (
      // Default headers if terms are not available yet
      <>
        <th>Term1</th>
        <th>Term2</th>
        <th>Term3</th>
        <th>Term4</th>
        <th>Term5</th>
        <th>Term6</th>
      </>

    );
  };

  return (
    <SessionGuard
      userRoll={ShowFinPageTo}
    >
      <Suspense>
        <div id="marksheet" style={containerStyle}>
          <h2 style={{ textAlign: 'center', padding: '10px', }}>Transaction Summary of {dept}</h2>

          <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
            <tbody>
              {/* Loop through each transac_method in the reportData */}
              {Object.keys(reportData).map((transacMethod, index) => (
                <div key={index}>
                  {/* Display the transac_method name at the top */}


                  <tr>
                    <td
                      colSpan={Object.keys(reportData[transacMethod][0] || {}).length}
                      style={{ textAlign: 'center', fontWeight: 'bold', padding: '10px', color: 'black' }}>
                      <div style={{
                        display: 'flex', width: '100%', justifyContent: 'space-between', padding: '0px 20px', marginTop: '15px',
                        // borderTop: '2px solid #ddd'
                      }}>

                        <div style={{ fontSize: '20px' }}>{`${transacMethod}`}</div>
                        <div style={{ fontSize: '20px' }}>{'Current:'} {calculateDynamicTotal(reportData[transacMethod])}</div>
                      </div>

                    </td> </tr>


                  {/* Add column headers */}
                  <tr>
                    {Object.keys(reportData[transacMethod][0] || {}).map((key, headerIndex) => (
                      <th
                        key={headerIndex}
                        style={{
                          padding: '8px',
                          textAlign: 'center',
                          backgroundColor: '#4CAF50',
                          border: '1px solid #ddd',
                          color: 'white',

                        }}
                      >
                        {key}
                      </th>
                    ))}
                  </tr>

                  {/* Loop through the data for each transac_method */}
                  {reportData[transacMethod]?.map((item, rowIndex) => (
                    <Fragment key={rowIndex}>
                    <tr
                      style={{
                        backgroundColor: rowIndex % 2 === 0 ? '#f2f2f2' : '#ffffff',
                      }}
                    >
                      {Object.keys(item).map((key, cellIndex) => (
                        <td
                          key={cellIndex}
                          style={{
                            padding: '5px',
                            textAlign: 'left',
                            border: '1px solid #ddd',
                            width: '150px',
                            wordWrap: 'break-word',
                          }}
                        >
                          {key === 'Purpose' && item.subHeads ? <b>{item[key]}</b> : item[key]}
                        </td>
                      ))}
                    </tr>
                    {/* Sub head detail only: already included in the super head row above, not in the totals. */}
                    {Object.entries(item.subHeads || {}).map(([sub, d]) => (
                      <tr key={sub} style={{ color: '#555', fontSize: '12px', fontStyle: 'italic' }}>
                        <td style={subCellStyle}>&nbsp;&nbsp;↳ {sub}</td>
                        <td style={subCellStyle}></td>
                        <td style={subCellStyle}>{fmt(d.IN)}</td>
                        <td style={subCellStyle}>{fmt(d.OUT)}</td>
                        <td style={subCellStyle}></td>
                      </tr>
                    ))}
                    </Fragment>
                  ))}

                  {/* Total row */}
                  <tr style={{ fontWeight: 'bold', backgroundColor: '#dededeff' }}>
                    <td colSpan={2} style={{ padding: '5px', textAlign: 'center', border: '1px solid #dededeff', fontSize: '16px' }}>Total</td>
                    <td style={{ padding: '5px', textAlign: 'left', border: '1px solid #dededeff', fontSize: '16px' }}>
                      {new Intl.NumberFormat().format(
                        reportData[transacMethod]?.reduce((total, item) => {
                          const totalOut = item['Total-IN']
                            ? parseFloat(item['Total-IN'].replace(/,/g, '')) // Remove commas and multiply by 1000
                            : 0;
                          return total + totalOut;
                        }, 0)
                      )}
                    </td>
                    <td style={{ padding: '5px', textAlign: 'left', border: '1px solid #dededeff', fontSize: '16px' }}>
                      {new Intl.NumberFormat().format(
                        reportData[transacMethod]?.reduce((total, item) => {
                          const totalOut = item['Total-OUT']
                            ? parseFloat(item['Total-OUT'].replace(/,/g, '')) // Remove commas and multiply by 1000
                            : 0;
                          return total + totalOut;
                        }, 0)
                      )}

                    </td>
                    <td style={{ padding: '5px', textAlign: 'left', border: '1px solid #dededeff', fontSize: '16px' }}>
                      {new Intl.NumberFormat().format(
                        reportData[transacMethod]?.reduce((total, item) => {
                          const remaining = item.Remaining
                            ? parseFloat(item.Remaining.replace(/,/g, '')) // Remove commas before converting to number
                            : 0;
                          return total + remaining;
                        }, 0)
                      )}
                    </td>
                  </tr>








                </div>
              ))}
            </tbody>
          </table>




        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', margin: '20px' }}>
          <button onClick={handleSavePDF} style={btnStyle}>💾 Save as PDF</button>
          <button onClick={() => window.print()} style={{ ...btnStyle, backgroundColor: '#16a085' }}>🖨️ Print</button>
        </div>
      </Suspense>

    </SessionGuard>
  );
}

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

const subCellStyle = {
  padding: '3px 5px',
  textAlign: 'left',
  border: '1px solid #eee',
  wordWrap: 'break-word',
};

const tableStyle = {
  width: '100%',
  borderCollapse: 'collapse',
  marginBottom: '20px',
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
