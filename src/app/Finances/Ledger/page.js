'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import s from './Ledger.module.css';
import { Shell, api, useMeta, LoadError, Amount, fmt, FilterBar, qs, Badge, filterSummary } from './_components/ledger';

export default function LedgerHome() {
  const { meta, error: metaError } = useMeta();
  const [f, setF] = useState({ to: '', idara_id: '', currency: '' });
  const [data, setData] = useState(null);
  const [queues, setQueues] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!meta) return;
    setData(null);
    api(`reports/balances?${qs(f)}`).then(setData).catch(setError);
  }, [meta, f]);

  useEffect(() => {
    if (!meta) return;
    Promise.all([
      api('vouchers?statuses=pending_approval'),
      api('vouchers?statuses=draft'),
      api('vouchers?review=1&statuses=posted,draft,pending_approval'),
    ]).then(([a, d, r]) => setQueues({ approvals: a.rows.length, drafts: d.rows.length, review: r.rows.length })).catch(() => {});
  }, [meta]);

  const idaras = meta?.idaras || [];
  const accountsByCur = useMemo(() => {
    const m = {};
    for (const a of data?.accounts || []) (m[a.currency] = m[a.currency] || []).push(a);
    return m;
  }, [data]);
  const fundsByIdara = useMemo(() => {
    const m = {};
    for (const x of data?.funds || []) (m[x.idara_id] = m[x.idara_id] || []).push(x);
    return m;
  }, [data]);

  const settings = meta?.settings || {};
  return (
    <Shell title="Balances" subtitle={meta ? `From the posted ledger · ${filterSummary(meta, f)}${f.to ? '' : ' · as of today'}` : ''} meta={meta}
      actions={meta?.user?.can.create && <>
        <Link className={`${s.btn} ${s.btnPrimary}`} href="/Finances/Ledger/Voucher?type=IN">+ Receipt</Link>
        <Link className={s.btn} href="/Finances/Ledger/Voucher?type=OUT">+ Payment</Link>
        <Link className={s.btn} href="/Finances/Ledger/Voucher?type=TRF">+ Transfer</Link>
      </>}>
      <LoadError error={metaError || error} />
      {meta && settings.opening_balances_confirmed !== '1' && (
        <div className={`${s.alert} ${s.alertWarn}`}>
          Opening balances as of {settings.opening_balance_date} are not confirmed yet, so balances below show only movements recorded in the portal since then.
          Negative figures usually mean money that existed before that date. {meta.user.can.approve && <Link className={s.link} href="/Finances/Ledger/Voucher?type=OB">Enter opening balances</Link>}
        </div>
      )}
      {meta && settings.ledger_live !== '1' && <div className={`${s.alert} ${s.alertInfo}`}>The legacy dashboard is still the official view until Finance completes reconciliation and switches to the ledger (Setup → Cutover).</div>}
      {queues && (queues.approvals + queues.drafts + queues.review > 0) && (
        <div className={s.grid} style={{ marginBottom: 16 }}>
          <Link href="/Finances/Ledger/Vouchers?status=pending_approval" className={s.stat} style={{ textDecoration: 'none', color: 'inherit' }}><div className={s.statLabel}>Awaiting approval</div><div className={s.statValue}>{queues.approvals}</div></Link>
          <Link href="/Finances/Ledger/Vouchers?status=draft" className={s.stat} style={{ textDecoration: 'none', color: 'inherit' }}><div className={s.statLabel}>Drafts</div><div className={s.statValue}>{queues.drafts}</div></Link>
          <Link href="/Finances/Ledger/Vouchers?review=1" className={s.stat} style={{ textDecoration: 'none', color: 'inherit' }}><div className={s.statLabel}>Need Finance review (mapping flags)</div><div className={s.statValue}>{queues.review}</div></Link>
        </div>
      )}
      <div className={s.card}><FilterBar meta={meta} value={f} onChange={setF} show={['to', 'idara_id', 'currency']} /></div>

      {data && (
        <>
          <div className={s.card}>
            <div className={s.cardHead}><h2>Cash, bank & cheques</h2><span className={s.hint}>Shared bank accounts are one physical account; columns show each idara&apos;s share.</span></div>
            {Object.keys(accountsByCur).length === 0 && <p className={s.muted}>No balances.</p>}
            {Object.entries(accountsByCur).map(([cur, rows]) => (
              <div key={cur} className={s.tableWrap}>
                <table className={s.table}>
                  <thead><tr><th>Account ({cur})</th>{!f.idara_id && idaras.map((i) => <th key={i.id} className={s.num}>{i.code}</th>)}<th className={s.num}>Balance</th></tr></thead>
                  <tbody>
                    {rows.map((a) => (
                      <tr key={a.account_id}>
                        <td><Link className={s.link} href={`/Finances/Ledger/Reports?tab=${a.subtype === 'cash' ? 'cash-book' : 'bank-book'}&${qs({ account_id: a.account_id, currency: cur, idara_id: f.idara_id, to: f.to })}`}>{a.code} · {a.name}</Link></td>
                        {!f.idara_id && idaras.map((i) => <td key={i.id} className={s.num}><Amount v={a.by_idara[i.id] || 0} blankZero /></td>)}
                        <td className={s.num}><strong><Amount v={a.balance_minor} /></strong></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot><tr><td>Total {cur}</td>{!f.idara_id && idaras.map((i) => <td key={i.id} className={s.num}>{fmt(rows.reduce((t, a) => t + (a.by_idara[i.id] || 0), 0))}</td>)}<td className={s.num}>{fmt(rows.reduce((t, a) => t + a.balance_minor, 0))}</td></tr></tfoot>
                </table>
              </div>
            ))}
            <p className={s.hint}>{data.conversion_complete ? 'Balances are shown in their own currency; no cross-currency total is added up.' : 'Some foreign-currency entries have no exchange rate, so no PKR-equivalent total is shown.'}</p>
          </div>

          <div className={s.card}>
            <div className={s.cardHead}><h2>Fund balances</h2><span className={s.hint}>Available = cash, bank and cheques held for the fund. Net assets also include assets bought (e.g. land, construction).</span></div>
            {Object.entries(fundsByIdara).map(([iid, rows]) => (
              <div key={iid} className={s.tableWrap}>
                <h3>{idaras.find((i) => Number(i.id) === Number(iid))?.name}</h3>
                <table className={s.table}>
                  <thead><tr><th>Fund</th><th>Type</th><th>Cur</th><th className={s.num}>Available</th><th className={s.num}>Net assets</th></tr></thead>
                  <tbody>
                    {rows.filter((r) => r.available_minor || r.net_assets_minor).map((r) => (
                      <tr key={r.fund_id + r.currency}>
                        <td><Link className={s.link} href={`/Finances/Ledger/Reports?tab=fund-movement&${qs({ idara_id: iid, fund_id: r.fund_id, currency: r.currency, to: f.to })}`}>{r.fund_code} · {r.fund_name}</Link></td>
                        <td>{r.restriction === 'restricted' ? <Badge kind="pending_approval">restricted</Badge> : <Badge kind="draft">general</Badge>}</td>
                        <td>{r.currency}</td>
                        <td className={s.num}><Amount v={r.available_minor} /></td>
                        <td className={s.num}><Amount v={r.net_assets_minor} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>

          <div className={s.card}>
            <div className={s.cardHead}><h2>Pending cheques ({data.pending_cheques.length})</h2></div>
            {data.pending_cheques.length === 0 ? <p className={s.muted}>None.</p> : (
              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead><tr><th>Document</th><th>Date</th><th>Party</th><th>Cheque</th><th>Direction</th><th className={s.num}>Amount</th></tr></thead>
                  <tbody>
                    {data.pending_cheques.map((c) => (
                      <tr key={c.id}>
                        <td><Link className={s.link} href={`/Finances/Ledger/View?id=${c.voucher_id}`}>{c.doc_no}</Link></td>
                        <td>{c.voucher_date}</td><td>{c.party_name}</td><td>{c.cheque_no || <span className={s.muted}>not recorded</span>} {c.cheque_bank || ''}</td>
                        <td>{c.direction === 'in' ? 'Received' : 'Issued'}</td><td className={s.num}>{c.currency} {fmt(c.amount_minor)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </Shell>
  );
}
