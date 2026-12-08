// Exact money handling. All amounts are integer minor units (paisa / cents).
// Every supported currency (PKR, USD, AED, SAR, GBP, EUR) has 2 decimal places.

export const CURRENCIES = ['PKR', 'USD', 'AED', 'SAR', 'GBP', 'EUR'];
export const BASE_CURRENCY = 'PKR';

// Legacy receipt layout used "Rs." etc. as display labels.
export const CURRENCY_LABELS = { PKR: 'Rs.', USD: 'USD.', AED: 'AED.', SAR: 'SAR.', GBP: 'GBP.', EUR: 'EUR.' };
export function currencyFromLabel(label) {
  if (!label) return null;
  const s = String(label).trim().toUpperCase().replace(/\.$/, '');
  if (s === 'RS' || s === 'PKR') return 'PKR';
  return CURRENCIES.includes(s) ? s : null;
}

// "12,345.5" -> 1234550. Throws on anything that is not a plain decimal number.
export function toMinor(value) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('Invalid amount');
    value = value.toFixed(2);
  }
  const s = String(value ?? '').replace(/,/g, '').trim();
  const m = s.match(/^(-)?(\d+)(?:\.(\d{0,2}))?$/);
  if (!m) throw new Error(`Invalid amount "${value}"`);
  const minor = Number(m[2]) * 100 + Number((m[3] || '').padEnd(2, '0'));
  if (!Number.isSafeInteger(minor)) throw new Error('Amount too large');
  return m[1] ? -minor : minor;
}

export function tryMinor(value) {
  try { return toMinor(value); } catch { return null; }
}

// Converts with a decimal rate string using integer math (rate up to 8 dp), rounding half away from zero.
export function convertMinor(minor, rate) {
  const r = String(rate ?? '').trim();
  const m = r.match(/^(\d+)(?:\.(\d{1,8}))?$/);
  if (!m || Number(r) <= 0) throw new Error('A positive exchange rate is required');
  const scale = 10n ** 8n;
  const rateScaled = BigInt(m[1]) * scale + BigInt((m[2] || '').padEnd(8, '0'));
  const sign = minor < 0 ? -1n : 1n;
  const product = BigInt(Math.abs(minor)) * rateScaled;
  const rounded = (product + scale / 2n) / scale;
  return Number(sign * rounded);
}

export function fmtMinor(minor, { decimals = 'auto' } = {}) {
  if (minor === null || minor === undefined) return '';
  const n = Number(minor);
  const neg = n < 0;
  const abs = Math.abs(n);
  const whole = Math.floor(abs / 100).toLocaleString('en-US');
  const frac = String(abs % 100).padStart(2, '0');
  const showFrac = decimals === 'always' || (decimals === 'auto' && frac !== '00');
  return `${neg ? '-' : ''}${whole}${showFrac ? '.' + frac : ''}`;
}

// Legacy finances_slip.sliper_amount format: "12,345" (no decimals unless needed).
export function legacyAmountString(minor) {
  return fmtMinor(minor, { decimals: 'auto' });
}

export function num(v) {
  if (v === null || v === undefined) return 0;
  return typeof v === 'number' ? v : Number(v);
}

// Normalises a legacy label for mapping: case/punctuation/spacing-insensitive, keeps Urdu letters.
export function normLabel(s) {
  return String(s ?? '').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '');
}

export function ymd(d) {
  if (!d) return null;
  if (typeof d === 'string') return d.slice(0, 10);
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
