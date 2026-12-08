'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import s from '../Ledger.module.css';
import { Shell, api, useMeta, LoadError, fmt, plain, FilterBar, qs, Badge, StatusBadge, TYPE_LABELS, downloadCSV, filterSummary, useToast } from '../_components/ledger';

const STATUS_TABS = [
  ['posted', 'Posted'], ['pending_approval', 'Awaiting approval'], ['draft', 'Drafts'], ['cancelled', 'Cancelled'], ['review', 'Needs review'], ['all', 'All'],
];

export default function Page() {
  return <Suspense><Vouchers /></Suspense>;
}

function Vouchers() {
  const sp = useSearchParams();
  const { meta, error: metaError } = useMeta();
  const [tab, setTab] = useState(sp.get('review') ? 'review' : sp.get('status') || 'posted');
  const [types, setTypes] = useState(sp.get('types') || '');
  const [f, setF] = useState({ from: '', to: '', idara_id: '', fund_id: '', account_id: '', currency: '', q: '' });
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [toast, toastNode] = useToast();

  const query = (extra = {}) => qs({
    ...f, types,
    statuses: tab === 'all' || tab === 'review' ? 'posted,draft,pending_approval,cancelled' : tab,
    review: tab === 'review' ? '1' : '', ...extra,
  });

  useEffect(() => {
    if (!meta) return;
    const t = setTimeout(() => { setData(null); api(`vouchers?${query()}`).then(setData).catch(setError); }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta, f, tab, types]);

  const exportCSV = async () => {
    try {
      const d = await api(`vouchers?${query({ export: '1' })}`);
      downloadCSV('receipt-payment-register.csv',
        ['Type', 'Number', 'Book', 'Date', 'Idara', 'Party', 'Fund', 'Head', 'Account', 'Currency', 'Amount', 'Status', 'Reversed', 'Original purpose', 'Original term', 'Review flags'],
        d.rows.map((r) => [TYPE_LABELS[r.voucher_type], r.doc_no, r.book_no, r.voucher_date, r.idara_code, r.party_name, r.fund_name, r.head_name, r.money_name, r.currency, plain(r.amount_minor), r.status, r.is_reversed ? 'yes' : '', r.legacy_purpose, r.legacy_term, r.review_flags]));
    } catch (e) { toast(e.message, 'err'); }
  };

  return (
    <Shell title="Receipt & Payment Register" subtitle={meta ? filterSummary(meta, f) : ''} meta={meta}
      actions={<><button className={s.btn} onClick={exportCSV} disabled={!meta?.user.can.export}>Export Excel (CSV)</button><button className={s.btn} onClick={() => window.print()}>Print</button></>}>
      {toastNode}
      <LoadError error={metaError || error} />
      <div className={s.tabs}>
        {STATUS_TABS.map(([k, label]) => <button key={k} className={`${s.tab} ${tab === k ? s.tabActive : ''}`} onClick={() => setTab(k)}>{label}</button>)}
      </div>
      <div className={s.card}>
        <FilterBar meta={meta} value={f} onChange={setF} show={['from', 'to', 'idara_id', 'fund_id', 'account_id', 'currency', 'q']}>
          <div className={s.field}><label>Type</label>
            <select value={types} onChange={(e) => setTypes(e.target.value)}>
              <option value="">All types</option><option value="IN">Receipts (IN)</option><option value="OUT">Payments (OUT)</option>
              <option value="TRF">Transfers</option><option value="REV">Reversals</option><option value="CLR">Cheque clearing</option><option value="JV,OB">Journals / opening</option>
            </select>
          </div>
        </FilterBar>
      </div>
      <div className={s.printOnly}><h2>Receipt & Payment Register — {filterSummary(meta, f)}</h2></div>
      {tab === 'review' && <div className={`${s.alert} ${s.alertInfo}`}>Documents carrying migration flags (unmapped purpose / payment option, missing or duplicate numbers, cheques with unknown bank). Fix the mapping in Setup, or reverse & replace the document.</div>}
      {data && (
        <div className={s.card}>
          <div className={s.cardHead}>
            <h2>{data.rows.length} document{data.rows.length === 1 ? '' : 's'}{data.truncated ? ' (first 5000)' : ''}</h2>
            <span>{data.totals.map((t) => <span key={t.voucher_type + t.currency} style={{ marginLeft: 12 }}><Badge kind={['IN', 'OUT', 'TRF'].includes(t.voucher_type) ? t.voucher_type : 'other'}>{t.voucher_type}</Badge> {t.count} · {t.currency} {fmt(t.amount_minor)}</span>)}</span>
          </div>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead><tr><th>Number</th><th>Date</th><th>Type</th><th>Idara</th><th>Party</th><th>Fund</th><th>Head / account</th><th className={s.num}>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r.id}>
                    <td><Link className={s.link} href={`/Finances/Ledger/View?id=${r.id}`}>{r.doc_no || '(draft)'}</Link>{r.dup_seq ? <span className={s.hint}> dup</span> : null}{r.book_no ? <div className={s.hint}>Book {r.book_no}</div> : null}</td>
                    <td>{r.voucher_date}</td>
                    <td><Badge kind={['IN', 'OUT', 'TRF'].includes(r.voucher_type) ? r.voucher_type : 'other'}>{r.voucher_type}</Badge></td>
                    <td>{r.idara_code}</td>
                    <td>{r.party_name}</td>
                    <td title={r.fund_name}>{r.fund_code}{r.legacy_purpose ? <div className={s.hint}>{r.legacy_purpose}</div> : null}</td>
                    <td>{r.head_name}{r.money_name ? <div className={s.hint}>{r.money_name}</div> : null}</td>
                    <td className={s.num}>{r.currency} {fmt(r.amount_minor)}</td>
                    <td><StatusBadge v={r} />{r.review_flags && r.review_flags !== 'currency_assumed_PKR' && tab === 'review' ? <div className={s.hint}>{r.review_flags.replace(/currency_assumed_PKR,?|mapping_unconfirmed,?/g, '').replace(/_/g, ' ')}</div> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Shell>
  );
}
