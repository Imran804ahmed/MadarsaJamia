'use client';
import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import s from '../Ledger.module.css';
import { Shell, api, useMeta, useToast, LoadError, fmt, Badge, StatusBadge, TYPE_LABELS } from '../_components/ledger';

export default function Page() {
  return <Suspense><View /></Suspense>;
}

function View() {
  const id = useSearchParams().get('id');
  const router = useRouter();
  const { meta } = useMeta();
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState(null);
  const [toast, toastNode] = useToast();
  const load = useCallback(() => api(`vouchers/${id}`).then(setD).catch(setError), [id]);
  useEffect(() => { if (id) load(); }, [id, load]);

  const run = async (fn, okMsg) => {
    setBusy(true);
    try { const r = await fn(); toast(typeof okMsg === 'function' ? okMsg(r) : okMsg); setModal(null); await load(); return r; }
    catch (e) { toast(e.message, 'err'); return null; }
    finally { setBusy(false); }
  };

  if (!d) return <Shell title="Voucher" meta={meta}><LoadError error={error} /></Shell>;
  const v = d.voucher;
  const can = meta?.user?.can || {};
  const title = `${TYPE_LABELS[v.voucher_type]} ${v.doc_no || '(draft)'}${v.dup_seq ? ` [historical duplicate #${v.dup_seq}]` : ''}`;
  const flags = (v.review_flags || '').split(',').filter((f) => f && f !== 'currency_assumed_PKR');
  const drTotal = d.lines.reduce((t, l) => t + l.debit_minor, 0);
  const crTotal = d.lines.reduce((t, l) => t + l.credit_minor, 0);

  return (
    <Shell title={title} subtitle={`${v.idara_name} · ${v.voucher_date}`} meta={meta}
      actions={<>
        {['draft', 'pending_approval'].includes(v.status) && can.create && <Link className={s.btn} href={`/Finances/Ledger/Voucher?id=${v.id}`}>Edit draft</Link>}
        {v.status === 'draft' && can.post && <button className={`${s.btn} ${s.btnPrimary}`} disabled={busy} onClick={() => run(() => api(`vouchers/${v.id}/post`, { method: 'POST' }), (r) => (r.status === 'posted' ? `Posted ${r.doc_no}` : 'Sent for approval'))}>Post</button>}
        {v.status === 'pending_approval' && can.approve && <button className={`${s.btn} ${s.btnGold}`} disabled={busy} onClick={() => run(() => api(`vouchers/${v.id}/approve`, { method: 'POST' }), (r) => `Approved and posted ${r.doc_no}`)}>Approve & post</button>}
        {['draft', 'pending_approval'].includes(v.status) && can.create && <button className={`${s.btn} ${s.btnDanger}`} onClick={() => setModal('cancel')}>Discard draft</button>}
        {v.status === 'posted' && !v.is_reversed && v.voucher_type !== 'REV' && can.reverse && <button className={`${s.btn} ${s.btnDanger}`} onClick={() => setModal('reverse')}>Reverse / Replace</button>}
        {v.legacy_slip_id && ['IN', 'OUT'].includes(v.voucher_type) && v.status === 'posted' && <Link className={s.btn} href={`/Finances/EditSlip?id=${v.legacy_slip_id}`}>{v.voucher_type === 'IN' ? 'Receipt' : 'Voucher'} print / PDF / JPG</Link>}
        <button className={s.btn} onClick={() => window.print()}>Print ledger view</button>
      </>}>
      {toastNode}
      {v.is_reversed ? <div className={`${s.alert} ${s.alertErr}`}>Reversed on {String(v.reversed_at).slice(0, 10)} by {v.reversed_by_user}: {v.reversal_reason}. The original stays on record.</div> : null}
      {v.status === 'pending_approval' && <div className={`${s.alert} ${s.alertWarn}`}>Awaiting approval: {v.approval_reasons}{v.override_reason ? ` — reason given: “${v.override_reason}”` : ''}</div>}
      {flags.length > 0 && <div className={`${s.alert} ${s.alertInfo}`}>Migration review flags: {flags.map((f) => <Badge key={f} kind="flag">{f.replace(/_/g, ' ')}</Badge>)}</div>}

      <div className={s.grid2}>
        <div className={s.card}>
          <div className={s.cardHead}><h2>Document</h2><span><Badge kind={['IN', 'OUT', 'TRF'].includes(v.voucher_type) ? v.voucher_type : 'other'}>{v.voucher_type}</Badge> <StatusBadge v={v} /></span></div>
          <dl className={s.dl}>
            <dt>Number</dt><dd>{v.doc_no || '— allocated at posting'}{v.book_no ? ` · Book ${v.book_no}` : ''}</dd>
            <dt>Date</dt><dd>{v.voucher_date}</dd>
            <dt>{v.voucher_type === 'OUT' ? 'Paid to' : 'Party'}</dt><dd>{[v.party_title, v.party_name].filter(Boolean).join(' ') || '—'} {v.party_phone ? `· ${v.party_phone}` : ''}</dd>
            <dt>Amount</dt><dd><strong>{v.currency} {fmt(v.amount_minor)}</strong>{v.fx_rate ? ` · rate ${Number(v.fx_rate)} (${v.fx_rate_date || 'date n/a'}) = PKR ${fmt(v.base_amount_minor)}` : ''}</dd>
            {v.narration && (<><dt>Narration</dt><dd>{v.narration}</dd></>)}
            {v.legacy_purpose && (<><dt>Original purpose / term</dt><dd>{v.legacy_purpose}{v.legacy_term ? ` · ${v.legacy_term}` : ''}{v.legacy_method ? ` · ${v.legacy_method}` : ''}</dd></>)}
            {v.cheque_no && (<><dt>Cheque</dt><dd>{v.cheque_no} {v.cheque_bank || ''} {v.cheque_date || ''}</dd></>)}
            <dt>Prepared</dt><dd>{v.created_by} · {String(v.created_at).slice(0, 16).replace('T', ' ')}</dd>
            {v.approved_by && (<><dt>Approved</dt><dd>{v.approved_by} · {String(v.approved_at).slice(0, 16).replace('T', ' ')}</dd></>)}
            {v.posted_by && (<><dt>Posted</dt><dd>{v.posted_by} · {String(v.posted_at).slice(0, 16).replace('T', ' ')}</dd></>)}
            {v.legacy_slip_id && (<><dt>Legacy slip</dt><dd>#{v.legacy_slip_id}{v.import_batch_id ? ` (imported, batch ${v.import_batch_id})` : ' (mirrored for existing print/list)'}</dd></>)}
          </dl>
          {d.related.length > 0 && (
            <>
              <h3>Linked documents</h3>
              {d.related.map((r) => <div key={r.label + r.id}>{r.label}: <Link className={s.link} href={`/Finances/Ledger/View?id=${r.id}`}>{TYPE_LABELS[r.voucher_type]} {r.doc_no || '(draft)'}</Link> <Badge kind={r.status}>{r.status}</Badge></div>)}
            </>
          )}
          {d.cheque && (
            <>
              <h3>Cheque</h3>
              <div>{d.cheque.direction === 'in' ? 'Received' : 'Issued'} cheque {d.cheque.cheque_no || '(no number)'} · <Badge kind={d.cheque.status}>{d.cheque.status}</Badge> {d.cheque.cleared_date ? `on ${d.cheque.cleared_date}` : ''}</div>
              {d.cheque.status === 'pending' && Number(d.cheque.voucher_id) === Number(v.id) && can.cheque && (
                <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
                  <button className={`${s.btn} ${s.btnPrimary}`} onClick={() => setModal('clear')}>{d.cheque.direction === 'in' ? 'Mark cleared' : 'Mark presented'}</button>
                  <button className={`${s.btn} ${s.btnDanger}`} onClick={() => setModal('bounce')}>{d.cheque.direction === 'in' ? 'Bounced' : 'Cancelled'}</button>
                </div>
              )}
            </>
          )}
        </div>

        <div className={s.card}>
          <h2>Journal lines</h2>
          {d.lines.length === 0 ? <p className={s.muted}>{v.status === 'cancelled' ? 'Cancelled — no accounting effect.' : 'Lines are written when the voucher is posted.'}</p> : (
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead><tr><th>Account</th><th>Idara</th><th>Fund</th><th>Cur</th><th className={s.num}>Debit</th><th className={s.num}>Credit</th></tr></thead>
                <tbody>
                  {d.lines.map((l) => (
                    <tr key={l.id}>
                      <td><Link className={s.link} href={`/Finances/Ledger/Reports?tab=ledger&account_id=${l.account_id}`}>{l.account_code} · {l.account_name}</Link>{l.memo ? <div className={s.hint}>{l.memo}</div> : null}</td>
                      <td>{l.idara_code}</td><td title={l.fund_name}>{l.fund_code}{l.donation_type ? <div className={s.hint}>{l.donation_type}</div> : null}</td><td>{l.currency}</td>
                      <td className={s.num}>{fmt(l.debit_minor, { blankZero: true })}</td><td className={s.num}>{fmt(l.credit_minor, { blankZero: true })}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr><td colSpan={4}>Total</td><td className={s.num}>{fmt(drTotal)}</td><td className={s.num}>{fmt(crTotal)}</td></tr></tfoot>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className={s.card}>
        <h2>Audit history</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Reason / detail</th></tr></thead>
            <tbody>
              {d.audit.map((a) => (
                <tr key={a.id}><td>{String(a.created_at).slice(0, 19).replace('T', ' ')}</td><td>{a.user_name || a.user_email}</td><td>{a.action.replace(/_/g, ' ')}</td><td>{a.reason || (a.after_json && a.after_json.length < 300 ? a.after_json : '')}</td></tr>
              ))}
              {d.audit.length === 0 && <tr><td colSpan={4} className={s.muted}>{v.import_batch_id ? 'Imported from the legacy slip register (see migration batch audit).' : 'No events.'}</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {modal === 'reverse' && <ReverseModal v={v} busy={busy} onClose={() => setModal(null)} onSubmit={async (body) => {
        const r = await run(() => api(`vouchers/${v.id}/reverse`, { method: 'POST', body }), (x) => `Reversed by ${x.reversal_no}`);
        if (r?.replacement_id) router.push(`/Finances/Ledger/Voucher?id=${r.replacement_id}`);
      }} />}
      {modal === 'cancel' && <ReasonModal title="Discard this draft?" label="Reason" busy={busy} onClose={() => setModal(null)} onSubmit={(reason) => run(() => api(`vouchers/${v.id}/cancel`, { method: 'POST', body: { reason } }), 'Draft discarded')} />}
      {modal === 'bounce' && <ReasonModal title={d.cheque.direction === 'in' ? 'Cheque bounced' : 'Cheque cancelled'} label="Details" withDate busy={busy} onClose={() => setModal(null)} onSubmit={(reason, date) => run(() => api(`cheques/${d.cheque.id}/bounce`, { method: 'POST', body: { reason, date } }), 'Original document reversed')} />}
      {modal === 'clear' && <ClearModal meta={meta} cheque={d.cheque} busy={busy} onClose={() => setModal(null)} onSubmit={(body) => run(() => api(`cheques/${d.cheque.id}/clear`, { method: 'POST', body }), (r) => `Clearing entry ${r.doc_no} posted`)} />}
    </Shell>
  );
}

function ReverseModal({ v, busy, onClose, onSubmit }) {
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [reason, setReason] = useState('');
  const [replace, setReplace] = useState(true);
  return (
    <div className={s.modal}><div className={s.modalBox}>
      <h2>Reverse {v.doc_no}</h2>
      <p className={s.hint}>A linked reversal document cancels the accounting effect. The original receipt/voucher stays on record. Choose “replace” to open a corrected copy as a new draft.</p>
      <div className={s.formGrid}>
        <div className={s.field}><label className={s.req}>Reversal date</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className={`${s.field} ${s.fieldWide}`}><label className={s.req}>Reason</label><textarea value={reason} onChange={(e) => setReason(e.target.value)} /></div>
        {['IN', 'OUT', 'TRF', 'JV', 'OB'].includes(v.voucher_type) && <label><input type="checkbox" checked={replace} onChange={(e) => setReplace(e.target.checked)} /> Create a replacement draft</label>}
      </div>
      <div className={s.modalActions}><button className={s.btn} onClick={onClose}>Cancel</button><button className={`${s.btn} ${s.btnDanger}`} disabled={busy || !reason.trim()} onClick={() => onSubmit({ date, reason, replace })}>Reverse</button></div>
    </div></div>
  );
}

function ReasonModal({ title, label, withDate, busy, onClose, onSubmit }) {
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'));
  return (
    <div className={s.modal}><div className={s.modalBox}>
      <h2>{title}</h2>
      {withDate && <div className={s.field}><label>Date</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>}
      <div className={s.field}><label className={s.req}>{label}</label><textarea value={reason} onChange={(e) => setReason(e.target.value)} /></div>
      <div className={s.modalActions}><button className={s.btn} onClick={onClose}>Back</button><button className={`${s.btn} ${s.btnDanger}`} disabled={busy || !reason.trim()} onClick={() => onSubmit(reason, date)}>Confirm</button></div>
    </div></div>
  );
}

function ClearModal({ meta, cheque, busy, onClose, onSubmit }) {
  const [date, setDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [bank, setBank] = useState(cheque.bank_account_id ? String(cheque.bank_account_id) : '');
  const banks = (meta?.accounts || []).filter((a) => a.subtype === 'bank' && a.is_active);
  return (
    <div className={s.modal}><div className={s.modalBox}>
      <h2>{cheque.direction === 'in' ? 'Cheque cleared' : 'Cheque presented'}</h2>
      <p className={s.hint}>Posts a clearing entry that moves {fmt(cheque.amount_minor)} {cheque.currency} {cheque.direction === 'in' ? 'from pending cheques into the bank' : 'out of the bank'}.</p>
      <div className={s.formGrid}>
        <div className={s.field}><label>Clearing date</label><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className={s.field}><label className={s.req}>Bank account</label><select value={bank} onChange={(e) => setBank(e.target.value)} disabled={cheque.direction === 'out'}><option value="">Select</option>{banks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
      </div>
      <div className={s.modalActions}><button className={s.btn} onClick={onClose}>Back</button><button className={`${s.btn} ${s.btnPrimary}`} disabled={busy || !bank} onClick={() => onSubmit({ date, bank_account_id: bank })}>Post clearing entry</button></div>
    </div></div>
  );
}
