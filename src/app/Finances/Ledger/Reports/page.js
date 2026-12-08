'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import s from '../Ledger.module.css';
import { Shell, api, useMeta, LoadError, Amount, fmt, plain, FilterBar, qs, downloadCSV, filterSummary, useToast, Badge } from '../_components/ledger';

const TABS = [
  ['trial-balance', 'Trial Balance', ['from', 'to', 'idara_id', 'fund_id', 'currency']],
  ['ledger', 'General Ledger', ['from', 'to', 'idara_id', 'fund_id', 'account_id', 'currency']],
  ['cash-book', 'Cash Book', ['from', 'to', 'idara_id', 'fund_id', 'account_id', 'currency']],
  ['bank-book', 'Bank Book', ['from', 'to', 'idara_id', 'fund_id', 'account_id', 'currency']],
  ['income-expense', 'Income & Expense', ['from', 'to', 'idara_id', 'fund_id', 'donation_type_id', 'currency']],
  ['financial-position', 'Financial Position', ['to', 'idara_id', 'fund_id', 'currency']],
  ['fund-movement', 'Fund Movement', ['from', 'to', 'idara_id', 'fund_id', 'currency']],
];
const KEYS = ['from', 'to', 'idara_id', 'fund_id', 'account_id', 'currency', 'donation_type_id'];

export default function Page() {
  return <Suspense><Reports /></Suspense>;
}

function Reports() {
  const sp = useSearchParams();
  const { meta, error: metaError } = useMeta();
  const [tab, setTab] = useState(sp.get('tab') || 'trial-balance');
  const [f, setF] = useState(() => Object.fromEntries(KEYS.map((k) => [k, sp.get(k) || ''])));
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [toast, toastNode] = useToast();
  const cfg = TABS.find((t) => t[0] === tab) || TABS[0];
  const active = Object.fromEntries(Object.entries(f).filter(([k]) => cfg[2].includes(k)));

  useEffect(() => {
    if (!meta) return;
    setData(null); setError(null);
    api(`reports/${tab}?${qs(active)}`).then(setData).catch(setError);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta, tab, JSON.stringify(active)]);

  const idaras = meta?.idaras || [];
  const exportCSV = async () => {
    try {
      const d = await api(`reports/${tab}?${qs({ ...active, export: '1' })}`);
      const [headers, rows] = toCSV(tab, d, idaras);
      downloadCSV(`${tab}.csv`, headers, rows);
    } catch (e) { toast(e.message, 'err'); }
  };

  return (
    <Shell title={cfg[1]} subtitle={meta ? `From the posted ledger · ${filterSummary(meta, active)}` : ''} meta={meta}
      actions={<><button className={s.btn} onClick={exportCSV} disabled={!data || !meta?.user.can.export}>Export Excel (CSV)</button><button className={s.btn} onClick={() => window.print()}>Print</button><Link className={s.btn} href="/Finances/Ledger/Vouchers">Receipt / Payment Register</Link></>}>
      {toastNode}
      <div className={s.tabs}>{TABS.map(([k, label]) => <button key={k} className={`${s.tab} ${tab === k ? s.tabActive : ''}`} onClick={() => setTab(k)}>{label}</button>)}</div>
      <div className={s.card}><FilterBar meta={meta} value={f} onChange={setF} show={cfg[2]} /></div>
      <div className={s.printOnly}><h2>{cfg[1]}</h2><p>{filterSummary(meta, active)}</p></div>
      <LoadError error={metaError || error} />
      {!data && !error && <p className={s.muted}>Loading…</p>}
      {data && tab === 'trial-balance' && <TrialBalance d={data} f={active} />}
      {data && ['ledger', 'cash-book', 'bank-book'].includes(tab) && <Ledger d={data} />}
      {data && tab === 'income-expense' && <IncomeExpense d={data} idaras={idaras} f={active} />}
      {data && tab === 'financial-position' && <Position d={data} idaras={idaras} />}
      {data && tab === 'fund-movement' && <FundMovement d={data} idaras={idaras} f={active} />}
    </Shell>
  );
}

const drCr = (v) => (v > 0 ? `${fmt(v)} Dr` : v < 0 ? `${fmt(-v)} Cr` : '—');

function TrialBalance({ d, f }) {
  const byCur = {};
  for (const r of d.rows) (byCur[r.currency] = byCur[r.currency] || []).push(r);
  if (!d.rows.length) return <div className={s.card}><p className={s.muted}>No postings.</p></div>;
  return Object.entries(byCur).map(([cur, rows]) => (
    <div key={cur} className={s.card}>
      <h2>{cur}</h2>
      <div className={s.tableWrap}><table className={s.table}>
        <thead><tr><th>Account</th><th className={s.num}>Opening</th><th className={s.num}>Debit</th><th className={s.num}>Credit</th><th className={s.num}>Closing</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.account_id}>
            <td><Link className={s.link} href={`/Finances/Ledger/Reports?tab=ledger&${qs({ ...f, account_id: r.account_id, currency: cur })}`}>{r.code} · {r.name}</Link></td>
            <td className={s.num}>{drCr(r.opening_minor)}</td><td className={s.num}>{fmt(r.debit_minor, { blankZero: true })}</td><td className={s.num}>{fmt(r.credit_minor, { blankZero: true })}</td><td className={s.num}>{drCr(r.closing_minor)}</td>
          </tr>))}
        </tbody>
        <tfoot><tr><td>Total {d.totals[cur].debit_minor === d.totals[cur].credit_minor ? <Badge kind="posted">balanced</Badge> : <Badge kind="reversed">out of balance</Badge>}</td><td /><td className={s.num}>{fmt(d.totals[cur].debit_minor)}</td><td className={s.num}>{fmt(d.totals[cur].credit_minor)}</td><td className={s.num}>{fmt(d.totals[cur].closing_dr_minor)} Dr / {fmt(d.totals[cur].closing_cr_minor)} Cr</td></tr></tfoot>
      </table></div>
    </div>
  ));
}

function Ledger({ d }) {
  if (!d.accounts.length) return <div className={s.card}><p className={s.muted}>No postings for these filters.</p></div>;
  return d.accounts.map((a) => (
    <div key={a.account_id + a.currency} className={s.card}>
      <div className={s.cardHead}><h2>{a.code} · {a.name} ({a.currency})</h2><span>Closing <strong><Amount v={a.closing_minor} /></strong></span></div>
      <div className={s.tableWrap}><table className={s.table}>
        <thead><tr><th>Date</th><th>Document</th><th>Particulars</th><th>Idara</th><th>Fund</th><th className={s.num}>Debit</th><th className={s.num}>Credit</th><th className={s.num}>Balance</th></tr></thead>
        <tbody>
          <tr className={s.subRow}><td colSpan={7}>Opening balance</td><td className={s.num}><Amount v={a.opening_minor} /></td></tr>
          {a.lines.map((l) => (
            <tr key={l.line_id}>
              <td>{l.date}</td>
              <td><Link className={s.link} href={`/Finances/Ledger/View?id=${l.voucher_id}`}>{l.doc_no}</Link> <span className={s.hint}>{l.voucher_type}</span>{l.is_reversed ? <Badge kind="reversed">reversed</Badge> : null}{l.cleared ? <span title="Cleared on a bank statement"> ✓</span> : null}</td>
              <td>{l.party_name || l.narration}{l.legacy_purpose ? <div className={s.hint}>{l.legacy_purpose}</div> : null}{l.memo ? <div className={s.hint}>{l.memo}</div> : null}</td>
              <td>{l.idara_code}</td><td>{l.fund_code}</td>
              <td className={s.num}>{fmt(l.debit_minor, { blankZero: true })}</td><td className={s.num}>{fmt(l.credit_minor, { blankZero: true })}</td><td className={s.num}><Amount v={l.balance_minor} /></td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td colSpan={5}>Period movement / closing</td><td className={s.num}>{fmt(a.debit_minor)}</td><td className={s.num}>{fmt(a.credit_minor)}</td><td className={s.num}><Amount v={a.closing_minor} /></td></tr></tfoot>
      </table></div>
    </div>
  ));
}

function IncomeExpense({ d, idaras, f }) {
  const curs = Object.keys(d.summary);
  if (!curs.length) return <div className={s.card}><p className={s.muted}>No income or expense in this period.</p></div>;
  const cols = f.idara_id ? idaras.filter((i) => Number(i.id) === Number(f.idara_id)) : idaras;
  const section = (rows, cur, title) => (
    <>
      <tr className={s.subRow}><td colSpan={cols.length + 2}>{title}</td></tr>
      {rows.filter((r) => r.currency === cur).map((r) => (
        <tr key={r.account_id}>
          <td><Link className={s.link} href={`/Finances/Ledger/Reports?tab=ledger&${qs({ ...f, account_id: r.account_id, currency: cur })}`}>{r.code} · {r.name}</Link></td>
          {cols.length > 1 && cols.map((i) => <td key={i.id} className={s.num}>{fmt(r.by_idara[i.id] || 0, { blankZero: true })}</td>)}
          <td className={s.num}>{fmt(r.total_minor)}</td>
        </tr>
      ))}
    </>
  );
  return curs.map((cur) => {
    const sm = d.summary[cur];
    return (
      <div key={cur} className={s.card}>
        <h2>{cur}</h2>
        <div className={s.tableWrap}><table className={s.table}>
          <thead><tr><th>Head</th>{cols.length > 1 && cols.map((i) => <th key={i.id} className={s.num}>{i.code}</th>)}<th className={s.num}>Total</th></tr></thead>
          <tbody>
            {section(d.income, cur, 'Income')}
            <tr><td><strong>Total income</strong></td>{cols.length > 1 && cols.map((i) => <td key={i.id} />)}<td className={s.num}><strong>{fmt(sm.income_minor)}</strong></td></tr>
            {section(d.expense, cur, 'Expenditure')}
            <tr><td><strong>Total expenditure</strong></td>{cols.length > 1 && cols.map((i) => <td key={i.id} />)}<td className={s.num}><strong>{fmt(sm.expense_minor)}</strong></td></tr>
          </tbody>
          <tfoot><tr><td>Surplus / (deficit)</td>{cols.length > 1 && cols.map((i) => <td key={i.id} className={s.num}><Amount v={sm.by_idara[i.id] || 0} /></td>)}<td className={s.num}><Amount v={sm.surplus_minor} /></td></tr></tfoot>
        </table></div>
        <p className={s.hint}>Internal transfers, cheque clearing and capital spending (land, construction) are balance-sheet movements and never appear here.</p>
      </div>
    );
  });
}

function Position({ d, idaras }) {
  const curs = Object.keys(d.by_currency);
  if (!curs.length) return <div className={s.card}><p className={s.muted}>No balances.</p></div>;
  const block = (title, rows) => (
    <>
      <tr className={s.subRow}><td colSpan={2}>{title}</td></tr>
      {rows.filter((r) => r.balance_minor).map((r) => <tr key={r.account_id}><td>{r.code} · {r.name}</td><td className={s.num}><Amount v={r.balance_minor} /></td></tr>)}
    </>
  );
  return (
    <>
      {curs.map((cur) => {
        const c = d.by_currency[cur];
        return (
          <div key={cur} className={s.card}>
            <div className={s.cardHead}><h2>{cur}</h2>{c.balanced ? <Badge kind="posted">assets = liabilities + net assets</Badge> : <Badge kind="reversed">does not balance</Badge>}</div>
            <div className={s.tableWrap}><table className={s.table}>
              <tbody>
                {block('Assets', c.assets)}
                <tr><td><strong>Total assets</strong></td><td className={s.num}><strong>{fmt(c.total_assets_minor)}</strong></td></tr>
                {block('Liabilities', c.liabilities)}
                <tr><td><strong>Total liabilities</strong></td><td className={s.num}><strong>{fmt(c.total_liabilities_minor)}</strong></td></tr>
                {block('Net assets / fund balances', c.net_assets)}
                <tr><td>Accumulated surplus (income less expenditure)</td><td className={s.num}><Amount v={c.surplus_minor} /></td></tr>
              </tbody>
              <tfoot><tr><td>Total net assets</td><td className={s.num}>{fmt(c.total_net_assets_minor)}</td></tr></tfoot>
            </table></div>
          </div>
        );
      })}
      <div className={s.card}>
        <h2>Net assets by fund</h2>
        <div className={s.tableWrap}><table className={s.table}>
          <thead><tr><th>Idara</th><th>Fund</th><th>Type</th><th>Cur</th><th className={s.num}>Net assets</th></tr></thead>
          <tbody>{d.funds.filter((x) => x.net_assets_minor).map((x) => (
            <tr key={`${x.fund_id}-${x.idara_id}-${x.currency}`}><td>{idaras.find((i) => Number(i.id) === Number(x.idara_id))?.code}</td><td>{x.code} · {x.name}</td><td>{x.restriction}</td><td>{x.currency}</td><td className={s.num}><Amount v={x.net_assets_minor} /></td></tr>
          ))}</tbody>
        </table></div>
      </div>
    </>
  );
}

function FundMovement({ d, idaras, f }) {
  if (!d.rows.length) return <div className={s.card}><p className={s.muted}>No fund movements.</p></div>;
  const sum = (k, cur) => d.rows.filter((r) => r.currency === cur).reduce((t, r) => t + r[k], 0);
  const curs = [...new Set(d.rows.map((r) => r.currency))];
  const cols = [['opening_available_minor', 'Opening available'], ['receipts_minor', 'Receipts'], ['expense_minor', 'Spent (expense)'], ['capital_minor', 'Spent on assets'], ['transfers_minor', 'Authorised transfers in/(out)'], ['other_minor', 'Opening entries & other'], ['closing_available_minor', 'Closing available'], ['closing_net_assets_minor', 'Closing net assets']];
  return curs.map((cur) => (
    <div key={cur} className={s.card}>
      <h2>{cur}</h2>
      <div className={s.tableWrap}><table className={s.table}>
        <thead><tr><th>Idara</th><th>Fund</th>{cols.map(([, l]) => <th key={l} className={s.num}>{l}</th>)}</tr></thead>
        <tbody>{d.rows.filter((r) => r.currency === cur).map((r) => (
          <tr key={`${r.idara_id}-${r.fund_id}`}>
            <td>{idaras.find((i) => Number(i.id) === Number(r.idara_id))?.code}</td>
            <td><Link className={s.link} href={`/Finances/Ledger/Vouchers?${qs({ fund_id: r.fund_id })}`}>{r.fund_code}</Link> <span className={s.hint}>{r.fund_name}</span>{r.restriction === 'restricted' ? <span className={s.hint}> · restricted</span> : null}</td>
            {cols.map(([k]) => <td key={k} className={s.num}><Amount v={k === 'expense_minor' || k === 'capital_minor' ? -r[k] : r[k]} blankZero={!k.startsWith('closing') && !k.startsWith('opening')} /></td>)}
          </tr>
        ))}</tbody>
        <tfoot><tr><td colSpan={2}>Total</td>{cols.map(([k]) => <td key={k} className={s.num}><Amount v={k === 'expense_minor' || k === 'capital_minor' ? -sum(k, cur) : sum(k, cur)} /></td>)}</tr></tfoot>
      </table></div>
      <p className={s.hint}>Opening available + receipts − spending + transfers + other = closing available. Spending on assets reduces available money but not the fund&apos;s net assets.</p>
    </div>
  ));
}

function toCSV(tab, d, idaras) {
  const ic = (id) => idaras.find((i) => Number(i.id) === Number(id))?.code || id;
  if (tab === 'trial-balance') return [['Currency', 'Code', 'Account', 'Opening (Dr+/Cr-)', 'Debit', 'Credit', 'Closing (Dr+/Cr-)'], d.rows.map((r) => [r.currency, r.code, r.name, plain(r.opening_minor), plain(r.debit_minor), plain(r.credit_minor), plain(r.closing_minor)])];
  if (['ledger', 'cash-book', 'bank-book'].includes(tab)) {
    const rows = [];
    for (const a of d.accounts) {
      rows.push([a.code, a.name, a.currency, '', 'Opening balance', '', '', '', '', '', '', plain(a.opening_minor)]);
      for (const l of a.lines) rows.push([a.code, a.name, a.currency, l.date, l.doc_no, l.voucher_type, l.party_name || l.narration, l.idara_code, l.fund_code, plain(l.debit_minor), plain(l.credit_minor), plain(l.balance_minor)]);
      rows.push([a.code, a.name, a.currency, '', 'Closing balance', '', '', '', '', plain(a.debit_minor), plain(a.credit_minor), plain(a.closing_minor)]);
    }
    return [['Code', 'Account', 'Currency', 'Date', 'Document', 'Type', 'Particulars', 'Idara', 'Fund', 'Debit', 'Credit', 'Balance'], rows];
  }
  if (tab === 'income-expense') return [['Currency', 'Type', 'Code', 'Head', ...idaras.map((i) => i.code), 'Total'], [...d.income, ...d.expense].map((r) => [r.currency, r.type, r.code, r.name, ...idaras.map((i) => plain(r.by_idara[i.id] || 0)), plain(r.total_minor)])];
  if (tab === 'financial-position') {
    const rows = [];
    for (const [cur, c] of Object.entries(d.by_currency)) {
      for (const [sec, list] of [['Assets', c.assets], ['Liabilities', c.liabilities], ['Net assets', c.net_assets]]) for (const r of list) rows.push([cur, sec, r.code, r.name, plain(r.balance_minor)]);
      rows.push([cur, 'Net assets', '', 'Accumulated surplus', plain(c.surplus_minor)]);
    }
    return [['Currency', 'Section', 'Code', 'Account', 'Balance'], rows];
  }
  if (tab === 'fund-movement') return [['Currency', 'Idara', 'Fund', 'Restriction', 'Opening available', 'Receipts', 'Spent (expense)', 'Spent on assets', 'Transfers', 'Opening entries & other', 'Closing available', 'Closing net assets'],
    d.rows.map((r) => [r.currency, ic(r.idara_id), r.fund_code, r.restriction, plain(r.opening_available_minor), plain(r.receipts_minor), plain(r.expense_minor), plain(r.capital_minor), plain(r.transfers_minor), plain(r.other_minor), plain(r.closing_available_minor), plain(r.closing_net_assets_minor)])];
  return [[], []];
}
