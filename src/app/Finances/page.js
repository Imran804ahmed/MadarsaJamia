'use client';
import { useMemo, useState, useEffect } from 'react';
import styles from './Finances.module.css';
import { useRouter } from 'next/navigation';
import SessionGuard from '../components/SessionGuard';
import { ShowFinPageTo } from '../utils/constants'
// import {decryptValue} from '../components/encryption';
import { getAuthHeaders } from '../utils/getAuthHeaders.js';
import { isSubHead, subHeadsOf, topLevelOptions } from '../../../lib/finance/heads.mjs';

export default function Finances() {
    const router = useRouter();

    const [students, setStudents] = useState([]);
     const [userRoll, setUserRoll] = useState('Admin');
    const [popupVisible, setPopupVisible] = useState(false);
    const [popupMessage, setPopupMessage] = useState('');
    const [popupType, setPopupType] = useState('success'); // 'success' | 'error'

    const [selectedMethod, setSelectedMethod] = useState('');
    const [selectedDept, setSelectedDept] = useState('');
    const [selectedYear, setSelectedYear] = useState('');
    const [selectedPayTerm, setSelectedPayTerm] = useState('');
    const [selectedBank, setSelectedBank] = useState('');
    const [selectedPurpose, setSelectedPurpose] = useState('');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [sortConfig, setSortConfig] = useState({ key: 'slip_date', direction: 'desc' });
    const [deleteTarget, setDeleteTarget] = useState(null);
    const recordsPerPage = 20;
    const [complexJamiaAliTotal, setComplexJamiaAliTotal] = useState({
        Grand: '',
        Faysal: '',
        Meezan: '',
        Cash: ''
    });
    const [complexJamiaAliTotalSubTotal, setComplexJamiaAliTotalSubTotal] = useState({
        IN: '',
        OUT: '',
        CURRENT: ''
    });
    const [madarsaJamiaAliTotal, setMadarsaJamiaAliTotal] = useState({
        Grand: '',
        Faysal: '',
        Meezan: '',
        Cash: ''
    });
    const [madarsaJamiaAliSubTotal, setMadarsaJamiaAliSubTotal] = useState({
        IN: '',
        OUT: '',
        CURRENT: ''
    });
    const [fikreakhiratTotal, setFikreakhiratTotal] = useState({
        Grand: '',
        Faysal: '',
        Meezan: '',
        Cash: ''
    });
    const [fikreakhiratSubTotal, setFikreakhiratSubTotal] = useState({
        IN: '',
        OUT: '',
        CURRENT: ''
    });
    const [loading, setLoading] = useState(false);

        useEffect(() => {
            const loadUserRoll = () => {
                const localData = localStorage.getItem('userDetails');
                if (!localData) {
                    console.warn('userDetails not found in localStorage. Using default role and avatar.');
                    return;
                }
    
                try {
                    const parsed = JSON.parse(localData);
                    const { user_roll } = parsed || {};
    
                    if (user_roll) {
                        setUserRoll(user_roll);
                    } else {
                        console.warn('user_roll not present in userDetails:', parsed);
                    }
    
                } catch (error) {
                    console.error('Failed to parse userDetails from localStorage:', error, localData);
                }
            };
    
            loadUserRoll();
        }, []);

    // useEffect(() => {
    //     const fetchData = async () => {
    //         try {
    //             const data = await fetch('api/morn_stds');
    //             const response = await data.json();
    //             setStudents(response.data);
    //             console.log("response--->", response);
    //         } catch (error) {
    //             console.log(error);
    //         }
    //     }

    //     fetchData();
    // }, []);

    // useEffect(() => {
    //     // setSubTotal(null)
    //     fetchFiltered();

    // }, [selectedPayTerm]);

    // useEffect(() => {
    //     // setSubTotal(null)
    //     fetchFiltered();

    // }, [selectedDept]);

    // useEffect(() => {
    //     // setSubTotal(null)
    //     fetchFiltered();

    // }, [selectedYear]);

    const AmountPurposeArray = {
        'Madarsa Jamia Ali': [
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
        'Complex Jamia Ali': [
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
        'Fikreakhirat Welfare': [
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
        'Complex Jamia Ali': [
            { value: "Nafli-Sadqah / نفلی صدقہ", label: "Nafli-Sadqah / نفلی صدقہ" },
            // { value: "Donation / عطیہ", label: "Donation / عطیہ" },
            // { value: "Sadqah / صدقہ", label: "Sadqah / صدقہ" }
        ],
        'Madarsa Jamia Ali': [
            { value: "Zakat / زکوۃ", label: "Zakat / زکوۃ" },
            { value: "Sadqah / صدقہ", label: "Sadqah / صدقہ" },
            // { value: "Nafli-Sadqah / نفلی صدقہ", label: "Nafli-Sadqah / نفلی صدقہ" },
            // { value: "Hadiya / ہدیہ", label: "Hadiya / ہدیہ" },
            // { value: "Fitrah / فطرہ", label: "Fitrah / فطرہ" },
            // { value: "Donation / عطیہ", label: "Donation / عطیہ" }
        ],
        'Fikreakhirat Welfare': [
            { value: "Zakat / زکوۃ", label: "Zakat / زکوۃ" },
            { value: "Sadqah / صدقہ", label: "Sadqah / صدقہ" },
            // { value: "Nafli-Sadqah / نفلی صدقہ", label: "Nafli-Sadqah / نفلی صدقہ" },
            // { value: "Hadiya / ہدیہ", label: "Hadiya / ہدیہ" },
            // { value: "Fitrah / فطرہ", label: "Fitrah / فطرہ" },
            // { value: "Donation / عطیہ", label: "Donation / عطیہ" }
        ],
    };

    useEffect(() => {
        if (selectedDept) {
            setSelectedPurpose('');
        }
    }, [selectedDept]);

    useEffect(() => {


        fetchFiltered();

    }, [selectedMethod, selectedDept, selectedPayTerm, selectedYear, selectedBank, selectedPurpose, fromDate, toDate]);

    useEffect(() => {
        // initial load (all students)
        // fetchFiltered();
        fetchData()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fetchData = async () => {
        try {
            const data = await fetch(`api/finance/slips`, { headers: getAuthHeaders() })
            const response = await data.json()

            // Filter entries where slip_method is "Complex Jamia Ali" and Pay_mode is 'IN'
            const complexJamiaAliEntriesIN = response.data.filter(entry => entry.slip_method === 'Complex Jamia Ali' && entry.Pay_mode === 'IN');

            // Filter entries where slip_method is "Complex Jamia Ali" and Pay_mode is 'OUT'
            const complexJamiaAliEntriesOUT = response.data.filter(entry => entry.slip_method === 'Complex Jamia Ali' && entry.Pay_mode === 'OUT');

            // Calculate the total amount for 'IN' transactions
            const totalAmount_comp_IN = complexJamiaAliEntriesIN.reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0); // Initial total value is 0

            // Calculate the total amount for 'OUT' transactions
            const totalAmount_comp_OUT = complexJamiaAliEntriesOUT.reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0); // Initial total value is 0

            // Calculate the total amount for FK (Faysal Account) transactions for 'IN' transactions
            const totalAmountCFK_IN = complexJamiaAliEntriesIN.filter(entry => entry.transac_method === 'FK Faysal Account (1482)').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for FK (Faysal Account) transactions for 'OUT' transactions
            const totalAmountCFK_OUT = complexJamiaAliEntriesOUT.filter(entry => entry.transac_method === 'FK Faysal Account (1482)').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for Meezan Account transactions for 'IN' transactions
            const totalAmountCMZ_IN = complexJamiaAliEntriesIN.filter(entry => entry.transac_method === 'Meezan Account (4157)').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for Meezan Account transactions for 'OUT' transactions
            const totalAmountCMZ_OUT = complexJamiaAliEntriesOUT.filter(entry => entry.transac_method === 'Meezan Account (4157)').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for Cash transactions for 'IN' transactions
            const totalAmountCCH_IN = complexJamiaAliEntriesIN.filter(entry => entry.transac_method === 'Cash').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for Cash transactions for 'OUT' transactions
            const totalAmountCCH_OUT = complexJamiaAliEntriesOUT.filter(entry => entry.transac_method === 'Cash').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Pass the formatted amounts to setComplexJamiaAliTotal
            setComplexJamiaAliTotal({
                Grand: new Intl.NumberFormat().format(totalAmount_comp_IN - totalAmount_comp_OUT),
                Faysal: new Intl.NumberFormat().format(totalAmountCFK_IN - totalAmountCFK_OUT),
                Meezan: new Intl.NumberFormat().format(totalAmountCMZ_IN - totalAmountCMZ_OUT),
                Cash: new Intl.NumberFormat().format(totalAmountCCH_IN - totalAmountCCH_OUT),
            });




            // Filter entries where slip_method is "Madarsa Jamia Ali" and Pay_mode is 'IN'
            const madarsaJamiaAliEntriesIN = response.data.filter(entry => entry.slip_method === 'Madarsa Jamia Ali' && entry.Pay_mode === 'IN');

            // Filter entries where slip_method is "Madarsa Jamia Ali" and Pay_mode is 'OUT'
            const madarsaJamiaAliEntriesOUT = response.data.filter(entry => entry.slip_method === 'Madarsa Jamia Ali' && entry.Pay_mode === 'OUT');

            // Calculate the total amount for 'IN' transactions
            const total_Amount_Jamia_IN = madarsaJamiaAliEntriesIN.reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for 'OUT' transactions
            const total_Amount_Jamia_OUT = madarsaJamiaAliEntriesOUT.reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for FK (Faysal Account) transactions for 'IN' transactions
            const totalAmountJFK_IN = madarsaJamiaAliEntriesIN.filter(entry => entry.transac_method === 'FK Faysal Account (1482)').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for FK (Faysal Account) transactions for 'OUT' transactions
            const totalAmountJFK_OUT = madarsaJamiaAliEntriesOUT.filter(entry => entry.transac_method === 'FK Faysal Account (1482)').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for Meezan Account transactions for 'IN' transactions
            const totalAmountJMZ_IN = madarsaJamiaAliEntriesIN.filter(entry => entry.transac_method === 'Meezan Account (4157)').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for Meezan Account transactions for 'OUT' transactions
            const totalAmountJMZ_OUT = madarsaJamiaAliEntriesOUT.filter(entry => entry.transac_method === 'Meezan Account (4157)').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for Cash transactions for 'IN' transactions
            const totalAmountJCH_IN = madarsaJamiaAliEntriesIN.filter(entry => entry.transac_method === 'Cash').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for Cash transactions for 'OUT' transactions
            const totalAmountJCH_OUT = madarsaJamiaAliEntriesOUT.filter(entry => entry.transac_method === 'Cash').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Set the formatted totals for Madarsa Jamia Ali
            setMadarsaJamiaAliTotal({
                Grand: new Intl.NumberFormat().format(total_Amount_Jamia_IN - total_Amount_Jamia_OUT),
                Faysal: new Intl.NumberFormat().format(totalAmountJFK_IN - totalAmountJFK_OUT),
                Meezan: new Intl.NumberFormat().format(totalAmountJMZ_IN - totalAmountJMZ_OUT),
                Cash: new Intl.NumberFormat().format(totalAmountJCH_IN - totalAmountJCH_OUT)
            });



            // Filter entries where slip_method is "Fikreakhirat Welfare" and Pay_mode is 'IN'
            const fikreakhiratEntriesIN = response.data.filter(entry => entry.slip_method === 'Fikreakhirat Welfare' && entry.Pay_mode === 'IN');

            // Filter entries where slip_method is "Fikreakhirat Welfare" and Pay_mode is 'OUT'
            const fikreakhiratEntriesOUT = response.data.filter(entry => entry.slip_method === 'Fikreakhirat Welfare' && entry.Pay_mode === 'OUT');

            // Calculate the total amount for 'IN' transactions
            const total_Amount_WFK_IN = fikreakhiratEntriesIN.reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for 'OUT' transactions
            const total_Amount_WFK_OUT = fikreakhiratEntriesOUT.reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for FK (Faysal Account) transactions for 'IN' transactions
            const totalAmountWFK_IN = fikreakhiratEntriesIN.filter(entry => entry.transac_method === 'FK Faysal Account (1482)').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for FK (Faysal Account) transactions for 'OUT' transactions
            const totalAmountWFK_OUT = fikreakhiratEntriesOUT.filter(entry => entry.transac_method === 'FK Faysal Account (1482)').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for Meezan Account transactions for 'IN' transactions
            const totalAmountWMZ_IN = fikreakhiratEntriesIN.filter(entry => entry.transac_method === 'Meezan Account (4157)').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for Meezan Account transactions for 'OUT' transactions
            const totalAmountWMZ_OUT = fikreakhiratEntriesOUT.filter(entry => entry.transac_method === 'Meezan Account (4157)').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for Cash transactions for 'IN' transactions
            const totalAmountWCH_IN = fikreakhiratEntriesIN.filter(entry => entry.transac_method === 'Cash').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Calculate the total amount for Cash transactions for 'OUT' transactions
            const totalAmountWCH_OUT = fikreakhiratEntriesOUT.filter(entry => entry.transac_method === 'Cash').reduce((total, entry) => {
                const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
            }, 0);

            // Set the formatted totals for Fikreakhirat Welfare
            setFikreakhiratTotal({
                Grand: new Intl.NumberFormat().format(total_Amount_WFK_IN - total_Amount_WFK_OUT),
                Faysal: new Intl.NumberFormat().format(totalAmountWFK_IN - totalAmountWFK_OUT),
                Meezan: new Intl.NumberFormat().format(totalAmountWMZ_IN - totalAmountWMZ_OUT),
                Cash: new Intl.NumberFormat().format(totalAmountWCH_IN - totalAmountWCH_OUT)
            });


            setStudents(response.data)
            console.log("response--->", response)

            await applyLedgerTotals();
        } catch (error) {
            console.log(error)
        }
    }

    // After cutover (Setup → "Ledger is the official source"), the top cards show posted-ledger
    // PKR balances instead of summing slips. Before cutover nothing changes.
    const [cardSource, setCardSource] = useState('legacy');
    const applyLedgerTotals = async () => {
        try {
            const metaRes = await fetch('/portal/api/finance/ledger/meta', { headers: getAuthHeaders() });
            if (!metaRes.ok) return;
            const meta = (await metaRes.json()).data;
            if (meta?.settings?.ledger_live !== '1') return;
            const balRes = await fetch('/portal/api/finance/ledger/reports/balances?currency=PKR', { headers: getAuthHeaders() });
            if (!balRes.ok) return;
            const bal = (await balRes.json()).data;
            const f = (minor) => new Intl.NumberFormat().format(minor / 100);
            const forIdara = (legacyName) => {
                const idara = meta.idaras.find((i) => i.legacy_name === legacyName);
                if (!idara) return null;
                const share = (code) => bal.accounts.filter((a) => code === '*' || a.code === code).reduce((t, a) => t + (a.by_idara[idara.id] || 0), 0);
                return { Grand: f(share('*')), Faysal: f(share('1111')), Meezan: f(share('1112')), Cash: f(share('1101')) };
            };
            const c = forIdara('Complex Jamia Ali'); if (c) setComplexJamiaAliTotal(c);
            const m = forIdara('Madarsa Jamia Ali'); if (m) setMadarsaJamiaAliTotal(m);
            const w = forIdara('Fikreakhirat Welfare'); if (w) setFikreakhiratTotal(w);
            setCardSource('ledger');
        } catch {
            // ledger not installed or not reachable: keep legacy totals
        }
    }



    const fetchFiltered = async () => {
        try {
            const params = new URLSearchParams();

            if (selectedMethod) params.set('payMode', selectedMethod);
            if (selectedDept) params.set('dept', selectedDept);
            if (selectedPayTerm) params.set('payterm', selectedPayTerm);
            if (selectedYear) params.set('year', selectedYear);
            if (selectedBank) params.set('bank', selectedBank);
            if (selectedPurpose) params.set('purpose', selectedPurpose);
            if (fromDate) params.set('fromDate', fromDate);
            if (toDate) params.set('toDate', toDate);
            console.log('selectedDept--->', selectedDept)
            console.log("params.toString()--->", params.toString())
            setLoading(true);
            const res = await fetch(`api/finance/slips?${params.toString()}`, { headers: getAuthHeaders() });
            const json = await res.json();
            console.log('json.data-->', json.data)
            setStudents(json.data ?? []);

            const complexJamiaAliEntries = json.data.filter(entry => entry.slip_method === 'Complex Jamia Ali');
            const madarsaJamiaAliEntries = json.data.filter(entry => entry.slip_method === 'Madarsa Jamia Ali');
            const fikreakhiratEntries = json.data.filter(entry => entry.slip_method === 'Fikreakhirat Welfare');
            console.log("complexJamiaAliEntries---->", complexJamiaAliEntries)
            if (selectedDept == 'Complex Jamia Ali' && complexJamiaAliEntries && (selectedPayTerm || selectedPurpose)) {

                // Calculate the total amounts for Pay_mode 'IN' and 'OUT'
                const totalAmountIn = complexJamiaAliEntries.filter(entry => entry.Pay_mode === 'IN').reduce((total, entry) => {
                    const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                    return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
                }, 0);

                const totalAmountOut = complexJamiaAliEntries.filter(entry => entry.Pay_mode === 'OUT').reduce((total, entry) => {
                    const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                    return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
                }, 0);

                // Pass the formatted amounts to setComplexJamiaAliTotalSubTotal
                console.log("complexJamiaAliEntriesAmount---> IN:", totalAmountIn, "OUT:", totalAmountOut);

                setComplexJamiaAliTotalSubTotal({
                    IN: new Intl.NumberFormat().format(totalAmountIn),
                    OUT: new Intl.NumberFormat().format(totalAmountOut),
                    CURRENT: new Intl.NumberFormat().format(totalAmountIn - totalAmountOut)
                });
            }
            else if (selectedDept == 'Madarsa Jamia Ali' && madarsaJamiaAliEntries && (selectedPayTerm || selectedPurpose)) {

                // Calculate the total amounts for Pay_mode 'IN' and 'OUT'
                const totalAmountIn = madarsaJamiaAliEntries.filter(entry => entry.Pay_mode === 'IN').reduce((total, entry) => {
                    const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                    return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
                }, 0);

                const totalAmountOut = madarsaJamiaAliEntries.filter(entry => entry.Pay_mode === 'OUT').reduce((total, entry) => {
                    const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                    return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
                }, 0);

                // Pass the formatted amounts to setComplexJamiaAliTotalSubTotal
                console.log("madarsaJamiaAliEntriesAmount---> IN:", totalAmountIn, "OUT:", totalAmountOut);

                setMadarsaJamiaAliSubTotal({
                    IN: new Intl.NumberFormat().format(totalAmountIn),
                    OUT: new Intl.NumberFormat().format(totalAmountOut),
                    CURRENT: new Intl.NumberFormat().format(totalAmountIn - totalAmountOut)
                });
            }
            else if (selectedDept == 'Fikreakhirat Welfare' && fikreakhiratEntries && (selectedPayTerm || selectedPurpose)) {

                // Calculate the total amounts for Pay_mode 'IN' and 'OUT'
                const totalAmountIn = fikreakhiratEntries.filter(entry => entry.Pay_mode === 'IN').reduce((total, entry) => {
                    const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                    return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
                }, 0);

                const totalAmountOut = fikreakhiratEntries.filter(entry => entry.Pay_mode === 'OUT').reduce((total, entry) => {
                    const amount = parseFloat(entry.sliper_amount.replace(/,/g, '')); // Remove commas before parsing
                    return total + (isNaN(amount) ? 0 : amount); // Add to total, checking if it's a valid number
                }, 0);

                // Pass the formatted amounts to setComplexJamiaAliTotalSubTotal
                console.log("fikreakhiratEntriesAmount---> IN:", totalAmountIn, "OUT:", totalAmountOut);

                setFikreakhiratSubTotal({
                    IN: new Intl.NumberFormat().format(totalAmountIn),
                    OUT: new Intl.NumberFormat().format(totalAmountOut),
                    CURRENT: new Intl.NumberFormat().format(totalAmountIn - totalAmountOut)
                });
            }

            else {
                setComplexJamiaAliTotalSubTotal({
                    IN: '',
                    OUT: '',
                    CURRENT: ''
                })
                setMadarsaJamiaAliSubTotal({
                    IN: '',
                    OUT: '',
                    CURRENT: ''
                })
                setFikreakhiratSubTotal({
                    IN: '',
                    OUT: '',
                    CURRENT: ''
                })
            }

            setLoading(false);
        } catch (err) {
            console.error(err);
        }
    };

    const handleSearch = () => {
        fetchFiltered();
    };

    const clearFilters = async () => {
        // Clear filters
        setSelectedMethod('');
        setSelectedDept('');
        setSelectedPayTerm('');
        setSelectedPurpose('')
        setSelectedBank('')
        setSelectedYear('');
        setFromDate('');
        setToDate('');

        // Trigger fetch with the cleared filters
        setTimeout(async () => {
            try {
                const data = await fetch(`api/finance/slips`, { headers: getAuthHeaders() })
                const response = await data.json()
                setStudents(response.data)
                console.log("response--->", response)

            } catch (error) {
                console.log(error)
            }
        }, 100);
    };

    const handleDelete = (student) => {
        setDeleteTarget(student);
    };

    const confirmDelete = async () => {
        if (!deleteTarget) {
            return;
        }

        try {
            const response = await fetch('api/finance/slips', {
                method: 'DELETE',
                headers: getAuthHeaders(),
                body: JSON.stringify({ id: deleteTarget.id }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
            }

            const result = await response.json();

            if (result.success) {
                setPopupMessage(`Successfully Deleted Receipt ID ${deleteTarget.receipt_no}`);
                setPopupType('success');
                setPopupVisible(true);
                setDeleteTarget(null);
                await fetchFiltered();
                await fetchData();

                setTimeout(() => {
                    setPopupVisible(false);
                }, 2000);
            } else {
                setPopupMessage(`Failed to delete receipt: ${result.error}`);
                setPopupType('error');
                setPopupVisible(true);
            }
        } catch (error) {
            console.error('Delete error:', error);
            setPopupMessage(error.message);
            setPopupType('error');
            setPopupVisible(true);

            setTimeout(() => {
                setPopupVisible(false);
            }, 3000);
        }
    };

    const handleAddNewStudent = () => {
        console.log("Add New Student button clicked");
        // router.push(`/Finances/AddNewReceipt/`);
        router.push(`/Finances/GenerateReceipt`);
        // router.push(`/Finances/AddNewStdForm/${'Newstd'}`);
    };

    // const handleView = (student) => {
    //     sessionStorage.setItem('viewStudent', JSON.stringify(student));
    //     router.push(`/Finances/ViewProfile/${student.id}`);
    // };

    const handleView = (student) => {
        sessionStorage.setItem('viewStudent', JSON.stringify(student));
        const userData = { id: student.id };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/Finances/ViewProfile?${queryParams}`);
    };

    // const handleEdit = (student) => {
    //     // router.push(`/HifzStudents/EditProfile/${id}`);
    //     router.push(`/Finances/EditProfile/${student.roll_number}`);
    // };

    const handleEdit = (student) => {
        const userData = { id: student.id };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/Finances/EditSlip?${queryParams}`);
    };

    const handleGenerateCard = (student) => {
        // const userData = { name: 'John Doe', email: 'john@example.com' };
        sessionStorage.setItem('viewStudent', JSON.stringify(student));
        // router.push(`/HifzStudents/ViewProfile/${student.id}`);
        const userData = { id: student.id };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/Finances/GenerateReceipt?${queryParams}`);
    };

    const handleMethodChange = (e) => {
        setSelectedMethod(e.target.value);
    };
    const handleDeptChange = (e) => {
        console.log("e.target.value-->", e.target.value)
        setSelectedDept(e.target.value);
    };

    const handleYearChange = (e) => {
        setSelectedYear(e.target.value);
    };
    const handleBankChange = (e) => {
        setSelectedBank(e.target.value);
    };
    const handlePurposeChange = (e) => {
        setSelectedPurpose(e.target.value);
    };
    const handleFromDateChange = (e) => {
        setFromDate(e.target.value);
    };
    const handleToDateChange = (e) => {
        setToDate(e.target.value);
    };
    const handlePayTermChange = (e) => {
        setSelectedPayTerm(e.target.value);
    };
    const handleLogout = () => {
        ['token', 'session_id', 'user_email', 'userDetails'].forEach(k => localStorage.removeItem(k));
        router.push("/");
    };
    const [isOpen, setIsOpen] = useState(false);

    const toggleSidebar = () => {
        setIsOpen(prev => !prev);
    };

    const handleComplexSummary = (dept) => {
        const userData = { id: dept };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/Finances/GetSummary?${queryParams}`);
    };

    const handleMadarsaPhaseISummary = (dept) => {
        const userData = { id: dept };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/Finances/GetSummary?${queryParams}`);
    };

    const handleFikreakhiratSummary = (dept) => {
        const userData = { id: dept };
        const queryParams = new URLSearchParams(userData).toString(); // Convert object to query string
        router.push(`/Finances/GetSummary?${queryParams}`);
    };

    const getAmountNumber = (value) => {
        const amount = parseFloat(String(value || '0').replace(/,/g, ''));
        return Number.isNaN(amount) ? 0 : amount;
    };

    const filteredRecords = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();
        const records = [...students].reverse();

        const searchedRecords = query ? records.filter((student) => {
            const searchableText = [
                student.receipt_no,
                student.book_no,
                student.Pay_mode,
                student.slip_method,
                student.sliper_name,
                student.sliper_amount,
                student.amount_purpose,
                student.amount_term,
                student.transac_method,
                student.signature,
            ].join(' ').toLowerCase();

            return searchableText.includes(query);
        }) : records;

        const sortedRecords = [...searchedRecords].sort((a, b) => {
            const direction = sortConfig.direction === 'asc' ? 1 : -1;

            if (sortConfig.key === 'sliper_amount') {
                return (getAmountNumber(a.sliper_amount) - getAmountNumber(b.sliper_amount)) * direction;
            }

            if (sortConfig.key === 'slip_date') {
                return (new Date(a.slip_date || 0) - new Date(b.slip_date || 0)) * direction;
            }

            return String(a[sortConfig.key] || '').localeCompare(String(b[sortConfig.key] || '')) * direction;
        });

        return sortedRecords;
    }, [students, searchTerm, sortConfig]);

    const totalPages = Math.max(1, Math.ceil(filteredRecords.length / recordsPerPage));
    const pageStart = filteredRecords.length === 0 ? 0 : (currentPage - 1) * recordsPerPage + 1;
    const pageEnd = Math.min(currentPage * recordsPerPage, filteredRecords.length);
    const visibleRecords = filteredRecords.slice((currentPage - 1) * recordsPerPage, currentPage * recordsPerPage);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, selectedMethod, selectedDept, selectedPayTerm, selectedYear, selectedBank, selectedPurpose, fromDate, toDate]);

    useEffect(() => {
        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const handleSort = (key) => {
        setSortConfig((current) => ({
            key,
            direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
        }));
    };

    const getSortLabel = (key) => {
        if (sortConfig.key !== key) {
            return '';
        }

        return sortConfig.direction === 'asc' ? ' ↑' : ' ↓';
    };

    const handleExportCSV = () => {
        const headers = ['Receipt No.', 'Book No.', 'C/D', 'Slip Method', 'Date', 'Full Name', 'Amount', 'Amount Purpose', 'Amount Term', 'Payment Method', 'Receiver'];
        const rows = filteredRecords.map((student) => [
            student.receipt_no,
            student.book_no,
            student.Pay_mode,
            student.slip_method,
            student.slip_date ? new Date(student.slip_date).toLocaleDateString('en-GB') : '-',
            student.sliper_name,
            student.sliper_amount,
            student.amount_purpose,
            student.amount_term,
            student.transac_method,
            student.signature,
        ]);

        const csv = [headers, ...rows]
            .map((row) => row.map((cell) => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))
            .join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = 'finance-records.csv';
        link.click();
        URL.revokeObjectURL(link.href);
    };

    return (
        <SessionGuard
            userRoll={ShowFinPageTo}
        >
            {popupVisible && (
                <div className={styles.popupOverlay}>
                    <div className={`${styles.popupBox} ${popupType === 'error' ? styles.errorBox : styles.successBox}`}>
                        {popupType === 'success' && <div className={styles.icon}>Done</div>}
                        {popupType === 'error' && <div className={styles.icon}>Error</div>}
                        <p>{popupMessage}</p>
                    </div>
                </div>
            )}

            {deleteTarget && (
                <div className={styles.modalOverlay} role="dialog" aria-modal="true" aria-labelledby="delete-title">
                    <div className={styles.confirmModal}>
                        <h2 id="delete-title">Delete finance record?</h2>
                        <p>
                            Receipt {deleteTarget.receipt_no} for {deleteTarget.sliper_name} will be removed from the finance records.
                        </p>
                        <div className={styles.modalActions}>
                            <button type="button" className={styles.secondaryButton} onClick={() => setDeleteTarget(null)}>
                                Cancel
                            </button>
                            <button type="button" className={styles.dangerButton} onClick={confirmDelete}>
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className={styles.container}>

                <aside className={`${styles.sidebar} ${!isOpen ? styles.closed : ''}`}>
                    <div className={styles.brandPanel}>
                        <div className={styles.brandMark}>JA</div>
                        <div>
                            <p className={styles.brandName}>Jamia Ali Madarsa</p>
                            <h2 className={styles.sidebarTitle}>Finance Dashboard</h2>
                        </div>
                    </div>
                    <ul>
                        <li>
                            <button
                                onClick={() => handleAddNewStudent()}
                                className={styles.sidebarLink1}
                            >
                                <span className={styles.navIcon}>+</span>
                                <span>Create New Slip</span>
                            </button>
                        </li>
                        <li>
                            <button type="button" onClick={() => handleComplexSummary('Complex Jamia Ali')} className={styles.sidebarLink}>
                                <span className={styles.navIcon}>C</span>
                                <span>Complex Summary</span>
                            </button>
                        </li>
                        <li>
                            <button type="button" onClick={() => handleMadarsaPhaseISummary('Madarsa Jamia Ali')} className={styles.sidebarLink}>
                                <span className={styles.navIcon}>M</span>
                                <span>Madrasa Phase I Summary</span>
                            </button>
                        </li>
                        <li>
                            <button type="button" onClick={() => handleFikreakhiratSummary('Fikreakhirat Welfare')} className={styles.sidebarLink}>
                                <span className={styles.navIcon}>F</span>
                                <span>Fikreakhirat Summary</span>
                            </button>
                        </li>
                        <li>
                            <button type="button" onClick={() => router.push('/Finances/Ledger')} className={styles.sidebarLink}>
                                <span className={styles.navIcon}>L</span>
                                <span>Finance Ledger &amp; Reports</span>
                            </button>
                        </li>
                        <li>
                            <button type="button" onClick={handleLogout} className={`${styles.sidebarLink} ${styles.logoutLink}`}>
                                <span className={styles.navIcon}>L</span>
                                <span>Logout</span>
                            </button>
                        </li>
                    </ul>
                </aside>

                {/* Toggle Button */}
                <button
                    className={`${styles.toggleBtn} ${!isOpen ? styles.toggleClosed : ''}`}
                    onClick={toggleSidebar}
                >
                    <span></span>
                    <span></span>
                    <span></span>
                </button>


                <div className={`${styles.mainContent} ${!isOpen ? styles.expanded : ''}`}>
                    <header className={styles.pageHeader}>
                        <div className={styles.headerCopy}>
                            <p className={styles.eyebrow}>Jamia Ali Madarsa</p>
                            <h1>Finance Dashboard</h1>
                            <p>Manage income, expenses, receipts, and payment records</p>
                            <p style={{ fontSize: '0.8rem', marginTop: 4 }}>
                                Balance cards: {cardSource === 'ledger' ? 'posted ledger (PKR)' : 'sum of slips'}
                            </p>
                        </div>
                        <div className={styles.headerTools}>
                            <button className={styles.primaryButton} onClick={handleAddNewStudent}>
                                Create New Slip
                            </button>
                            <input
                                className={styles.headerSearch}
                                type="search"
                                placeholder="Search receipt, name, amount..."
                                value={searchTerm}
                                onChange={(event) => setSearchTerm(event.target.value)}
                            />
                          
                            <div className={styles.adminProfile} aria-label="Admin profile">
                                <span>{userRoll}</span>
                                <div className={styles.avatar}>A</div>
                            </div>
                        </div>
                    </header>

                    <div className={styles.cardsContainerTop}>
                        <div
                            className={styles.cardTop}
                            style={{
                                width: '100%',
                                backgroundColor: '#b63e31ff',
                            }}
                        >
                            <div
                                className={styles.cardContentTop}
                                style={{ color: 'white', padding: '0px', backgroundColor: '#851a0eff', padding: '5px' }}
                            >
                                <h3>Complex Jamia Ali </h3>
                            </div>

                            <div style={{ padding: '10px' }}>

                                <div
                                    style={{
                                        borderTop: '2px solid #ddd',
                                        display: 'flex',
                                        color: 'white',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',  // Distribute space evenly between items
                                        // backgroundColor: 'yellow',
                                        width: '100%'  // Ensure the parent div takes up full width
                                    }}
                                >
                                    <div style={{ flex: 1, textAlign: 'center', borderRight: '2px solid #ddd', }}>
                                        <h5>Grand Total</h5>
                                    </div>
                                    <div style={{ flex: 1, borderRight: '2px solid #ddd', }}>
                                        <h5>Faysal</h5>
                                    </div>
                                    <div style={{ flex: 1, borderRight: '2px solid #ddd', }}>
                                        <h5>Meezan</h5>
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <h5>Cash</h5>
                                    </div>
                                </div>

                                <div
                                    style={{
                                        borderTop: '2px solid #ddd',
                                        borderBottom: '2px solid #ddd',
                                        display: 'flex',
                                        color: 'white',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',  // Distribute space evenly between items
                                        // backgroundColor: 'yellow',
                                        width: '100%'  // Ensure the parent div takes up full width
                                    }}
                                >
                                    <div style={{ flex: 1, textAlign: 'center', borderRight: '2px solid #ddd', }}>
                                        <h4>{complexJamiaAliTotal.Grand}</h4>
                                    </div>
                                    <div style={{ flex: 1, borderRight: '2px solid #ddd', }}>
                                        <h4>{complexJamiaAliTotal.Faysal}</h4>
                                    </div>
                                    <div style={{ flex: 1, borderRight: '2px solid #ddd', }}>
                                        <h4>{complexJamiaAliTotal.Meezan}</h4>
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <h4>{complexJamiaAliTotal.Cash}</h4>
                                    </div>
                                </div>


                                {/* <div className={styles.cardContentTop}
                                style={{ display: 'flex', color: 'white', padding: '0px', alignItems: 'center', justifyContent: 'center' }}>

                                <div style={{ width: '50%' }}>
                                    <h2>Grand Total:</h2>
                                </div>

                                <div style={{ width: '50%' }}>
                                    <h2>{complexJamiaAliTotal}</h2>
                                </div>

                            </div> */}

                                {complexJamiaAliTotalSubTotal && selectedDept == 'Complex Jamia Ali' && (selectedPayTerm || selectedPurpose) ?

                                    // A Complex sub head is spending detail only: show just its Total OUT.
                                    <div className={`${styles.subTotalBoxes} ${isSubHead(selectedDept, selectedPurpose) ? styles.outOnly : ''}`} style={{ padding: '10px 10px 0px 10px', }}>


                                        <div
                                            style={{
                                                // borderTop: '2px solid #ddd',
                                                // marginTop: '15px',
                                                // paddingTop: '10px',
                                                display: 'flex',
                                                color: 'white',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                            }}
                                        >
                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'left' }}>{'Total IN'}:</h5>
                                            </div>
                                            <div style={{ width: '60%' }}>
                                                <h5>{selectedPayTerm}</h5>
                                            </div>

                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'right' }}>{complexJamiaAliTotalSubTotal.IN}</h5>
                                            </div>
                                        </div>

                                        <div
                                            style={{
                                                borderTop: '2px solid #ddd',
                                                paddingTop: '5px',
                                                display: 'flex',
                                                color: 'white',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                            }}
                                        >
                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'left' }}>{'Total OUT'}:</h5>
                                            </div>
                                            <div style={{ width: '60%' }}>
                                                <h5>{selectedPayTerm}</h5>
                                            </div>

                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'right' }}>{complexJamiaAliTotalSubTotal.OUT}</h5>
                                            </div>
                                        </div>

                                        <div
                                            style={{
                                                borderTop: '2px solid #ddd',
                                                paddingTop: '5px',
                                                display: 'flex',
                                                color: 'white',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                            }}
                                        >
                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'left' }}>{'CURRENT'}:</h5>
                                            </div>
                                            <div style={{ width: '60%' }}>
                                                <h5>{selectedPayTerm}</h5>
                                            </div>

                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'right' }}>{complexJamiaAliTotalSubTotal.CURRENT}</h5>
                                            </div>
                                        </div>
                                    </div>
                                    : null}
                            </div>
                        </div>

                        {/* Second Card */}
                        <div
                            className={styles.cardTop}
                            style={{
                                width: '100%',
                                backgroundColor: '#e7a030ff',
                            }}
                        >
                            <div
                                className={styles.cardContentTop}
                                style={{ color: 'white', padding: '0px', backgroundColor: '#ac7113ff', padding: '5px' }}
                            >
                                <h3>Madarsa Jamia Ali</h3>
                            </div>

                            <div style={{ padding: '10px' }}>

                                <div
                                    style={{
                                        borderTop: '2px solid #ddd',
                                        display: 'flex',
                                        color: 'white',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',  // Distribute space evenly between items
                                        // backgroundColor: 'yellow',
                                        width: '100%'  // Ensure the parent div takes up full width
                                    }}
                                >
                                    <div style={{ flex: 1, textAlign: 'center', borderRight: '2px solid #ddd', }}>
                                        <h5>Grand Total</h5>
                                    </div>
                                    <div style={{ flex: 1, borderRight: '2px solid #ddd', }}>
                                        <h5>Faysal</h5>
                                    </div>
                                    <div style={{ flex: 1, borderRight: '2px solid #ddd', }}>
                                        <h5>Meezan</h5>
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <h5>Cash</h5>
                                    </div>
                                </div>

                                <div
                                    style={{
                                        borderTop: '2px solid #ddd',
                                        borderBottom: '2px solid #ddd',
                                        display: 'flex',
                                        color: 'white',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',  // Distribute space evenly between items
                                        // backgroundColor: 'yellow',
                                        width: '100%'  // Ensure the parent div takes up full width
                                    }}
                                >
                                    <div style={{ flex: 1, textAlign: 'center', borderRight: '2px solid #ddd', }}>
                                        <h4>{madarsaJamiaAliTotal.Grand}</h4>
                                    </div>
                                    <div style={{ flex: 1, borderRight: '2px solid #ddd', }}>
                                        <h4>{madarsaJamiaAliTotal.Faysal}</h4>
                                    </div>
                                    <div style={{ flex: 1, borderRight: '2px solid #ddd', }}>
                                        <h4>{madarsaJamiaAliTotal.Meezan}</h4>
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <h4>{madarsaJamiaAliTotal.Cash}</h4>
                                    </div>
                                </div>


                                {madarsaJamiaAliSubTotal && selectedDept == 'Madarsa Jamia Ali' && (selectedPayTerm || selectedPurpose) ?

                                    <div className={styles.subTotalBoxes} style={{ padding: '10px 10px 0px 10px', }}>


                                        <div
                                            style={{
                                                // borderTop: '2px solid #ddd',
                                                // marginTop: '15px',
                                                // paddingTop: '10px',
                                                display: 'flex',
                                                color: 'white',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                            }}
                                        >
                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'left' }}>{'Total IN'}:</h5>
                                            </div>
                                            <div style={{ width: '60%' }}>
                                                <h5>{selectedPayTerm}</h5>
                                            </div>

                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'right' }}>{madarsaJamiaAliSubTotal.IN}</h5>
                                            </div>
                                        </div>

                                        <div
                                            style={{
                                                borderTop: '2px solid #ddd',
                                                paddingTop: '5px',
                                                display: 'flex',
                                                color: 'white',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                            }}
                                        >
                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'left' }}>{'Total OUT'}:</h5>
                                            </div>
                                            <div style={{ width: '60%' }}>
                                                <h5>{selectedPayTerm}</h5>
                                            </div>

                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'right' }}>{madarsaJamiaAliSubTotal.OUT}</h5>
                                            </div>
                                        </div>

                                        <div
                                            style={{
                                                borderTop: '2px solid #ddd',
                                                paddingTop: '5px',
                                                display: 'flex',
                                                color: 'white',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                            }}
                                        >
                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'left' }}>{'CURRENT'}:</h5>
                                            </div>
                                            <div style={{ width: '60%' }}>
                                                <h5>{selectedPayTerm}</h5>
                                            </div>

                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'right' }}>{madarsaJamiaAliSubTotal.CURRENT}</h5>
                                            </div>
                                        </div>
                                    </div>
                                    : null}
                            </div>
                        </div>


                        {/* Third Card */}

                        <div
                            className={styles.cardTop}
                            style={{
                                width: '100%',
                                backgroundColor: '#3096dbff',
                            }}
                        >
                            <div
                                className={styles.cardContentTop}
                                style={{ color: 'white', padding: '0px', backgroundColor: '#0e6eaeff', padding: '5px' }}
                            >
                                <h3>Fikreakhirat Welfare</h3>
                            </div>

                            <div style={{ padding: '10px' }}>

                                <div
                                    style={{
                                        borderTop: '2px solid #ddd',
                                        display: 'flex',
                                        color: 'white',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',  // Distribute space evenly between items
                                        // backgroundColor: 'yellow',
                                        width: '100%'  // Ensure the parent div takes up full width
                                    }}
                                >
                                    <div style={{ flex: 1, textAlign: 'center', borderRight: '2px solid #ddd', }}>
                                        <h5>Grand Total</h5>
                                    </div>
                                    <div style={{ flex: 1, borderRight: '2px solid #ddd', }}>
                                        <h5>Faysal</h5>
                                    </div>
                                    <div style={{ flex: 1, borderRight: '2px solid #ddd', }}>
                                        <h5>Meezan</h5>
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <h5>Cash</h5>
                                    </div>
                                </div>

                                <div
                                    style={{
                                        borderTop: '2px solid #ddd',
                                        borderBottom: '2px solid #ddd',
                                        display: 'flex',
                                        color: 'white',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',  // Distribute space evenly between items
                                        // backgroundColor: 'yellow',
                                        width: '100%'  // Ensure the parent div takes up full width
                                    }}
                                >
                                    <div style={{ flex: 1, textAlign: 'center', borderRight: '2px solid #ddd', }}>
                                        <h4>{fikreakhiratTotal.Grand}</h4>
                                        {/* <h4>{fikreakhiratTotal.Grand}</h4> */}
                                    </div>
                                    <div style={{ flex: 1, borderRight: '2px solid #ddd', }}>
                                        <h4>{fikreakhiratTotal.Faysal}</h4>
                                    </div>
                                    <div style={{ flex: 1, borderRight: '2px solid #ddd', }}>
                                        <h4>{fikreakhiratTotal.Meezan}</h4>
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <h4>{fikreakhiratTotal.Cash}</h4>
                                    </div>
                                </div>


                                {fikreakhiratSubTotal && selectedDept == 'Fikreakhirat Welfare' && (selectedPayTerm || selectedPurpose) ?

                                    <div className={styles.subTotalBoxes} style={{ padding: '10px 10px 0px 10px', }}>


                                        <div
                                            style={{
                                                // borderTop: '2px solid #ddd',
                                                // marginTop: '15px',
                                                // paddingTop: '10px',
                                                display: 'flex',
                                                color: 'white',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                            }}
                                        >
                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'left' }}>{'Total IN'}:</h5>
                                            </div>
                                            <div style={{ width: '60%' }}>
                                                <h5>{selectedPayTerm}</h5>
                                            </div>

                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'right' }}>{fikreakhiratSubTotal.IN}</h5>
                                            </div>
                                        </div>

                                        <div
                                            style={{
                                                borderTop: '2px solid #ddd',
                                                paddingTop: '5px',
                                                display: 'flex',
                                                color: 'white',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                            }}
                                        >
                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'left' }}>{'Total OUT'}:</h5>
                                            </div>
                                            <div style={{ width: '60%' }}>
                                                <h5>{selectedPayTerm}</h5>
                                            </div>

                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'right' }}>{fikreakhiratSubTotal.OUT}</h5>
                                            </div>
                                        </div>

                                        <div
                                            style={{
                                                borderTop: '2px solid #ddd',
                                                paddingTop: '5px',
                                                display: 'flex',
                                                color: 'white',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                            }}
                                        >
                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'left' }}>{'CURRENT'}:</h5>
                                            </div>
                                            <div style={{ width: '60%' }}>
                                                <h5>{selectedPayTerm}</h5>
                                            </div>

                                            <div style={{ flex: 1, }}>
                                                <h5 style={{ textAlign: 'right' }}>{fikreakhiratSubTotal.CURRENT}</h5>
                                            </div>
                                        </div>
                                    </div>
                                    : null}
                            </div>
                        </div>

                    </div>


                    <div className={styles.formGrid}>



                        <select
                            className={styles.dropdown}
                            aria-label="Select C/D"
                            value={selectedMethod}
                            onChange={handleMethodChange}
                        >
                            <option value="">Select C/D</option>
                            <option value="IN">IN</option>
                            <option value="OUT">OUT</option>
                        </select>
                        <select
                            className={styles.dropdown}
                            aria-label="Select department"
                            value={selectedDept}
                            onChange={handleDeptChange}
                        >
                            <option value="">Select Dept</option>
                            <option value="Complex Jamia Ali">Complex Jamia Ali</option>
                            <option value="Madarsa Jamia Ali">Madarsa Jamia Ali</option>
                            <option value="Fikreakhirat Welfare">Fikreakhirat Welfare</option>
                        </select>


                        <select
                            className={styles.dropdown}
                            name="std_resident"
                            aria-label="Select pay term"
                            value={selectedPayTerm}
                            onChange={handlePayTermChange}
                        >
                            <option value="">Select Pay Term</option>
                            {selectedDept && payTermArray[selectedDept].map((term) => (
                                <option key={term.value} value={term.value}>
                                    {term.label}
                                </option>
                            ))}
                        </select>

                        <select
                            className={styles.dropdown}
                            aria-label="Select purpose"
                            value={selectedPurpose}
                            onChange={handlePurposeChange}
                        >
                            <option value="">Select Purpose</option>
                            {/* Super heads first, each followed by its sub heads, then the other heads.
                                A super head shows all its sub heads; picking a sub head narrows to it. */}
                            {selectedDept && topLevelOptions(selectedDept, AmountPurposeArray[selectedDept])
                                .map((term, i) => ({ term, i, subs: subHeadsOf(selectedDept, term.value) }))
                                .sort((a, b) => (b.subs.length > 0) - (a.subs.length > 0) || a.i - b.i)
                                .flatMap(({ term, subs }) => {
                                return [
                                    <option key={term.value} value={term.value}>
                                        {subs.length ? `${term.label} (Super Head)` : term.label}
                                    </option>,
                                    ...subs.map((sub) => (
                                        <option key={sub} value={sub}>{`   ↳ ${sub}`}</option>
                                    )),
                                ];
                            })}
                        </select>

                        <select
                            className={styles.dropdown}
                            aria-label="Select bank"
                            value={selectedBank}
                            onChange={handleBankChange}
                        >
                            <option value="">Select Bank</option>
                            <option value="FK Faysal Account (1482)">Faysal Account (1482)</option>
                            <option value="Meezan Account (4157)">Meezan Account (4157)</option>
                            <option value="Cash">Cash</option>
                            <option value="Cheque">Cheque</option>
                        </select>


                        <select
                            className={styles.dropdown}
                            aria-label="Select year"
                            value={selectedYear}
                            onChange={handleYearChange}
                        >
                            <option value="">Select Year</option>
                            {['2021', '2022', '2023', '2024', '2025', '2026'].map((year) => (
                                <option key={year} value={year}>{year}</option>
                            ))}
                        </select>

                        <div className={styles.dateRangeField}>
                            <input
                                type="date"
                                className={styles.dropdown}
                                aria-label="From date"
                                title="From date"
                                value={fromDate}
                                max={toDate || undefined}
                                onChange={handleFromDateChange}
                            />
                            <input
                                type="date"
                                className={styles.dropdown}
                                aria-label="To date"
                                title="To date"
                                value={toDate}
                                min={fromDate || undefined}
                                onChange={handleToDateChange}
                            />
                        </div>

                        <div>

                            {/* <button className={styles.searchButton} onClick={handleSearch}>
                            Search
                        </button> */}
                            <button
                                className={styles.ClearButton}
                                onClick={clearFilters}>
                                Clear All
                            </button>
                        </div>
                    </div>


                    {
                        loading ?

                            <div className={styles.loader}>
                                <img
                                    src="/portal/1203.gif"
                                    // src="https://miro.medium.com/v2/resize:fit:1400/0*4Gzjgh9Y7Gu8KEtZ.gif"
                                    alt="Loading..."
                                    style={{ width: '50%', height: '50%' }} // Adjust size as needed
                                />
                            </div>
                            :

                            <section className={styles.recordsSection}>
                                <div className={styles.recordsHeader}>
                                <div>
                                    <h2>Finance Records</h2>
                                    <p>Showing {pageStart}-{pageEnd} of {filteredRecords.length} records</p>
                                </div>
                                <div className={styles.recordActions}>
                                    <button type="button" onClick={handleExportCSV}>Export Excel</button>
                                    <button type="button" onClick={() => window.print()}>Print</button>
                                </div>
                            </div>

                                <table className={styles.table}>
                                    <thead>
                                        <tr>
                                            <th>
                                                <button type="button" className={styles.sortButton} onClick={() => handleSort('receipt_no')}>
                                                    Receipt No.{getSortLabel('receipt_no')}
                                                </button>
                                            </th>
                                            <th>Book No.</th>
                                            <th>C/D</th>
                                            <th>Slip Method</th>
                                            <th>
                                                <button type="button" className={styles.sortButton} onClick={() => handleSort('slip_date')}>
                                                    Date{getSortLabel('slip_date')}
                                                </button>
                                            </th>
                                            <th>
                                                <button type="button" className={styles.sortButton} onClick={() => handleSort('sliper_name')}>
                                                    Full Name{getSortLabel('sliper_name')}
                                                </button>
                                            </th>
                                            {/* <th>Phone Number</th> */}
                                            <th>
                                                <button type="button" className={styles.sortButton} onClick={() => handleSort('sliper_amount')}>
                                                    Amount{getSortLabel('sliper_amount')}
                                                </button>
                                            </th>
                                            <th>Amount Purpose</th>
                                            <th>Amount Term</th>
                                            <th>Payment Method</th>
                                            <th>Receiver</th>
                                            {/* <th>View</th> */}
                                            <th>Edit</th>
                                            {/* <th>View</th> */}
                                            <th>Delete</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {visibleRecords.length === 0 ? (
                                            <tr>
                                                <td colSpan="13" style={{ textAlign: 'center' }}>No data found</td>
                                            </tr>
                                        ) : (
                                            visibleRecords.map((student) => (
                                                <tr key={student.id}>
                                                    <td style={{ fontWeight: "bold" }}>{`#${student.receipt_no}`}</td>
                                                    <td>{student.book_no}</td>
                                                    <td><span className={`${styles.statusBadge} ${student.Pay_mode === 'OUT' ? styles.outBadge : styles.inBadge}`}>{student.Pay_mode}</span></td>
                                                    <td>{student.slip_method}</td>
                                                    <td>{student.slip_date ? new Date(student.slip_date).toLocaleDateString('en-GB') : '-'}</td>
                                                   <td style={{ fontWeight: "bold" }}>{student.sliper_name}</td>
                                                    <td>{student.sliper_amount}</td>
                                                    <td><span className={styles.purposeBadge}>{student.amount_purpose}</span></td>
                                                    <td>{student.amount_term}</td>
                                                    <td><span className={styles.paymentBadge}>{student.transac_method}</span></td>
                                                    <td>{student.signature}</td>
                                                    <td>
                                                        <button
                                                            className={`${styles.rowAction} ${styles.editAction}`}
                                                            onClick={() => handleEdit(student)}
                                                            title="Edit"
                                                        >
                                                            Edit
                                                        </button>
                                                    </td>
                                                    <td>
                                                        <button
                                                            className={`${styles.rowAction} ${styles.deleteAction}`}
                                                            onClick={() => handleDelete(student)}
                                                            title="Delete"
                                                        >
                                                            Delete
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>

                                </table>

                                <div className={styles.mobileRecords}>
                                    {visibleRecords.length === 0 ? (
                                        <div className={styles.emptyState}>No finance records found</div>
                                    ) : (
                                        visibleRecords.map((student) => (
                                            <article className={styles.mobileRecordCard} key={`mobile-${student.id}`}>
                                                <div className={styles.mobileRecordTop}>
                                                    <div>
                                                        <span>Receipt No.</span>
                                                        <strong>{student.receipt_no}</strong>
                                                    </div>
                                                    <span className={`${styles.statusBadge} ${student.Pay_mode === 'OUT' ? styles.outBadge : styles.inBadge}`}>{student.Pay_mode}</span>
                                                </div>
                                                <h3>{student.sliper_name}</h3>
                                                <dl>
                                                    <div>
                                                        <dt>Date</dt>
                                                        <dd>{student.slip_date ? new Date(student.slip_date).toLocaleDateString('en-GB') : '-'}</dd>
                                                    </div>
                                                    <div>
                                                        <dt>Amount</dt>
                                                        <dd>{student.sliper_amount}</dd>
                                                    </div>
                                                    <div>
                                                        <dt>Payment</dt>
                                                        <dd>{student.transac_method}</dd>
                                                    </div>
                                                    <div>
                                                        <dt>Purpose</dt>
                                                        <dd>{student.amount_purpose}</dd>
                                                    </div>
                                                    <div>
                                                        <dt>Receiver</dt>
                                                        <dd>{student.signature}</dd>
                                                    </div>
                                                </dl>
                                                <div className={styles.mobileActions}>
                                                    <button type="button" className={`${styles.rowAction} ${styles.editAction}`} onClick={() => handleEdit(student)}>
                                                        Edit
                                                    </button>
                                                    <button type="button" className={`${styles.rowAction} ${styles.deleteAction}`} onClick={() => handleDelete(student)}>
                                                        Delete
                                                    </button>
                                                </div>
                                            </article>
                                        ))
                                    )}
                                </div>

                                <div className={styles.pagination}>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                                        disabled={currentPage === 1}
                                    >
                                        Previous
                                    </button>
                                    <span>Page {currentPage} of {totalPages}</span>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                                        disabled={currentPage === totalPages}
                                    >
                                        Next
                                    </button>
                                </div>
                            </section>
                    }
                </div>
            </div>
        </SessionGuard>
    );
}
