'use client';
import { useState, useEffect } from 'react';
import styles from './Finances.module.css';
import { useRouter } from 'next/navigation';
import SessionGuard from '../components/SessionGuard';
import { ShowFinPageTo } from '../utils/constants' 
// import {decryptValue} from '../components/encryption';

export default function Finances() {
    const router = useRouter();

    const [students, setStudents] = useState([]);
    const [popupVisible, setPopupVisible] = useState(false);
    const [popupMessage, setPopupMessage] = useState('');
    const [popupType, setPopupType] = useState('success'); // 'success' | 'error'

    const [selectedMethod, setSelectedMethod] = useState('');
    const [selectedDept, setSelectedDept] = useState('');
    const [selectedYear, setSelectedYear] = useState('');
    const [selectedPayTerm, setSelectedPayTerm] = useState('');
    const [selectedBank, setSelectedBank] = useState('');
    const [selectedPurpose, setSelectedPurpose] = useState('');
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
            { value: "Fitrah/Fidyah - فطرہ/فدیہ", label: "Fitrah/Fidyah - فطرہ/فدیہ" },
            { value: "Jamia Ali / مدرسہ اخراجات", label: "Jamia Ali / مدرسہ اخراجات" },
            { value: "Salaries / تنخواہیں", label: "Salaries / تنخواہیں" },
            { value: "Sadqa Bakra /بکرا صدقہ", label: "Sadqa Bakra /بکرا صدقہ" },
            { value: "Qurbani khalin / قربانی کی کھالیں", label: "Qurbani khalin / قربانی کی کھالیں" },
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

    }, [selectedMethod, selectedDept, selectedPayTerm, selectedYear, selectedBank, selectedPurpose]);

    useEffect(() => {
        // initial load (all students)
        // fetchFiltered();
        fetchData()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fetchData = async () => {
        try {
            const data = await fetch(`api/finance/slips`)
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

        } catch (error) {
            console.log(error)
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
            console.log('selectedDept--->', selectedDept)
            console.log("params.toString()--->", params.toString())
            setLoading(true);
            const res = await fetch(`api/finance/slips?${params.toString()}`);
            const json = await res.json();
            console.log('json.data-->', json.data)
            setStudents(json.data ?? []);

            const complexJamiaAliEntries = json.data.filter(entry => entry.slip_method === 'Complex Jamia Ali');
            const madarsaJamiaAliEntries = json.data.filter(entry => entry.slip_method === 'Madarsa Jamia Ali');
            const fikreakhiratEntries = json.data.filter(entry => entry.slip_method === 'Fikreakhirat Welfare');
            console.log("complexJamiaAliEntries---->", complexJamiaAliEntries)
            if (selectedDept == 'Complex Jamia Ali' && complexJamiaAliEntries && selectedPayTerm) {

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
            else if (selectedDept == 'Madarsa Jamia Ali' && madarsaJamiaAliEntries && selectedPayTerm) {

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
            else if (selectedDept == 'Fikreakhirat Welfare' && fikreakhiratEntries && selectedPayTerm) {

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

        // Trigger fetch with the cleared filters
        setTimeout(async () => {
            try {
                const data = await fetch(`api/finance/slips`)
                const response = await data.json()
                setStudents(response.data)
                console.log("response--->", response)

            } catch (error) {
                console.log(error)
            }
        }, 100);
    };

    const handleDelete = async (student) => {
        console.log("student---->", student)

        if (!confirm(`Are you sure you want to delete receipt Id: ${student?.receipt_no} , ${student?.sliper_name} ?`)) {
            return; // user cancelled
        }

        try {
            const response = await fetch('api/finance/slips', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: student.id }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`HTTP error! status: ${response.status}, message: ${errorText}`);
            }

            const result = await response.json();

            if (result.success) {
                setPopupMessage(`Successfully Deleted Receipt ID ${student.receipt_no}`);
                setPopupType('success');
                setPopupVisible(true);

                setTimeout(() => {
                    setPopupVisible(false);
                    window.location.reload();  // Reload page after successful deletion
                }, 2000);
            } else {
                alert(`Failed to delete student: ${result.error}`);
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
    const handlePayTermChange = (e) => {
        setSelectedPayTerm(e.target.value);
    };
    const handleLogout = () => {
        localStorage.clear();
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

    return (
        <SessionGuard
            userRoll={ShowFinPageTo}
        >
            {popupVisible && (
                <div className={styles.popupOverlay}>
                    <div className={`${styles.popupBox} ${popupType === 'error' ? styles.errorBox : styles.successBox}`}>
                        {popupType === 'success' && <div className={styles.icon}>✅</div>}
                        {popupType === 'error' && <div className={styles.icon}>❌</div>}
                        <p>{popupMessage}</p>
                    </div>
                </div>
            )}

            <div className={styles.container}>

                <div className={`${styles.sidebar} ${!isOpen ? styles.closed : ''}`}>
                    <h2 className={styles.sidebarTitle}>Finance Dashboard</h2>
                    <ul>
                        {/* <li>
                            <button
                                style={{ backgroundColor: '#1d1f26' }}
                                className={styles.sidebarLink}
                                onClick={() => handleComplexSummary('Complex Jamia Ali')}
                            >
                                Complex Summary
                            </button>
                        </li> */}

                        <li>
                            <button
                                onClick={() => handleAddNewStudent()}
                                className={styles.sidebarLink1}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-evenly',
                                    width: '100%'
                                }}
                            >
                                <p style={{ fontSize: '18px', color: 'black' }}>✚</p>
                                <p style={{ color: 'black' }}>Create New Slip</p>
                            </button>
                        </li>



                        <li>
                            <a onClick={() => handleComplexSummary('Complex Jamia Ali')} className={styles.sidebarLink}>Complex Summary</a>
                        </li>

                        {/* <li>
                            <button
                                style={{ backgroundColor: '#1d1f26' }}
                                className={styles.sidebarLink}
                                onClick={() => handleMadarsaPhaseISummary('Madarsa Jamia Ali')}
                            >
                                Madarsa Phase I Summary
                            </button>
                        </li> */}

                        <li>
                            <a onClick={() => handleMadarsaPhaseISummary('Madarsa Jamia Ali')} className={styles.sidebarLink}>Madarsa Phase I Summary</a>
                        </li>

                        {/* <li>
                            <button
                                style={{ backgroundColor: '#1d1f26' }}
                                className={styles.sidebarLink}
                                onClick={() => handleFikreakhiratSummary('Fikreakhirat Welfare')}
                            >
                                Fikreakhirat Summary
                            </button>
                        </li> */}

                        <li>
                            <a onClick={() => handleFikreakhiratSummary('Fikreakhirat Welfare')} className={styles.sidebarLink}> Fikreakhirat Summary</a>
                        </li>
                        <li>
                            <a href="#" onClick={handleLogout} className={styles.sidebarLink}>Logout</a>
                        </li>
                    </ul>
                </div>

                {/* Toggle Button */}
                <button
                    className={`${styles.toggleBtn} ${!isOpen ? styles.toggleClosed : ''}`}
                    onClick={toggleSidebar}
                >
                    {isOpen ? '❮' : '❯'}
                </button>


                <div className={`${styles.mainContent} ${!isOpen ? styles.expanded : ''}`}>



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

                                {complexJamiaAliTotalSubTotal && selectedDept == 'Complex Jamia Ali' && selectedPayTerm ?

                                    <div style={{ padding: '10px 10px 0px 10px', }}>


                                        <div
                                            style={{
                                                // borderTop: '2px solid #ddd',
                                                marginTop: '15px',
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


                                {madarsaJamiaAliSubTotal && selectedDept == 'Madarsa Jamia Ali' && selectedPayTerm ?

                                    <div style={{ padding: '10px 10px 0px 10px', }}>


                                        <div
                                            style={{
                                                // borderTop: '2px solid #ddd',
                                                marginTop: '15px',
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


                                {fikreakhiratSubTotal && selectedDept == 'Fikreakhirat Welfare' && selectedPayTerm ?

                                    <div style={{ padding: '10px 10px 0px 10px', }}>


                                        <div
                                            style={{
                                                // borderTop: '2px solid #ddd',
                                                marginTop: '15px',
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
                            value={selectedMethod}
                            onChange={handleMethodChange}
                        >
                            <option value="">Select C/D</option>
                            <option value="IN">IN</option>
                            <option value="OUT">OUT</option>
                        </select>
                        <select
                            className={styles.dropdown}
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
                            value={selectedPurpose}
                            onChange={handlePurposeChange}
                        >
                            <option value="">Select Purpose</option>
                            {selectedDept && AmountPurposeArray[selectedDept].map((term) => (
                                <option key={term.value} value={term.value}>
                                    {term.label}
                                </option>
                            ))}
                        </select>

                        <select
                            className={styles.dropdown}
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
                            value={selectedYear}
                            onChange={handleYearChange}
                        >
                            <option value="">Select Year</option>
                            {['2021', '2022', '2023', '2024', '2025', '2026'].map((year) => (
                                <option key={year} value={year}>{year}</option>
                            ))}
                        </select>


                        <dev>

                            {/* <button className={styles.searchButton} onClick={handleSearch}>
                            Search
                        </button> */}
                            <button
                                className={styles.ClearButton}
                                onClick={clearFilters}>
                                Clear All
                            </button>
                        </dev>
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

                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Receipt No.</th>
                                        <th>Book No.</th>
                                        <th>C/D</th>
                                        <th>Slip Method</th>
                                        <th>Date</th>
                                        <th>Full Name</th>
                                        {/* <th>Phone Number</th> */}
                                        <th>Amount</th>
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
                                    {students.length === 0 ? (
                                        <tr>
                                            <td colSpan="11" style={{ textAlign: 'center' }}>No data found</td>
                                        </tr>
                                    ) : (
                                        [...students] // Create a shallow copy of the students array
                                            .reverse() // Reverse the copy of the array
                                            .map((student) => (
                                                <tr key={student.id}>
                                                    <td>{student.receipt_no}</td>
                                                    <td>{student.book_no}</td>
                                                    <td>{student.Pay_mode}</td>
                                                    <td>{student.slip_method}</td>
                                                    <td>{student.slip_date ? new Date(student.slip_date).toLocaleDateString('en-GB') : '-'}</td>
                                                    <td>{student.sliper_name}</td>
                                                    <td>{student.sliper_amount}</td>
                                                    <td>{student.amount_purpose}</td>
                                                    <td>{student.amount_term}</td>
                                                    <td>{student.transac_method}</td>
                                                    <td>{student.signature}</td>
                                                    <td>
                                                        <button
                                                            onClick={() => handleEdit(student)}
                                                            title="Edit"
                                                            style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 20 }}
                                                        >
                                                            ✏️
                                                        </button>
                                                    </td>
                                                    <td>
                                                        <button
                                                            onClick={() => handleDelete(student)}
                                                            title="Delete"
                                                            style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 20 }}
                                                        >
                                                            🗑️
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                    )}
                                </tbody>

                            </table>
                    }
                </div>
            </div>
        </SessionGuard>
    );
}
