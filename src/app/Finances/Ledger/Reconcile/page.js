'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import s from '../Ledger.module.css';
import { Shell, api, useMeta, LoadError, Amount, fmt, Badge, useToast } from '../_components/ledger';

export default function Reconcile() {
  const { meta, error: metaError } = useMeta();
  const [statements, setStatements] = useState([]);
  const [selected, setSelected] = useState(null);
  const [rec, setRec] = useState(null);
  const [form, setForm] = useState({ account_id: '', statement_date: '', closing_balance: '' });
  const [item, setItem] = useState({ item_date: '', description: '', amount: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [toast, toastNode] = useToast();
  const banks = (meta?.accounts || []).filter((a) => a.subtype === 'bank');

  const loadList = useCallback(() => api('recon/statements').then(setStatements).catch(setError), []);
  useEffect(() => { if (meta?.user.can.recon) loadList(); }, [meta, loadList]);
  useEffect(() => { if (selected) api(`recon/statements/${selected}`).then(setRec).catch(setError); else setRec(null); }, [selected]);

  const act = async (fn, msg) => {
    setBusy(true);
    try { const r = await fn(); if (r?.statement) setRec(r); if (msg) toast(msg); return r; } catch (e) { toast(e.message, 'err'); return null; } finally { setBusy(false); }
  };

  if (meta && !meta.user.can.recon) return <Shell title="Bank reconciliation" meta={meta}><div className={`${s.alert} ${s.alertErr}`}>You do not have the reconciliation permission.</div></Shell>;
  const draft = rec?.statement.status === 'draft';

  return (
    <Shell title="Bank reconciliation" subtitle="Match the bank statement to the ledger. This never changes postings — add a voucher for bank-only items such as charges or profit." meta={meta}>
      {toastNode}
      <LoadError error={metaError || error} />
      <div className={s.grid2}>
        <div className={s.card}>
          <h2>New statement</h2>
          <div className={s.formGrid}>
            <div className={s.field}><label className={s.req}>Bank account</label><select value={form.account_id} onChange={(e) => setForm({ ...form, account_id: e.target.value })}><option value="">Select</option>{banks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
            <div className={s.field}><label className={s.req}>Statement date</label><input type="date" value={form.statement_date} onChange={(e) => setForm({ ...form, statement_date: e.target.value })} /></div>
            <div className={s.field}><label className={s.req}>Closing balance per bank</label><input inputMode="decimal" value={form.closing_balance} onChange={(e) => setForm({ ...form, closing_balance: e.target.value.replace(/[^\d.,-]/g, '') })} /></div>
          </div>
          <div className={s.modalActions}><button className={`${s.btn} ${s.btnPrimary}`} disabled={busy || !form.account_id || !form.statement_date || form.closing_balance === ''} onClick={async () => {
            const r = await act(() => api('recon/statements', { method: 'POST', body: form }), 'Statement created');
            if (r) { await loadList(); setSelected(r.id); }
          }}>Create</button></div>
        </div>
        <div className={s.card}>
          <h2>Statements</h2>
          <div className={s.tableWrap}><table className={s.table}>
            <thead><tr><th>Account</th><th>Date</th><th className={s.num}>Closing</th><th>Status</th></tr></thead>
            <tbody>{statements.map((st) => (
              <tr key={st.id} style={{ cursor: 'pointer', background: Number(selected) === Number(st.id) ? '#fef9c3' : undefined }} onClick={() => setSelected(st.id)}>
                <td>{st.name}</td><td>{st.statement_date}</td><td className={s.num}>{st.currency} {fmt(st.closing_balance_minor)}</td><td><Badge kind={st.status === 'finalized' ? 'posted' : 'draft'}>{st.status}</Badge></td>
              </tr>
            ))}</tbody>
          </table></div>
        </div>
      </div>

      {rec && (
        <>
          <div className={s.card}>
            <div className={s.cardHead}>
              <h2>{rec.statement.name} — {rec.statement.statement_date}</h2>
              {draft && <button className={`${s.btn} ${s.btnPrimary}`} disabled={busy || rec.difference_minor !== 0} onClick={() => act(() => api(`recon/statements/${selected}/finalize`, { method: 'POST' }), 'Reconciliation finalized').then(loadList)}>Finalize</button>}
            </div>
            <div className={s.grid}>
              <div className={s.stat}><div className={s.statLabel}>Balance per ledger (all idare)</div><div className={s.statValue}><Amount v={rec.book_balance_minor} /></div></div>
              <div className={s.stat}><div className={s.statLabel}>− Deposits not yet on statement</div><div className={s.statValue}>{fmt(rec.outstanding_deposits_minor)}</div></div>
              <div className={s.stat}><div className={s.statLabel}>+ Payments not yet on statement</div><div className={s.statValue}>{fmt(rec.outstanding_payments_minor)}</div></div>
              <div className={s.stat}><div className={s.statLabel}>± Bank-only items</div><div className={s.statValue}><Amount v={rec.unresolved_items_minor} /></div></div>
              <div className={s.stat}><div className={s.statLabel}>= Expected statement balance</div><div className={s.statValue}><Amount v={rec.adjusted_balance_minor} /></div><div className={s.statSub}>Bank says {fmt(rec.statement.closing_balance_minor)}</div></div>
              <div className={s.stat} style={{ borderColor: rec.difference_minor ? '#fca5a5' : '#86efac' }}><div className={s.statLabel}>Unexplained difference</div><div className={s.statValue}><Amount v={rec.difference_minor} /></div></div>
            </div>
          </div>

          <div className={s.card}>
            <div className={s.cardHead}><h2>Ledger lines up to the statement date</h2>
              {draft && <span>
                <button className={`${s.btn} ${s.btnSmall}`} disabled={busy} onClick={() => act(() => api(`recon/statements/${selected}/match`, { method: 'POST', body: { match: rec.lines.filter((l) => !l.matched).map((l) => l.line_id) } }))}>Tick all</button>{' '}
                <button className={`${s.btn} ${s.btnSmall}`} disabled={busy} onClick={() => act(() => api(`recon/statements/${selected}/match`, { method: 'POST', body: { unmatch: rec.lines.filter((l) => l.matched).map((l) => l.line_id) } }))}>Untick all</button>
              </span>}
            </div>
            <p className={s.hint}>Tick each line that appears on the bank statement.</p>
            <div className={s.tableWrap} style={{ maxHeight: 520, overflowY: 'auto' }}><table className={s.table}>
              <thead><tr><th>On statement</th><th>Date</th><th>Document</th><th>Particulars</th><th>Idara</th><th className={s.num}>In</th><th className={s.num}>Out</th></tr></thead>
              <tbody>{rec.lines.map((l) => (
                <tr key={l.line_id}>
                  <td><input type="checkbox" checked={l.matched} disabled={!draft || busy} onChange={(e) => act(() => api(`recon/statements/${selected}/match`, { method: 'POST', body: e.target.checked ? { match: [l.line_id] } : { unmatch: [l.line_id] } }))} /></td>
                  <td>{l.date}</td><td><Link className={s.link} href={`/Finances/Ledger/View?id=${l.voucher_id}`}>{l.doc_no}</Link></td><td>{l.party_name || l.memo}<div className={s.hint}>{l.legacy_purpose}</div></td><td>{l.idara_code}</td>
                  <td className={s.num}>{fmt(l.debit_minor, { blankZero: true })}</td><td className={s.num}>{fmt(l.credit_minor, { blankZero: true })}</td>
                </tr>
              ))}</tbody>
            </table></div>
          </div>

          <div className={s.grid2}>
            <div className={s.card}>
              <h2>Bank-only items</h2>
              <p className={s.hint}>Items on the statement that are not in the books yet (positive = money in). Post a voucher for each, then link it.</p>
              <div className={s.tableWrap}><table className={s.table}>
                <thead><tr><th>Date</th><th>Description</th><th className={s.num}>Amount</th><th>Resolved by</th><th /></tr></thead>
                <tbody>{rec.items.map((x) => (
                  <tr key={x.id}><td>{x.item_date}</td><td>{x.description}</td><td className={s.num}><Amount v={x.amount_minor} /></td>
                    <td>{x.resolved_voucher_id ? <Link className={s.link} href={`/Finances/Ledger/View?id=${x.resolved_voucher_id}`}>voucher #{x.resolved_voucher_id}</Link> : draft && <button className={`${s.btn} ${s.btnSmall}`} onClick={() => { const v = window.prompt('Voucher id that records this item (see the voucher page URL):'); if (v) act(() => api(`recon/statements/${selected}/resolve`, { method: 'POST', body: { item_id: x.id, voucher_id: Number(v) } })); }}>Link voucher</button>}</td>
                    <td>{draft && <button className={`${s.btn} ${s.btnSmall}`} onClick={() => act(() => api(`recon/statements/${selected}/resolve`, { method: 'POST', body: { item_id: x.id, remove: true } }))}>✕</button>}</td></tr>
                ))}</tbody>
              </table></div>
              {draft && (
                <div className={s.filters} style={{ marginTop: 10 }}>
                  <div className={s.field}><label>Date</label><input type="date" value={item.item_date} onChange={(e) => setItem({ ...item, item_date: e.target.value })} /></div>
                  <div className={`${s.field} ${s.fieldWide}`}><label>Description</label><input value={item.description} onChange={(e) => setItem({ ...item, description: e.target.value })} /></div>
                  <div className={s.field}><label>Amount (±)</label><input value={item.amount} onChange={(e) => setItem({ ...item, amount: e.target.value.replace(/[^\d.,-]/g, '') })} /></div>
                  <button className={s.btn} disabled={busy || !item.description || !item.amount} onClick={() => act(() => api(`recon/statements/${selected}/item`, { method: 'POST', body: item })).then(() => setItem({ item_date: '', description: '', amount: '' }))}>Add</button>
                </div>
              )}
            </div>
            <div className={s.card}>
              <h2>Pending cheques for this bank</h2>
              <p className={s.hint}>Not yet in the bank balance on either side — they move only when marked cleared / presented.</p>
              {rec.pending_cheques.length === 0 ? <p className={s.muted}>None.</p> : (
                <table className={s.table}><tbody>{rec.pending_cheques.map((c) => (
                  <tr key={c.id}><td><Link className={s.link} href={`/Finances/Ledger/View?id=${c.voucher_id}`}>{c.doc_no}</Link></td><td>{c.direction === 'in' ? 'Received' : 'Issued'} {c.cheque_no || ''}</td><td>{c.party_name}</td><td className={s.num}>{fmt(c.amount_minor)}</td></tr>
                ))}</tbody></table>
              )}
            </div>
          </div>
        </>
      )}
    </Shell>
  );
}
