// Starter configuration. Everything here is a PROPOSAL for Finance to confirm in
// Ledger → Setup; nothing is an opening balance and nothing changes legacy data.

export const IDARAS = [
  { code: 'MJA', name: 'Madarsa Jamia Ali', legacy_name: 'Madarsa Jamia Ali', doc_prefix: 'M' },
  { code: 'CJA', name: 'Complex Jamia Ali', legacy_name: 'Complex Jamia Ali', doc_prefix: 'C' },
  { code: 'FKW', name: 'Fikreakhirat Welfare', legacy_name: 'Fikreakhirat Welfare', doc_prefix: 'F' },
];

// [code, name, type, subtype, parentCode, isPosting, currency, legacyLabel, nameUr]
export const ACCOUNTS = [
  ['1000', 'Assets', 'asset', null, null, 0],
  ['1100', 'Cash & Bank', 'asset', null, '1000', 0],
  ['1101', 'Cash in Hand – PKR', 'asset', 'cash', '1100', 1, 'PKR', 'Cash', 'نقد'],
  ['1102', 'Cash in Hand – Foreign Currency', 'asset', 'cash', '1100', 1, null, null, 'غیر ملکی نقد'],
  ['1111', 'Faysal Bank – A/c 1482', 'asset', 'bank', '1100', 1, 'PKR', 'FK Faysal Account (1482)', 'فیصل بینک'],
  ['1112', 'Meezan Bank – A/c 4157', 'asset', 'bank', '1100', 1, 'PKR', 'Meezan Account (4157)', 'میزان بینک'],
  ['1150', 'Cheques Received – Pending Clearing', 'asset', 'cheque_in', '1100', 1, null, 'Cheque', 'زیر وصولی چیک'],
  ['1400', 'Receivables & Advances', 'asset', null, '1000', 0],
  ['1410', 'Staff Advances', 'asset', null, '1400', 1],
  ['1420', 'Other Receivables', 'asset', null, '1400', 1],
  ['1500', 'Fixed Assets', 'asset', null, '1000', 0],
  ['1510', 'Land', 'asset', 'fixed_asset', '1500', 1, null, null, 'زمین'],
  ['1520', 'Buildings', 'asset', 'fixed_asset', '1500', 1],
  ['1530', 'Capital Work-in-Progress – Complex', 'asset', 'cwip', '1500', 1, null, null, 'زیر تعمیر'],
  ['1540', 'Furniture & Equipment', 'asset', 'fixed_asset', '1500', 1],
  ['1900', 'Inter-Idara Current Account', 'asset', 'inter_idara', '1000', 1],
  ['1990', 'Suspense – Unidentified Bank/Cash', 'asset', 'suspense', '1000', 1],
  ['2000', 'Liabilities', 'liability', null, null, 0],
  ['2110', 'Accounts Payable', 'liability', null, '2000', 1],
  ['2120', 'Salaries Payable', 'liability', null, '2000', 1],
  ['2160', 'Cheques Issued – Not Yet Presented', 'liability', 'cheque_out', '2000', 1],
  ['2200', 'Amanat / Funds Held for Others', 'liability', null, '2000', 1],
  ['3000', 'Net Assets / Fund Balances', 'net_assets', null, null, 0],
  ['3100', 'Accumulated Fund Balance (Opening)', 'net_assets', 'opening', '3000', 1],
  ['3900', 'Inter-Fund Transfers', 'net_assets', 'fund_transfer', '3000', 1],
  ['3950', 'Currency Exchange Position', 'net_assets', 'fx', '3000', 1],
  ['4000', 'Income', 'income', null, null, 0],
  ['4100', 'Zakat Receipts', 'income', null, '4000', 1, null, null, 'زکوۃ'],
  ['4110', 'Sadaqat Receipts', 'income', null, '4000', 1, null, null, 'صدقہ'],
  ['4120', 'Nafli Sadqah Receipts', 'income', null, '4000', 1, null, null, 'نفلی صدقہ'],
  ['4130', 'General Donations (Atiyat)', 'income', null, '4000', 1, null, null, 'عطیہ'],
  ['4140', 'Fitrah & Fidyah', 'income', null, '4000', 1, null, null, 'فطرہ/فدیہ'],
  ['4150', 'Qurbani Hides', 'income', null, '4000', 1, null, null, 'قربانی کی کھالیں'],
  ['4160', 'Collection Box', 'income', null, '4000', 1, null, null, 'چندہ باکس'],
  ['4170', 'Student / Hafiz Fees', 'income', null, '4000', 1, null, null, 'فیس'],
  ['4180', 'Bank Profit', 'income', null, '4000', 1],
  ['4990', 'Unclassified Income – Finance Review', 'income', 'suspense', '4000', 1],
  ['5000', 'Expenses', 'expense', null, null, 0],
  ['5100', 'Food & Ration', 'expense', null, '5000', 1, null, 'Food / راشن', 'راشن'],
  ['5110', 'Salaries & Honoraria', 'expense', null, '5000', 1, null, 'Salaries / تنخواہیں', 'تنخواہیں'],
  ['5120', 'Madarsa Running Expenses', 'expense', null, '5000', 1, null, 'Jamia Ali / مدرسہ اخراجات', 'مدرسہ اخراجات'],
  ['5130', 'Complex Running Expenses', 'expense', null, '5000', 1, null, 'Complex Expenses / کمپلیکس', 'کمپلیکس'],
  ['5140', 'Welfare – Orphan Sponsorship (Yateem Kafalat)', 'expense', null, '5000', 1, null, 'Yatim kf/zk یتیم کفالت', 'یتیم کفالت'],
  ['5150', 'Welfare – Medical Assistance', 'expense', null, '5000', 1, null, 'Medical / میڈیکل', 'میڈیکل'],
  ['5160', 'Welfare – Marriage Assistance', 'expense', null, '5000', 1, null, 'For Weddings / شادی فنڈ', 'شادی'],
  ['5170', 'Welfare – Winter Relief', 'expense', null, '5000', 1, null, 'Winter Relief / سردیوں کا سامان', 'سردیوں کا سامان'],
  ['5180', 'Welfare – Livelihood (Rozgar)', 'expense', null, '5000', 1, null, 'Rozgar / روزگار', 'روزگار'],
  ['5190', 'Welfare – Gaza / Palestine Relief', 'expense', null, '5000', 1, null, 'Ghazzah/Fls غزہ / فلسطین', 'غزہ / فلسطین'],
  ['5200', 'Welfare – One-time Meals', 'expense', null, '5000', 1, null, '1 time food / ایک وقت کا کھانا', 'ایک وقت کا کھانا'],
  ['5210', 'Welfare – Makatib', 'expense', null, '5000', 1, null, 'Makatib / مکتب', 'مکتب'],
  ['5220', 'Welfare – General Expenses', 'expense', null, '5000', 1, null, 'Welfare Expenses / ویلفیر اخراجات', 'ویلفیر اخراجات'],
  ['5230', 'Sadqa Bakra', 'expense', null, '5000', 1, null, 'Sadqa Bakra /بکرا صدقہ', 'بکرا صدقہ'],
  ['5240', 'Events – Muhazarat', 'expense', null, '5000', 1, null, 'Muhazarat / محاضرات', 'محاضرات'],
  ['5250', 'Events – Takmeel Bukhari', 'expense', null, '5000', 1, null, 'Takmeel Bukari / تکمیل بخآری شریف', 'تکمیل بخاری'],
  ['5260', 'Aitikaf Expenses', 'expense', null, '5000', 1, null, 'Aitakaf / عطیہ برائے معتکفین', 'معتکفین'],
  ['5270', 'Branch Support – Al Ghaffar', 'expense', null, '5000', 1, null, 'Jamia Branch (Al Ghaffar) / الغفار', 'الغفار'],
  ['5280', 'Bank Charges', 'expense', null, '5000', 1],
  ['5990', 'Unclassified Expenditure – Finance Review', 'expense', 'suspense', '5000', 1],
];

// Heads limited to particular idare (others are available to all).
export const ACCOUNT_IDARA = {
  '5120': ['MJA'], '5130': ['CJA'], '1530': ['CJA'],
  '5140': ['FKW'], '5150': ['FKW'], '5160': ['FKW'], '5170': ['FKW'], '5180': ['FKW'],
  '5190': ['FKW'], '5200': ['FKW'], '5210': ['FKW'], '5220': ['FKW'],
  '5230': ['MJA'], '5240': ['MJA'], '5250': ['MJA'], '5270': ['MJA'],
};

export const DONATION_TYPES = [
  { code: 'ZAKAT', name: 'Zakat', legacy_label: 'Zakat / زکوۃ', income: '4100' },
  { code: 'SADQAH', name: 'Sadqah', legacy_label: 'Sadqah / صدقہ', income: '4110' },
  { code: 'NAFLI', name: 'Nafli Sadqah', legacy_label: 'Nafli-Sadqah / نفلی صدقہ', income: '4120' },
  { code: 'DONATION', name: 'Donation (Atiyah)', legacy_label: 'Donation / عطیہ', income: '4130' },
];

export const PROJECTS = [
  { code: 'AL-GHAFFAR', name: 'Al Ghaffar Branch', kind: 'branch', idara: 'MJA' },
  { code: 'MUHAZARAT', name: 'Muhazarat', kind: 'project', idara: 'MJA' },
  { code: 'TAKMEEL', name: 'Takmeel Bukhari', kind: 'project', idara: 'MJA' },
  { code: 'AITIKAF', name: 'Aitikaf', kind: 'project', idara: null },
];

// [code, name, idara, restriction, legacyLabel, allowedHeadCodes]
export const FUNDS = [
  ['MJA-GEN', 'Madarsa General Fund', 'MJA', 'general', 'Jamia Ali / مدرسہ اخراجات', []],
  ['MJA-FOOD', 'Madarsa Food / Ration Fund', 'MJA', 'restricted', 'Food / راشن', ['5100']],
  ['MJA-STU', 'Student Fund', 'MJA', 'restricted', 'Student Fund / طلبہ فنڈ', ['5100', '5120']],
  ['MJA-HIFZ', 'Hifz Student Fund', 'MJA', 'restricted', 'Hifz Student Fund / حفظ طلبہ فنڈ', ['5100', '5120']],
  ['MJA-ALIM', 'Alim Fund', 'MJA', 'restricted', 'Alim / عالم فنڈ', []],
  ['MJA-FITR', 'Madarsa Fitrah / Fidyah Fund', 'MJA', 'restricted', 'Fitrah/Fidyah - فطرہ/فدیہ', ['5100']],
  ['MJA-SAL', 'Madarsa Salaries Fund', 'MJA', 'restricted', 'Salaries / تنخواہیں', ['5110']],
  ['MJA-BAKRA', 'Sadqa Bakra Fund', 'MJA', 'restricted', 'Sadqa Bakra /بکرا صدقہ', ['5230']],
  ['MJA-ALG', 'Al Ghaffar Branch Fund', 'MJA', 'restricted', 'Jamia Branch (Al Ghaffar) / الغفار', ['5270', '5110']],
  ['MJA-EVT', 'Madarsa Events Fund (Muhazarat / Takmeel Bukhari)', 'MJA', 'restricted', 'Muhazarat / محاضرات', ['5240', '5250']],
  ['MJA-AITK', 'Madarsa Aitikaf Fund', 'MJA', 'restricted', 'Aitakaf / عطیہ برائے معتکفین', ['5260', '5100']],
  ['CJA-GEN', 'Complex General Fund', 'CJA', 'general', 'Complex Expenses / کمپلیکس', []],
  // Complex has one super head (Construction, lib/finance/heads.mjs): every Complex slip uses this fund.
  ['CJA-CONST', 'Complex Construction Fund', 'CJA', 'restricted', 'Construction / تعمیرات', ['1530', '1520', '1510', '5110', '5130']],
  ['CJA-LAND', 'Complex Land Fund', 'CJA', 'restricted', 'Land / زمین', ['1510']],
  ['CJA-SAL', 'Complex Salaries Fund', 'CJA', 'restricted', 'Salaries / تنخواہیں', ['5110']],
  ['FKW-GEN', 'Welfare General Fund', 'FKW', 'general', 'Welfare Expenses / ویلفیر اخراجات', []],
  ['FKW-FOOD', 'Welfare Food / Ration Fund', 'FKW', 'restricted', 'Food / راشن', ['5100']],
  ['FKW-MEAL', 'One-time Meal Fund', 'FKW', 'restricted', '1 time food / ایک وقت کا کھانا', ['5200', '5100']],
  ['FKW-YTM', 'Yateem Kafalat Fund', 'FKW', 'restricted', 'Yatim kf/zk یتیم کفالت', ['5140']],
  ['FKW-WINTER', 'Winter Relief Fund', 'FKW', 'restricted', 'Winter Relief / سردیوں کا سامان', ['5170']],
  ['FKW-MAKTAB', 'Makatib Fund', 'FKW', 'restricted', 'Makatib / مکتب', ['5210']],
  ['FKW-GAZA', 'Gaza / Palestine Fund', 'FKW', 'restricted', 'Ghazzah/Fls غزہ / فلسطین', ['5190']],
  ['FKW-ROZGAR', 'Rozgar Fund', 'FKW', 'restricted', 'Rozgar / روزگار', ['5180']],
  ['FKW-WED', 'Marriage Assistance Fund', 'FKW', 'restricted', 'For Weddings / شادی فنڈ', ['5160']],
  ['FKW-MED', 'Medical Assistance Fund', 'FKW', 'restricted', 'Medical / میڈیکل', ['5150']],
  ['FKW-FITR', 'Welfare Fitrah / Fidyah Fund', 'FKW', 'restricted', 'Fitrah/Fidyah - فطرہ/فدیہ', ['5100', '5200', '5220']],
  ['FKW-SAL', 'Welfare Salaries Fund', 'FKW', 'restricted', 'Salaries / تنخواہیں', ['5110']],
  ['FKW-AITK', 'Welfare Aitikaf Fund', 'FKW', 'restricted', 'Aitakaf / عطیہ برائے معتکفین', ['5260', '5100']],
  ['MJA-UNALLOC', 'Madarsa – Unallocated (Finance review)', 'MJA', 'restricted', null, []],
  ['CJA-UNALLOC', 'Complex – Unallocated (Finance review)', 'CJA', 'restricted', null, []],
  ['FKW-UNALLOC', 'Welfare – Unallocated (Finance review)', 'FKW', 'restricted', null, []],
];

// Legacy Purpose mapping. IN: purpose -> fund (+ optional income head override, project).
// OUT: purpose -> head + fund charged. status 'ambiguous' rows are NOT used by the backfill
// (it posts them to suspense / unallocated instead) until Finance confirms them.
// [idara, payMode, rawValue, fundCode, headCode, projectCode, status, note]
// Purpose stored on both legs of a cash ⇄ bank transfer entered from the slip form.
export const TRANSFER_PURPOSE = 'Transfer / منتقلی';

export const PURPOSE_MAP = [
  // Madarsa IN
  ['MJA', 'IN', 'Food / راشن', 'MJA-FOOD', null, null, 'proposed'],
  ['MJA', 'IN', 'Flour(Atta) / آٹا', 'MJA-FOOD', null, null, 'proposed', 'Not in current dropdown; treated as food designation'],
  ['MJA', 'IN', 'Student Fund / طلبہ فنڈ', 'MJA-STU', null, null, 'proposed'],
  ['MJA', 'IN', 'Hifz Student Fund / حفظ طلبہ فنڈ', 'MJA-HIFZ', null, null, 'proposed'],
  ['MJA', 'IN', 'Alim / عالم فنڈ', 'MJA-ALIM', null, null, 'proposed', 'Not in current dropdown'],
  ['MJA', 'IN', 'Fitrah/Fidyah - فطرہ/فدیہ', 'MJA-FITR', '4140', null, 'proposed', 'Income head Fitrah & Fidyah regardless of Amount Term'],
  ['MJA', 'IN', 'Jamia Ali / مدرسہ اخراجات', 'MJA-GEN', null, null, 'proposed'],
  ['MJA', 'IN', 'Jamia Ali مدرسی اخراجات', 'MJA-GEN', null, null, 'proposed', 'Spelling variant of Jamia Ali / مدرسہ اخراجات'],
  ['MJA', 'IN', 'Salaries / تنخواہیں', 'MJA-SAL', null, null, 'proposed'],
  ['MJA', 'IN', 'Sadqa Bakra /بکرا صدقہ', 'MJA-BAKRA', null, null, 'proposed'],
  ['MJA', 'IN', 'Jamia Branch (Al Ghaffar) / الغفار', 'MJA-ALG', null, 'AL-GHAFFAR', 'proposed', 'Branch dimension + restricted branch fund'],
  ['MJA', 'IN', 'Qurbani khalin / قربانی کی کھالیں', 'MJA-GEN', '4150', null, 'proposed', 'Income type, not a fund'],
  ['MJA', 'IN', 'Muhazarat / محاضرات', 'MJA-EVT', null, 'MUHAZARAT', 'proposed'],
  ['MJA', 'IN', 'Takmeel Bukari / تکمیل بخآری شریف', 'MJA-EVT', null, 'TAKMEEL', 'proposed'],
  ['MJA', 'IN', 'Col Box / چندہ باکس', 'MJA-GEN', '4160', null, 'proposed', 'Collection channel, not a fund'],
  ['MJA', 'IN', 'Aitakaf / عطیہ برائے معتکفین', 'MJA-AITK', null, 'AITIKAF', 'proposed'],
  ['MJA', 'IN', 'Hafiz/Student Fee / حافظ فیس', 'MJA-GEN', '4170', null, 'proposed', 'Fee income, not a donation'],
  ['MJA', 'IN', '', null, null, null, 'ambiguous', 'Blank purpose — goes to Unallocated fund'],
  // Madarsa OUT
  ['MJA', 'OUT', 'Food / راشن', 'MJA-FOOD', '5100', null, 'proposed'],
  ['MJA', 'OUT', 'Jamia Ali / مدرسہ اخراجات', 'MJA-GEN', '5120', null, 'proposed'],
  ['MJA', 'OUT', 'Jamia Branch (Al Ghaffar) / الغفار', 'MJA-ALG', '5270', 'AL-GHAFFAR', 'proposed'],
  ['MJA', 'OUT', 'Muhazarat / محاضرات', 'MJA-EVT', '5240', 'MUHAZARAT', 'proposed'],
  ['MJA', 'OUT', 'Sadqa Bakra /بکرا صدقہ', 'MJA-BAKRA', '5230', null, 'proposed'],
  ['MJA', 'OUT', 'Salaries / تنخواہیں', 'MJA-SAL', '5110', null, 'proposed', 'Charged to Salaries Fund; confirm whether General Fund pays salaries'],
  // Complex IN — material names are donor designations for the construction programme
  ['CJA', 'IN', 'Land / زمین', 'CJA-CONST', null, null, 'proposed', 'Sub head of Construction (one Complex balance)'],
  ['CJA', 'IN', 'Construction / تعمیرات', 'CJA-CONST', null, null, 'proposed'],
  ['CJA', 'IN', 'Cement / سیمنٹ', 'CJA-CONST', null, null, 'proposed', 'Material designation kept in legacy purpose'],
  ['CJA', 'IN', 'Crush / کرش', 'CJA-CONST', null, null, 'proposed', 'Material designation kept in legacy purpose'],
  ['CJA', 'IN', 'Iron-rod / سریا', 'CJA-CONST', null, null, 'proposed', 'Material designation kept in legacy purpose'],
  ['CJA', 'IN', 'Labour / مزدوری', 'CJA-CONST', null, null, 'proposed'],
  ['CJA', 'IN', 'Water Profing / واٹر پروفنگ-ڈامر', 'CJA-CONST', null, null, 'proposed'],
  ['CJA', 'IN', 'Complex Expenses / کمپلیکس', 'CJA-CONST', null, null, 'proposed', 'Sub head of Construction (one Complex balance)'],
  ['CJA', 'IN', 'Salaries / تنخواہیں', 'CJA-CONST', null, null, 'proposed', 'Sub head of Construction (one Complex balance)'],
  // Complex OUT — construction & land spending capitalised (confirm)
  ['CJA', 'OUT', 'Land / زمین', 'CJA-CONST', '1510', null, 'proposed', 'Capitalised as Land (asset), not expense; paid from the Construction Fund'],
  ['CJA', 'OUT', 'Construction / تعمیرات', 'CJA-CONST', '1530', null, 'proposed', 'Capitalised as CWIP'],
  ['CJA', 'OUT', 'Cement / سیمنٹ', 'CJA-CONST', '1530', null, 'proposed', 'Capitalised as CWIP'],
  ['CJA', 'OUT', 'Crush / کرش', 'CJA-CONST', '1530', null, 'proposed', 'Capitalised as CWIP'],
  ['CJA', 'OUT', 'Iron-rod / سریا', 'CJA-CONST', '1530', null, 'proposed', 'Capitalised as CWIP'],
  ['CJA', 'OUT', 'Labour / مزدوری', 'CJA-CONST', '1530', null, 'proposed', 'Capitalised as CWIP'],
  ['CJA', 'OUT', 'Water Profing / واٹر پروفنگ-ڈامر', 'CJA-CONST', '1530', null, 'proposed', 'Capitalised as CWIP'],
  ['CJA', 'OUT', 'Complex Expenses / کمپلیکس', 'CJA-CONST', '5130', null, 'proposed', 'Paid from the Construction Fund'],
  ['CJA', 'OUT', 'Salaries / تنخواہیں', 'CJA-CONST', '5110', null, 'proposed', 'Paid from the Construction Fund'],
  // Welfare IN
  ['FKW', 'IN', '1 time food / ایک وقت کا کھانا', 'FKW-MEAL', null, null, 'proposed'],
  ['FKW', 'IN', 'Aitakaf / عطیہ برائے معتکفین', 'FKW-AITK', null, 'AITIKAF', 'proposed'],
  ['FKW', 'IN', 'Col Box / چندہ باکس', 'FKW-GEN', '4160', null, 'proposed', 'Collection channel, not a fund'],
  ['FKW', 'IN', 'Fitrah/Fidyah - فطرہ/فدیہ', 'FKW-FITR', '4140', null, 'proposed'],
  ['FKW', 'IN', 'Food / راشن', 'FKW-FOOD', null, null, 'proposed'],
  ['FKW', 'IN', 'For Weddings / شادی فنڈ', 'FKW-WED', null, null, 'proposed'],
  ['FKW', 'IN', 'Ghazzah/Fls غزہ / فلسطین', 'FKW-GAZA', null, null, 'proposed'],
  ['FKW', 'IN', 'Makatib / مکتب', 'FKW-MAKTAB', null, null, 'proposed'],
  ['FKW', 'IN', 'Medical / میڈیکل', 'FKW-MED', null, null, 'proposed'],
  ['FKW', 'IN', 'Salaries / تنخواہیں', 'FKW-SAL', null, null, 'proposed'],
  ['FKW', 'IN', 'Welfare Expenses / ویلفیر اخراجات', 'FKW-GEN', null, null, 'proposed'],
  ['FKW', 'IN', 'Winter Relief / سردیوں کا سامان', 'FKW-WINTER', null, null, 'proposed'],
  ['FKW', 'IN', 'Yatim kf/zk یتیم کفالت', 'FKW-YTM', null, null, 'proposed'],
  ['FKW', 'IN', 'Rozgar / روزگار', 'FKW-ROZGAR', null, null, 'proposed'],
  // Welfare OUT
  ['FKW', 'OUT', '1 time food / ایک وقت کا کھانا', 'FKW-MEAL', '5200', null, 'proposed'],
  ['FKW', 'OUT', 'Food / راشن', 'FKW-FOOD', '5100', null, 'proposed'],
  ['FKW', 'OUT', 'For Weddings / شادی فنڈ', 'FKW-WED', '5160', null, 'proposed'],
  ['FKW', 'OUT', 'Ghazzah/Fls غزہ / فلسطین', 'FKW-GAZA', '5190', null, 'proposed'],
  ['FKW', 'OUT', 'Medical / میڈیکل', 'FKW-MED', '5150', null, 'proposed'],
  ['FKW', 'OUT', 'Rozgar / روزگار', 'FKW-ROZGAR', '5180', null, 'proposed', 'No Rozgar receipts recorded — fund will show negative'],
  ['FKW', 'OUT', 'Salaries / تنخواہیں', 'FKW-SAL', '5110', null, 'proposed'],
  ['FKW', 'OUT', 'Welfare Expenses / ویلفیر اخراجات', 'FKW-GEN', '5220', null, 'proposed'],
  ['FKW', 'OUT', 'Yatim kf/zk یتیم کفالت', 'FKW-YTM', '5140', null, 'proposed'],
  ['FKW', 'OUT', 'Winter Relief / سردیوں کا سامان', 'FKW-WINTER', '5170', null, 'proposed'],
  ['FKW', 'OUT', 'Makatib / مکتب', 'FKW-MAKTAB', '5210', null, 'proposed'],
  ['FKW', 'OUT', 'Fitrah/Fidyah - فطرہ/فدیہ', 'FKW-FITR', '5100', null, 'proposed'],
  ['FKW', 'OUT', 'Aitakaf / عطیہ برائے معتکفین', 'FKW-AITK', '5260', 'AITIKAF', 'proposed'],
  ['FKW', 'OUT', 'Col Box / چندہ باکس', null, null, null, 'ambiguous', 'Spending recorded against "Col Box" — head and fund unknown'],
  // Cash ⇄ bank transfers from the slip form without a purpose (lib/finance/transfer.mjs). Both legs go through 3900.
  ...['MJA', 'CJA', 'FKW'].flatMap((i) => ['OUT', 'IN'].map((m) => [i, m, TRANSFER_PURPOSE, `${i}-GEN`, '3900', null, 'confirmed', 'Internal transfer leg; not income or expense'])),
];

// Legacy Amount Term -> donation type (same for every idara).
export const TERM_MAP = [
  ['Zakat / زکوۃ', 'ZAKAT'],
  ['Sadqah / صدقہ', 'SADQAH'],
  ['Nafli-Sadqah / نفلی صدقہ', 'NAFLI'],
  ['Donation / عطیہ', 'DONATION'],
];

// Legacy payment option -> money account (same for every idara).
// [rawValue, accountCode, status, note]
export const METHOD_MAP = [
  ['Cash', '1101', 'proposed'],
  ['FK Faysal Account (1482)', '1111', 'proposed'],
  ['Meezan Account (4157)', '1112', 'proposed'],
  ['Cheque', '1150', 'proposed', 'Bank not recorded; stays pending until Finance records clearance'],
  ['Ub Faysal Account', null, 'ambiguous', 'Unknown account (UBL? Faysal?) — posted to suspense 1990'],
];

export const PERMISSIONS = [
  ['admin', '*'],
  ['editorFin', 'view'], ['editorFin', 'create'], ['editorFin', 'post'],
  ['editorFin', 'export'], ['editorFin', 'cheque'], ['editorFin', 'recon'],
];

export const ACTIONS = ['view', 'create', 'post', 'approve', 'reverse', 'export', 'cheque', 'recon', 'period', 'setup', 'migrate', 'delete_legacy'];

export const SETTINGS = {
  base_currency: 'PKR',
  opening_balance_date: '2025-12-23',
  opening_balances_confirmed: '0',
  ledger_live: '0',
  legacy_autopost: '0',
  approval_threshold_minor: '',
  block_insufficient_fund: '0',
  block_insufficient_account: '0',
  segregate_approval: '1',
};
