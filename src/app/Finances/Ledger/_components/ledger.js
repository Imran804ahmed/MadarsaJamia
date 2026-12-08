'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import SessionGuard from '../../../components/SessionGuard';
import { ShowFinPageTo } from '../../../utils/constants';
import { getAuthHeaders } from '../../../utils/getAuthHeaders.js';
import s from '../Ledger.module.css';

export const API = '/portal/api/finance/ledger';
export const CURRENCIES = ['PKR', 'USD', 'AED', 'SAR', 'GBP', 'EUR'];
export const TYPE_LABELS = { IN: 'Official Receipt', OUT: 'Payment Voucher', TRF: 'Transfer', JV: 'Journal', OB: 'Opening Balance', REV: 'Reversal', CLR: 'Cheque Clearing' };

export async function api(path, { method = 'GET', body, idem } = {}) {
  const headers = getAuthHeaders();
  if (idem) headers['Idempotency-Key'] = idem;
  const res = await fetch(`${API}/${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.status === false) {
    const e = new Error(json.message || `Request failed (${res.status})`);
    e.status = res.status; e.details = json.details;
    throw e;
  }
  return json.data;
}

export function fmt(minor, { blankZero = false } = {}) {
  if (minor === null || minor === undefined) return '—';
  const n = Number(minor);
  if (blankZero && n === 0) return '';
  const neg = n < 0; const abs = Math.abs(n);
  const whole = Math.floor(abs / 100).toLocaleString('en-US');
  const frac = abs % 100;
  return `${neg ? '(' : ''}${whole}${frac ? '.' + String(frac).padStart(2, '0') : ''}${neg ? ')' : ''}`;
}
export const plain = (minor) => (minor === null || minor === undefined ? '' : (Number(minor) / 100).toFixed(2));

export function Amount({ v, blankZero }) {
  return <span className={Number(v) < 0 ? s.neg : undefined}>{fmt(v, { blankZero })}</span>;
}

export function Badge({ kind, children }) {
  return <span className={`${s.badge} ${s['b_' + kind] || s.b_other}`}>{children ?? kind}</span>;
}

export function StatusBadge({ v }) {
  if (v.is_reversed) return <Badge kind="reversed">reversed</Badge>;
  return <Badge kind={v.status}>{String(v.status).replace('_', ' ')}</Badge>;
}

export function useMeta() {
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState(null);
  const reload = useCallback(() => api('meta').then(setMeta).catch(setError), []);
  useEffect(() => { reload(); }, [reload]);
  return { meta, error, reload };
}

export function useToast() {
  const [toast, setToast] = useState(null);
  const show = useCallback((msg, kind = 'ok') => { setToast({ msg, kind }); setTimeout(() => setToast(null), kind === 'ok' ? 3500 : 7000); }, []);
  const node = toast ? <div className={`${s.toast} ${toast.kind === 'ok' ? s.toastOk : s.toastErr}`} role="status">{toast.msg}</div> : null;
  return [show, node];
}

const NAV = [
  ['/Finances/Ledger', 'Balances'],
  ['/Finances/Ledger/Voucher', 'New entry'],
  ['/Finances/Ledger/Vouchers', 'Vouchers'],
  ['/Finances/Ledger/Reports', 'Reports'],
  ['/Finances/Ledger/Reconcile', 'Bank reconciliation'],
  ['/Finances/Ledger/Setup', 'Setup'],
  ['/Finances/Ledger/Migration', 'Migration'],
  ['/Finances', 'Legacy dashboard'],
];

export function Shell({ title, subtitle, actions, meta, children }) {
  const pathname = usePathname() || '';
  const here = pathname.replace(/^\/portal/, '');
  return (
    <SessionGuard userRoll={ShowFinPageTo}>
      <div className={s.page}>
        <div className={s.topbar}>
          <div className={s.brand}><span className={s.brandMark}>JA</span> Finance Ledger</div>
          <nav className={s.nav}>
            {NAV.map(([href, label]) => (
              <Link key={href} href={href} className={here === href ? s.active : undefined}>{label}</Link>
            ))}
          </nav>
          {meta?.user && <span className={s.userChip}>{meta.user.name} · {meta.user.roles.join(', ')}</span>}
        </div>
        <main className={s.main}>
          <div className={s.header}>
            <div>
              <h1>{title}</h1>
              {subtitle && <p>{subtitle}</p>}
            </div>
            {actions && <div className={s.headerActions}>{actions}</div>}
          </div>
          {children}
        </main>
      </div>
    </SessionGuard>
  );
}

export function LoadError({ error }) {
  if (!error) return null;
  return <div className={`${s.alert} ${s.alertErr}`}>{error.message || String(error)}</div>;
}

export const idaraName = (meta, id) => meta?.idaras.find((i) => Number(i.id) === Number(id))?.name || meta?.idaras.find((i) => Number(i.id) === Number(id))?.code || '';
export const fundLabel = (f) => `${f.name}${f.restriction === 'restricted' ? ' (restricted)' : ''}`;

// Shared filter bar: same filters drive the screen, its totals, CSV export and print.
export function FilterBar({ meta, value, onChange, show = ['from', 'to', 'idara_id', 'fund_id', 'account_id', 'currency'], children }) {
  if (!meta) return null;
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  const funds = meta.funds.filter((f) => !value.idara_id || !f.idara_id || Number(f.idara_id) === Number(value.idara_id));
  return (
    <div className={s.filters}>
      {show.includes('from') && <div className={s.field}><label>From</label><input type="date" value={value.from || ''} onChange={set('from')} /></div>}
      {show.includes('to') && <div className={s.field}><label>{show.includes('from') ? 'To' : 'As of'}</label><input type="date" value={value.to || ''} onChange={set('to')} /></div>}
      {show.includes('idara_id') && (
        <div className={s.field}><label>Idara</label>
          <select value={value.idara_id || ''} onChange={(e) => onChange({ ...value, idara_id: e.target.value, fund_id: '' })}>
            <option value="">All idare (combined)</option>
            {meta.idaras.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </div>
      )}
      {show.includes('fund_id') && (
        <div className={s.field}><label>Fund</label>
          <select value={value.fund_id || ''} onChange={set('fund_id')}>
            <option value="">All funds</option>
            {funds.map((f) => <option key={f.id} value={f.id}>{f.code} · {f.name}</option>)}
          </select>
        </div>
      )}
      {show.includes('account_id') && (
        <div className={s.field}><label>Account / head</label>
          <select value={value.account_id || ''} onChange={set('account_id')}>
            <option value="">All accounts</option>
            {meta.accounts.filter((a) => a.is_posting).map((a) => <option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}
          </select>
        </div>
      )}
      {show.includes('donation_type_id') && (
        <div className={s.field}><label>Donation type</label>
          <select value={value.donation_type_id || ''} onChange={set('donation_type_id')}>
            <option value="">All</option>
            {meta.donation_types.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
      )}
      {show.includes('currency') && (
        <div className={s.field} style={{ minWidth: 100 }}><label>Currency</label>
          <select value={value.currency || ''} onChange={set('currency')}>
            <option value="">All</option>
            {CURRENCIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      )}
      {show.includes('q') && <div className={`${s.field} ${s.fieldWide}`}><label>Search</label><input placeholder="Number, name, purpose…" value={value.q || ''} onChange={set('q')} /></div>}
      {children}
    </div>
  );
}

export function qs(obj) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(obj)) if (v !== '' && v !== null && v !== undefined && v !== false) p.set(k, v);
  return p.toString();
}

export function downloadCSV(filename, headers, rows) {
  const csv = [headers, ...rows].map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function filterSummary(meta, f) {
  if (!meta) return '';
  const parts = [];
  if (f.from || f.to) parts.push(`${f.from || '…'} to ${f.to || 'today'}`);
  parts.push(f.idara_id ? idaraName(meta, f.idara_id) : 'All idare');
  if (f.fund_id) parts.push(`Fund: ${meta.funds.find((x) => Number(x.id) === Number(f.fund_id))?.name}`);
  if (f.account_id) parts.push(`Account: ${meta.accounts.find((x) => Number(x.id) === Number(f.account_id))?.name}`);
  if (f.currency) parts.push(f.currency);
  return parts.join(' · ');
}

export function newKey() {
  return (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
