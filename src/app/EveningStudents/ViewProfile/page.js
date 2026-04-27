'use client';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import SessionGuard from '../../components/SessionGuard';
import { ShowEvennPageTo } from '../../utils/constants';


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

  // const classSubjects = {
  //   Oula: [
  //     { name: "subj1", subName: "Arabic Grammar (Sarf and Nahv)" },
  //     { name: "subj2", subName: "Arabic Rhetoric (Bayan, Ma'ani, and Badī')" },
  //     { name: "subj3", subName: "Logic (Mantiq)" },
  //     { name: "subj4", subName: "Islamic Studies (Aqa'id and Fiqh)" },
  //     { name: "subj5", subName: "History (Tarikh)" },
  //     { name: "subj6", subName: "Quranic Exegesis (Tafsir)" },
  //     { name: "subj7", subName: "Principles of Jurisprudence (Usul al-Fiqh)" },
  //     { name: "subj8", subName: "Theology (Ilm al-Kalam)" }
  //   ],
  //   Sania: [
  //     { name: "subj1", subName: "Tafsir" },
  //     { name: "subj2", subName: "Hadith" },
  //     { name: "subj3", subName: "Fiqh" },
  //     { name: "subj4", subName: "Aqa'id" },
  //     { name: "subj5", subName: "Arabic Grammar" }
  //   ],
  //   Salisa: [
  //     { name: "subj1", subName: "Tafsir" },
  //     { name: "subj2", subName: "Hadith" },
  //     { name: "subj3", subName: "Fiqh" },
  //     { name: "subj4", subName: "Aqa'id" },
  //     { name: "subj5", subName: "Arabic Grammar" }
  //   ],
  //   Rabia: [
  //     { name: "subj1", subName: "Tafsir" },
  //     { name: "subj2", subName: "Hadith" },
  //     { name: "subj3", subName: "Fiqh" },
  //     { name: "subj4", subName: "Aqa'id" },
  //     { name: "subj5", subName: "Arabic Grammar" }
  //   ],
  //   Khamisa: [
  //     { name: "subj1", subName: "Tafsir" },
  //     { name: "subj2", subName: "Hadith" },
  //     { name: "subj3", subName: "Fiqh" },
  //     { name: "subj4", subName: "Aqa'id" },
  //     { name: "subj5", subName: "Arabic Grammar" }
  //   ],
  //   Sadisa: [
  //     { name: "subj1", subName: "Tafsir" },
  //     { name: "subj2", subName: "Hadith" },
  //     { name: "subj3", subName: "Fiqh" },
  //     { name: "subj4", subName: "Aqa'id" },
  //     { name: "subj5", subName: "Arabic Grammar" }
  //   ],
  //   Sabia: [
  //     { name: "subj1", subName: "Tafsir" },
  //     { name: "subj2", subName: "Hadith" },
  //     { name: "subj3", subName: "Fiqh" },
  //     { name: "subj4", subName: "Aqa'id" },
  //     { name: "subj5", subName: "Arabic Grammar" }
  //   ],
  //   Dorah: [
  //     { name: "subj1", subName: "Sahih-al-Bukhari" },
  //     { name: "subj2", subName: "Sahih Muslim" },
  //     { name: "subj3", subName: "Sunan Abu Dawood" },
  //     { name: "subj4", subName: "Tirmidhi" },
  //     { name: "subj5", subName: "Nasai" }
  //   ]
  // };


  const classSubjects = {
    Oula: [
      { name: "subj1", subName: "Irshad-us-Sarf", subNameUr: "ارشاد الصرف", totalNum: '100', obtNum: '80' },
      { name: "subj2", subName: "Jamal-ul-Quran", subNameUr: "جمال القرآن", totalNum: '100', obtNum: '80' },
      { name: "subj3", subName: "Tamreen-un-Nahw", subNameUr: "تمرین النحو", totalNum: '100', obtNum: '80' },
      { name: "subj4", subName: "Iqna-ud-Dameer", subNameUr: "اقناع الضمیر", totalNum: '100', obtNum: '80' },
      { name: "subj5", subName: "Tamreen-us-Sarf", subNameUr: "تمرین الصرف", totalNum: '100', obtNum: '80' },
      { name: "subj6", subName: "Al-Fiqh-ul-Muyassar", subNameUr: "الفقہ المیسر", totalNum: '100', obtNum: '80' },
      { name: "subj7", subName: "At-Tariqat-ul-Asriyyah", subNameUr: "الطریقۃ العصریہ", totalNum: '100', obtNum: '80' },

      { name: "subj8", subName: "Irshad-us-Sarf", subNameUr: "ارشاد الصرف", totalNum: '100', obtNum: '80' },
      { name: "subj9", subName: "Jamal-ul-Quran", subNameUr: "جمال القرآن", totalNum: '100', obtNum: '80' },
      { name: "subj10", subName: "Tamreen-un-Nahw", subNameUr: "تمرین النحو", totalNum: '100', obtNum: '80' },
      { name: "subj11", subName: "Iqna-ud-Dameer", subNameUr: "اقناع الضمیر", totalNum: '100', obtNum: '80' },
      { name: "subj12", subName: "Tamreen-us-Sarf", subNameUr: "تمرین الصرف", totalNum: '100', obtNum: '80' },
      { name: "subj13", subName: "Al-Fiqh-ul-Muyassar", subNameUr: "الفقہ المیسر", totalNum: '100', obtNum: '80' },
      { name: "subj14", subName: "At-Tariqat-ul-Asriyyah", subNameUr: "الطریقۃ العصریہ", totalNum: '100', obtNum: '80' },
    ],
    Sania: [
      { name: "subj1", subName: "Tafseer-ul-Quran", subNameUr: "تفسیر القرآن", totalNum: '100', obtNum: '80' },
      { name: "subj2", subName: "Quduri Awwal", subNameUr: "قدوری اول", totalNum: '100', obtNum: '80' },
      { name: "subj3", subName: "Fawaid-e-Makkiyah / Tajweed / Imla / Khushkhatti", subNameUr: "فوائد مکیہ / تجوید / املا / خوشخطی", totalNum: '100', obtNum: '80' },
      { name: "subj4", subName: "Ilm-us-Sighah", subNameUr: "علم الصیغہ", totalNum: '100', obtNum: '80' },
      { name: "subj5", subName: "Hidayat-un-Nahw", subNameUr: "ھدایۃ النحو", totalNum: '100', obtNum: '80' },
      { name: "subj6", subName: "Taisir-ul-Mantiq", subNameUr: "تیسیر المنطق", totalNum: '100', obtNum: '80' },
      { name: "subj7", subName: "Al-Qiraat-ur-Rashidah / Muallim-ul-Insha", subNameUr: "لقراءۃ الراشدہ / معلم الانشاء", totalNum: '100', obtNum: '80' },

      { name: "subj8", subName: "Tafseer-ul-Quran", subNameUr: "تفسیر القرآن", totalNum: '100', obtNum: '80' },
      { name: "subj9", subName: "Quduri Awwal", subNameUr: "قدوری اول", totalNum: '100', obtNum: '80' },
      { name: "subj10", subName: "Fawaid-e-Makkiyah / Tajweed / Imla / Khushkhatti", subNameUr: "فوائد مکیہ / تجوید / املا / خوشخطی", totalNum: '100', obtNum: '80' },
      { name: "subj11", subName: "Ilm-us-Sighah", subNameUr: "علم الصیغہ", totalNum: '100', obtNum: '80' },
      { name: "subj12", subName: "Hidayat-un-Nahw", subNameUr: "ھدایۃ النحو", totalNum: '100', obtNum: '80' },
      { name: "subj13", subName: "Taisir-ul-Mantiq", subNameUr: "تیسیر المنطق", totalNum: '100', obtNum: '80' },
      { name: "subj14", subName: "Al-Qiraat-ur-Rashidah / Muallim-ul-Insha", subNameUr: "لقراءۃ الراشدہ / معلم الانشاء", totalNum: '100', obtNum: '80' },
    ],
    Salisa: [
      { name: "subj1", subName: "Kafiya", subNameUr: "کافیہ", totalNum: '100', obtNum: '80' },
      { name: "subj2", subName: "Quduri Sani", subNameUr: "قدوری ثانی", totalNum: '100', obtNum: '80' },
      { name: "subj3", subName: "Usul-ush-Shashi", subNameUr: "اصول الشاشی", totalNum: '100', obtNum: '80' },
      { name: "subj4", subName: "Tafseer-ul-Quran", subNameUr: "تفسیر القرآن", totalNum: '100', obtNum: '80' },
      { name: "subj5", subName: "Nafhat-ul-Arab", subNameUr: "نفحۃ العرب", totalNum: '100', obtNum: '80' },
      { name: "subj6", subName: "Sharh-ut-Tahzeeb", subNameUr: "شرح التہذیب", totalNum: '100', obtNum: '80' },
      { name: "subj7", subName: "Sharh-e-Miat-e-Abd-ur-Rasool", subNameUr: "شرح مائۃ عبد الرسول", totalNum: '100', obtNum: '80' },

      { name: "subj8", subName: "Kafiya", subNameUr: "کافیہ", totalNum: '100', obtNum: '80' },
      { name: "subj9", subName: "Quduri Sani", subNameUr: "قدوری ثانی", totalNum: '100', obtNum: '80' },
      { name: "subj10", subName: "Usul-ush-Shashi", subNameUr: "اصول الشاشی", totalNum: '100', obtNum: '80' },
      { name: "subj11", subName: "Tafseer-ul-Quran", subNameUr: "تفسیر القرآن", totalNum: '100', obtNum: '80' },
      { name: "subj12", subName: "Nafhat-ul-Arab", subNameUr: "نفحۃ العرب", totalNum: '100', obtNum: '80' },
      { name: "subj13", subName: "Sharh-ut-Tahzeeb", subNameUr: "شرح التہذیب", totalNum: '100', obtNum: '80' },
      { name: "subj14", subName: "Sharh-e-Miat-e-Abd-ur-Rasool", subNameUr: "شرح مائۃ عبد الرسول", totalNum: '100', obtNum: '80' }
    ],
    Rabia: [
      { name: "subj1", subName: "Tafseer-ul-Quran", subNameUr: "تفسیر القرآن", totalNum: '100', obtNum: '80' },
      { name: "subj2", subName: "Kanz Jild Sani", subNameUr: "کنز جلد ثانی", totalNum: '100', obtNum: '80' },
      { name: "subj3", subName: "Maqamat", subNameUr: "مقامات", totalNum: '100', obtNum: '80' },
      { name: "subj4", subName: "Qutbi", subNameUr: "قطبی", totalNum: '100', obtNum: '80' },
      { name: "subj5", subName: "Noor-ul-Anwar", subNameUr: "نور الانوار", totalNum: '100', obtNum: '80' },
      { name: "subj6", subName: "Sharh-e-Jami", subNameUr: "شرح جامی", totalNum: '100', obtNum: '80' },
      { name: "subj7", subName: "Kanz Jild Awwal", subNameUr: "کنز جلد اول", totalNum: '100', obtNum: '80' },

      { name: "subj8", subName: "Tafseer-ul-Quran", subNameUr: "تفسیر القرآن", totalNum: '100', obtNum: '80' },
      { name: "subj9", subName: "Kanz Jild Sani", subNameUr: "کنز جلد ثانی", totalNum: '100', obtNum: '80' },
      { name: "subj10", subName: "Maqamat", subNameUr: "مقامات", totalNum: '100', obtNum: '80' },
      { name: "subj11", subName: "Qutbi", subNameUr: "قطبی", totalNum: '100', obtNum: '80' },
      { name: "subj12", subName: "Noor-ul-Anwar", subNameUr: "نور الانوار", totalNum: '100', obtNum: '80' },
      { name: "subj13", subName: "Sharh-e-Jami", subNameUr: "شرح جامی", totalNum: '100', obtNum: '80' },
      { name: "subj14", subName: "Kanz Jild Awwal", subNameUr: "کنز جلد اول", totalNum: '100', obtNum: '80' },
    ],
    Khamisa: [
      { name: "subj1", subName: "Tafseer-ul-Quran", subNameUr: "تفسیر القرآن", totalNum: '100', obtNum: '80' },
      { name: "subj2", subName: "Hidayah Jild Awwal", subNameUr: "الفوز الکبیر / سراجی", totalNum: '100', obtNum: '80' },
      { name: "subj3", subName: "Mukhtasar-ul-Maani Awwal", subNameUr: "مختصر المعانی اول", totalNum: '100', obtNum: '80' },
      { name: "subj4", subName: "Diwan-e-Mutanabbi", subNameUr: "دیوان متنبی", totalNum: '100', obtNum: '80' },
      { name: "subj5", subName: "Mukhtasar-ul-Maani Sani", subNameUr: "مختصر المعانی ثانی", totalNum: '100', obtNum: '80' },
      { name: "subj6", subName: "Mueen-ul-Falsafa", subNameUr: "معین الفلسفہ", totalNum: '100', obtNum: '80' },
      { name: "subj7", subName: "Hasami", subNameUr: "حسامی", totalNum: '100', obtNum: '80' },

      { name: "subj8", subName: "Tafseer-ul-Quran", subNameUr: "تفسیر القرآن", totalNum: '100', obtNum: '80' },
      { name: "subj9", subName: "Hidayah Jild Awwal", subNameUr: "الفوز الکبیر / سراجی", totalNum: '100', obtNum: '80' },
      { name: "subj10", subName: "Mukhtasar-ul-Maani Awwal", subNameUr: "مختصر المعانی اول", totalNum: '100', obtNum: '80' },
      { name: "subj11", subName: "Diwan-e-Mutanabbi", subNameUr: "دیوان متنبی", totalNum: '100', obtNum: '80' },
      { name: "subj12", subName: "Mukhtasar-ul-Maani Sani", subNameUr: "مختصر المعانی ثانی", totalNum: '100', obtNum: '80' },
      { name: "subj13", subName: "Mueen-ul-Falsafa", subNameUr: "معین الفلسفہ", totalNum: '100', obtNum: '80' },
      { name: "subj14", subName: "Hasami", subNameUr: "حسامی", totalNum: '100', obtNum: '80' },
    ],
    Sadisa: [
      { name: "subj1", subName: "Al-Fauz-ul-Kabeer / Siraji", subNameUr: "الفوز الکبیر / سراجی", totalNum: '100', obtNum: '80' },
      { name: "subj2", subName: "Tauzeeh", subNameUr: "توضیح", totalNum: '100', obtNum: '80' },
      { name: "subj3", subName: "Hidayah Jild Sani", subNameUr: "ھدایہ جلد ثانی", totalNum: '100', obtNum: '80' },
      { name: "subj4", subName: "Jalalain Jild Awwal", subNameUr: "جلالین جلد اول", totalNum: '100', obtNum: '80' },
      { name: "subj5", subName: "Jalalain Jild Sani", subNameUr: "جلالین جلد ثانی", totalNum: '100', obtNum: '80' },
      { name: "subj6", subName: "Sharh-ul-Aqaid wa Fahm-e-Falakiyaat", subNameUr: "شرح العقائد و فہم فلکیات", totalNum: '100', obtNum: '80' },
      { name: "subj7", subName: "Diwan-e-Hamasah", subNameUr: "دیوان حماسہ", totalNum: '100', obtNum: '80' },

      { name: "subj8", subName: "Al-Fauz-ul-Kabeer / Siraji", subNameUr: "الفوز الکبیر / سراجی", totalNum: '100', obtNum: '80' },
      { name: "subj9", subName: "Tauzeeh", subNameUr: "توضیح", totalNum: '100', obtNum: '80' },
      { name: "subj10", subName: "Hidayah Jild Sani", subNameUr: "ھدایہ جلد ثانی", totalNum: '100', obtNum: '80' },
      { name: "subj11", subName: "Jalalain Jild Awwal", subNameUr: "جلالین جلد اول", totalNum: '100', obtNum: '80' },
      { name: "subj12", subName: "Jalalain Jild Sani", subNameUr: "جلالین جلد ثانی", totalNum: '100', obtNum: '80' },
      { name: "subj13", subName: "Sharh-ul-Aqaid wa Fahm-e-Falakiyaat", subNameUr: "شرح العقائد و فہم فلکیات", totalNum: '100', obtNum: '80' },
      { name: "subj14", subName: "Diwan-e-Hamasah", subNameUr: "دیوان حماسہ", totalNum: '100', obtNum: '80' },

    ],
    Sabia: [
      { name: "subj1", subName: "Tafseer Baidawi", subNameUr: "تفسیر بیضاوی", totalNum: '100', obtNum: '80' },
      { name: "subj2", subName: "Hidayah Jild Suwwam", subNameUr: "ھدایہ جلد سوم", totalNum: '100', obtNum: '80' },
      { name: "subj3", subName: "Mishkat Jild Duwam", subNameUr: "مشکوۃ جلد دوم", totalNum: '100', obtNum: '80' },
      { name: "subj4", subName: "Al-Tibyan / Aaina-e-Qadiyaniyat", subNameUr: "التبیان / آئینہ قادیانیت", totalNum: '100', obtNum: '80' },
      { name: "subj5", subName: "Nukhbat-ul-Fikr / Taisir Mustalah-ul-Hadith", subNameUr: "نخبۃالفکر / تیسیر مصطلح الحدیث", totalNum: '100', obtNum: '80' },
      { name: "subj6", subName: "Mishkat Jild Awwal", subNameUr: "مشکوۃ جلد اول", totalNum: '100', obtNum: '80' },
      { name: "subj7", subName: "Hidayah Jild Chaharam", subNameUr: "ھدایہ جلد چہارم", totalNum: '100', obtNum: '80' },

      { name: "subj8", subName: "Tafseer Baidawi", subNameUr: "تفسیر بیضاوی", totalNum: '100', obtNum: '80' },
      { name: "subj9", subName: "Hidayah Jild Suwwam", subNameUr: "ھدایہ جلد سوم", totalNum: '100', obtNum: '80' },
      { name: "subj10", subName: "Mishkat Jild Duwam", subNameUr: "مشکوۃ جلد دوم", totalNum: '100', obtNum: '80' },
      { name: "subj11", subName: "Al-Tibyan / Aaina-e-Qadiyaniyat", subNameUr: "التبیان / آئینہ قادیانیت", totalNum: '100', obtNum: '80' },
      { name: "subj12", subName: "Nukhbat-ul-Fikr / Taisir Mustalah-ul-Hadith", subNameUr: "نخبۃالفکر / تیسیر مصطلح الحدیث", totalNum: '100', obtNum: '80' },
      { name: "subj13", subName: "Mishkat Jild Awwal", subNameUr: "مشکوۃ جلد اول", totalNum: '100', obtNum: '80' },
      { name: "subj14", subName: "Hidayah Jild Chaharam", subNameUr: "ھدایہ جلد چہارم", totalNum: '100', obtNum: '80' },

    ],
    Dorah: [
      { name: "subj1", subName: "Bukhari Awwal", subNameUr: "بخاری اول", totalNum: '100', obtNum: '80' },
      { name: "subj2", subName: "Bukhari Sani", subNameUr: "بخاری ثانی", totalNum: '100', obtNum: '80' },
      { name: "subj3", subName: "Tirmizi Awwal", subNameUr: "ترمذی اول", totalNum: '100', obtNum: '80' },
      { name: "subj4", subName: "Tirmizi Sani", subNameUr: "ترمذی ثانی", totalNum: '100', obtNum: '80' },
      { name: "subj5", subName: "Muslim", subNameUr: "مسلم", totalNum: '100', obtNum: '80' },
      { name: "subj6", subName: "Sunan Nasai / Ibn Majah", subNameUr: "سنن نسائی و ابن ماجہ", totalNum: '100', obtNum: '80' },
      { name: "subj7", subName: "Sunan Abu Dawood ", subNameUr: "سنن ابو داؤد", totalNum: '100', obtNum: '80' },
      { name: "subj8", subName: "Tahawi Sharif", subNameUr: "طحاوی شریف", totalNum: '100', obtNum: '80' },

      { name: "subj9", subName: "Bukhari Awwal", subNameUr: "بخاری اول", totalNum: '100', obtNum: '80' },
      { name: "subj10", subName: "Bukhari Sani", subNameUr: "بخاری ثانی", totalNum: '100', obtNum: '80' },
      { name: "subj11", subName: "Tirmizi Awwal", subNameUr: "ترمذی اول", totalNum: '100', obtNum: '80' },
      { name: "subj12", subName: "Tirmizi Sani", subNameUr: "ترمذی ثانی", totalNum: '100', obtNum: '80' },
      { name: "subj13", subName: "Muslim", subNameUr: "مسلم", totalNum: '100', obtNum: '80' },
      { name: "subj14", subName: "Sunan Nasai / Ibn Majah", subNameUr: "سنن نسائی و ابن ماجہ", totalNum: '100', obtNum: '80' },
      { name: "subj15", subName: "Sunan Abu Dawood ", subNameUr: "سنن ابو داؤد", totalNum: '100', obtNum: '80' },
      { name: "subj16", subName: "Tahawi Sharif", subNameUr: "طحاوی شریف", totalNum: '100', obtNum: '80' },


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
        const data = await fetch(`/portal/api/even_stds_table?std_class=${parsed.std_class}&roll_number=${parsed.roll_number}`);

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
    backgroundColor: index % 2 === 0 ? '#ffffff' : '#f9f9f9',
  });

  if (!student) return <p>Loading...</p>;

  const date = new Date();
  const options = { year: 'numeric', month: 'short' };
  const currentMonthYear = date.toLocaleDateString('en-US', options).toUpperCase();

  const yearNames = {
  "Oula": "درجہ اولی",
  "Sania": "درجہ ثانیہ",
  "Salisa": "درجہ ثالثہ",
  "Rabia": "درجہ رابعہ",
  "Khamisa": "درجہ خامسہ",
  "Sadisa": "درجہ سادسہ",
  "Sabia": "درجہ سابعہ",
  "Dorah": "دورہ حدیث"
};

  return (
      <SessionGuard
          userRoll={ShowEvennPageTo}
        >
    <Suspense>
      <div id="marksheet" style={containerStyle}>
        <div >
          <img
            src="/portal/FormTopImg-01.jpg"
            alt="Form Top"
            style={{ width: '100%', height: 'auto' }}
          />

          <div style={{ borderTop: "5px solid #2980b9", marginBottom: 2 }}></div>

          <div style={{ display: 'flex' }}>
            <div style={{ textAlign: 'center', width: '80%', paddingRight: 1, borderRight: 1, borderColor: 'white' }}>
              <h2 style={{ backgroundColor: '#2980b9', color: 'white', padding: '5px 0' }}>Students Report</h2>
            </div>
            <div style={{ textAlign: 'center', width: '20%' }}>
              <h2 style={{ backgroundColor: '#2980b9', color: 'white', padding: '5px 0' }}>{currentMonthYear}</h2>
              {/* <h2 style={{ backgroundColor: '#2980b9', color: 'white', padding: '5px 0' }}>JUN 2025</h2> */}
            </div>
          </div>

          <div style={{ borderBottom: "5px solid #2980b9", marginTop: 2 }}></div>

          <h3 dir="rtl" style={sectionHeader}>طلبہ علم کی تفصیلات:</h3>
          <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start', alignItems: 'center', justifyContent: 'center', flexDirection: 'row-reverse' }}>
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

            <table style={{ ...fancyTableStyle, width: '100%' }}>

              <tbody>
                {[['طالب علم کا نام', student.std_name], ['والد کا نام', student.std_fname], ['عمر',
                  <div style={{ display: 'flex' }}>
                    <div style={{ flex: 1 }} >{'سال - '}</div>
                    <div style={{}}>{student.std_age}</div>

                    {/* {`سال ${student.std_age}`} */}
                  </div>], ['نگران', student.std_tutorname]]
                  .slice(0, 4)
                  .map((row, i) => (
                    <tr key={i} style={getRowStyle(i)}>
                      <td style={{ padding: '6px', textAlign: 'right', }}>{row[1]}</td>  {/* Swap the order */}
                      <td style={{ padding: '6px', textAlign: 'right', }}><p style={{ fontWeight: 'bold', }}> {':' + " " + row[0]}</p></td>   {/* Swap the order */}
                    </tr>
                  ))}
              </tbody>

            </table>


            <table style={{ ...fancyTableStyle, width: '100%' }}>

              <tbody>
                {[['رول نمبر', student.roll_number], ['فون نمبر', student.std_fphone],
                  ['کلاس', yearNames[student.std_class] || student.std_class], // Using yearNames object to get Urdu class name
                 ['رہائشی',
                  student.std_resident === 'Resident' ? 'رہائشی' :
                    student.std_resident === 'Non-Resident' ? 'غیر رہائشی' :
                      'null'
                ], ['Name of Sponsor:', student.std_sponser
                ]].slice(0, 4).map((row, i) => (
                  <tr key={i} style={getRowStyle(i)}>
                    <td style={{ padding: '6px', textAlign: 'right' }}>{row[1]}</td>  {/* Swap the order */}
                    <td style={{ padding: '6px', textAlign: 'right', }}><p style={{ fontWeight: 'bold', }}> {':' + " " + row[0]}</p></td>   {/* Swap the order */}
                  </tr>
                ))}
              </tbody>

            </table>

          </div>


          <div style={{ margin: '10px 0 10px', display: 'flex', width: '100%', justifyContent: 'space-around', flexDirection: 'row-reverse' }}>

            <div style={{ width: '47%' }}>
              {/* table one */}
              <h3 style={{
                textAlign: 'center',
                width: '100%',
                backgroundColor: '#2980b9',
                color: 'white',
                padding: '5px 10px',
                margin: '10px 0 10px',
                // fontWeight: 'bold',
                borderRadius: '6px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                fontSize: '20px',
                fontFamily: 'Jameel',
              }}>سہ ماہی</h3>
              <table style={{ ...fancyTableStyle, borderSpacing: '10px', width: '100%' }}>
                <thead style={{ backgroundColor: ' rgba(156, 190, 245, 0.2)', padding: '50px' }}>
                  <tr>
                    <th style={{ width: '10%', textAlign: 'center', fontSize: '20px', fontFamily: 'Jameel', color: 'black' }}>حاصل شدہ</th>
                    <th style={{ width: '10%', textAlign: 'center', fontSize: '20px', fontFamily: 'Jameel', }}>کل نمبرات</th>
                    <th style={{ padding: '5px', textAlign: 'right', fontSize: '20px', fontFamily: 'Jameel', }}>مضامین</th>
                  </tr>
                </thead>
                <tbody>
                  {classSubjects[student.std_class]?.slice(
                    student.std_class === 'Dorah' ? 0 : 0,
                    student.std_class === 'Dorah' ? 8 : 7
                  ).map((subj, i) => (
                    <tr key={i} style={getRowStyle(i)}>
                      <td style={{ ...cellRightStyle, width: '10%', textAlign: 'center' }}>
                        {studentMarks[subj.name] ??
                          student[subj.name] ??
                          '-'}
                      </td>
                      <td style={{ ...cellRightStyle, width: '10%', textAlign: 'center' }}>
                        {subj.totalNum}
                      </td>
                      <td style={{ padding: '5px 10px 0px 0px', fontSize: '20px', width: '30%', textAlign: 'right', fontFamily: 'Jameel Noori Nastaleeq Kasheeda', }}>
                        {subj.subNameUr + ' ' + '○'}
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ width: '47%' }}>
              {/* table two */}
              {/* <h3 style={{ textAlign: 'center', color:'white',  backgroundColor: '#2980b9', width: '100%' }}>B</h3> */}
              <h3 style={{
                textAlign: 'center',
                width: '100%',
                backgroundColor: '#2980b9',
                color: 'white',
                padding: '5px 10px',
                margin: '10px 0 10px',
                // fontWeight: 'bold',
                borderRadius: '6px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                fontSize: '20px',
                fontFamily: 'Jameel',
              }}>ششمائی ماہی</h3>
              <table style={{ ...fancyTableStyle, borderSpacing: '10px', width: '100%' }}>
                <thead style={{ backgroundColor: ' rgba(156, 190, 245, 0.2)', padding: '50px' }}>
                  <tr>
                    <th style={{ width: '10%', textAlign: 'center', fontSize: '20px', fontFamily: 'Jameel', fontWeight: 'bold', color: 'black' }}>حاصل شدہ</th>
                    <th style={{ width: '10%', textAlign: 'center', fontSize: '20px', fontFamily: 'Jameel', }}>کل نمبرات</th>
                    <th style={{ padding: '5px', textAlign: 'right', fontSize: '20px', fontFamily: 'Jameel', }}>مضامین</th>
                  </tr>
                </thead>
                <tbody>
                  {classSubjects[student.std_class]?.slice(
                    student.std_class === 'Dorah' ? 8 : 7,
                    student.std_class === 'Dorah' ? 16 : 15
                  ).map((subj, i) => (
                    <tr key={i} style={getRowStyle(i)}>
                      <td style={{ ...cellRightStyle, width: '10%', textAlign: 'center', }}>
                        {studentMarks[subj.name] ??
                          student[subj.name] ??
                          '-'}
                      </td>
                      <td style={{ ...cellRightStyle, width: '10%', textAlign: 'center' }}>
                        {subj.totalNum}
                      </td>
                      <td style={{ padding: '5px 10px 0px 0px', fontSize: '20px', width: '30%', textAlign: 'right', fontFamily: 'Jameel Noori Nastaleeq Kasheeda', }}>
                        {subj.subNameUr + ' ' + '○'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>


          {/* <h3 style={{ ...sectionHeader, textAlign: 'center' }}>Shash Maahi/ششماہی</h3>
          <table style={fancyTableStyle}>
            <thead>
           
            </thead>
            <tbody>
              {classSubjects[student.std_class]?.map((subj, i) => (
                <tr key={i} style={getRowStyle(i)}>
                  <td style={cellLeftStyle}>{subj.subName}</td>
                  <td style={cellRightStyle}>
                    {studentMarks[subj.name] ?? student[subj.name] ?? '-'}
                  </td>
                  <td style={{ padding: '5px 10px 0px 0px', textAlign: 'right', fontWeight: 'bold' }}>{subj.subNameUr}</td>
                </tr>
              ))}
            </tbody>
          </table> */}



          <h3 dir="rtl" style={{ ...sectionHeader, marginTop: '20px' }}>اساتذہ کے تاثرات طلبہ علم کیلئے:</h3>
          <table style={{ ...fancyTableStyle, textAlign: 'right', width: '100%' }}>
            <tbody>
              {[[student.std_tutorfeedback]].map((row, i) => (
                <tr key={i} style={getRowStyle(i)}>

                  <td style={{ ...cellLeftStyle, width: '100%', wordWrap: 'break-word' }}>
                    {row[0]}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div >

          <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

            <div style={{ padding: '5px', width: '30%' }}>
              <div style={{ borderBottom: '1px solid black', width: '100%', marginTop: '5px' }}></div>
              <div style={{ marginTop: '3px' }}><p style={{ textAlign: 'center', fontWeight: 'bold' }}>{'دستخط برائے سرپراست'}</p></div>
            </div>

            <div style={{ padding: '5px', width: '30%', }}>
              <div style={{ borderBottom: '1px solid black', width: '100%', marginTop: '5px' }}></div>
              <div style={{ marginTop: '3px' }}><p style={{ textAlign: 'center', fontWeight: 'bold' }}>{'دستخط برائے استاذ'}</p></div>
            </div>

            <div style={{ padding: '5px', width: '30%', }}>
              <div style={{ borderBottom: '1px solid black', width: '100%', marginTop: '5px' }}></div>
              <div style={{ marginTop: '3px' }}><p style={{ textAlign: 'center', fontWeight: 'bold' }}>{'دستخط برائے مہتمم'}</p></div>
            </div>

          </div>

          <p style={{ marginTop: '0px', textAlign: 'center', fontStyle: 'italic', color: '#555' }}>
            Generated on: {new Date().toLocaleDateString()}
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', margin: '20px' }}>
        <button onClick={handleSavePDF} style={btnStyle}>💾 Save as PDF</button>
        <button onClick={() => window.print()} style={{ ...btnStyle, backgroundColor: '#16a085' }}>🖨️ Print</button>
      </div>
    </Suspense>
    </SessionGuard>
  );
}

// [Style definitions remain unchanged...]


// Styles
const containerStyle = {
  display: 'flex',
  flexDirection: 'column',  // Aligns the columns vertically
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
  // backgroundColor: 'green',
  justifyContent: 'space-between',  // Ensures equal space between vertical columns
};

const sectionHeader = {
  backgroundColor: '#2980b9',
  color: 'white',
  padding: '5px 10px',
  margin: '10px 0 10px',
  fontWeight: 'bold',
  borderRadius: '6px',
  boxShadow: '0 2px 6px rgba(0,0,0,0.2)',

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
  // width: '100%',
  borderCollapse: 'collapse',
  fontSize: '14px',
  textAlign: 'left',
};

const cellLeftStyle = {
  padding: '5px',
  // width: '50%',
  fontWeight: 'bold',
  // textAlign:'left'
};

const cellRightStyle = {
  padding: '6px',
  // width: '50%',
  // textAlign:'right'
  // textAlign:'right'
};
