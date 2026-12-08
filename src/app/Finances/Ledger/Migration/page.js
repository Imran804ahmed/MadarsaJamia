'use client';
import { useCallback, useEffect, useState } from 'react';
import s from '../Ledger.module.css';
import { Shell, api, useMeta, LoadError, fmt, Badge, useToast, downloadCSV, plain } from '../_components/ledger';

const FLAG_HELP = {
  currency_assumed_PKR: 'No currency was stored on old slips; the old dashboard treated every amount as Rs.',
  mapping_unconfirmed: 'Uses a proposed mapping that Finance has not yet confirmed.',
  purpose_ambiguous: 'Purpose is blank or ambiguous — posted to the Unallocated fund / suspense head.',
  purpose_unmapped: 'Purpose has no mapping — posted to the Unallocated fund / suspense head.',
  method_unmapped: 'Payment option unknown — posted to Suspense 1990.',
  cheque_bank_unknown: 'Cheque received with no bank recorded — stays in Pending Cheques until cleared.',
  zero_amount: 'Amount 00 — kept as a cancelled document so the number is preserved.',
  missing_number: 'No receipt number — given LEGACY-<id>.',
  nonstandard_number: 'Range or text receipt number (e.g. "2001 to 2005") preserved as-is.',
  term_unmapped: 'Amount Term not recognised.',
  fx_rate_missing: 'Foreign-currency slip into a PKR account — left as a draft until a rate is entered.',
};

export default function Migration() {
  const { meta, error: metaError } = useMeta();
  const [dry, setDry] = useState(null);
  const [cmp, setCmp] = useState(null);
  const [batches, setBatches] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [toast, toastNode] = useToast();
  const load = useCallback(async () => {
    try {
      const [d, c, b] = await Promise.all([api('migration/dryrun'), api('migration/compare'), api('migration/batches')]);
      setDry(d); setCmp(c); setBatches(b);
    } catch (e) { setError(e); }
  }, []);
  useEffect(() => { if (meta?.user.can.migrate) load(); }, [meta, load]);

  const act = async (fn, msg) => {
    setBusy(true);
    try { const r = await fn(); toast(typeof msg === 'function' ? msg(r) : msg); await load(); } catch (e) { toast(e.message, 'err'); } finally { setBusy(false); }
  };

  if (meta && !meta.user.can.migrate) return <Shell title="Legacy migration" meta={meta}><div className={`${s.alert} ${s.alertErr}`}>You do not have the migration permission.</div></Shell>;
  const active = batches.filter((b) => b.status === 'active');
  const allReconciled = cmp && cmp.rows.every((r) => r.difference_minor === 0 && r.linked_count === r.legacy_count);

  return (
    <Shell title="Legacy migration" subtitle="Old finances_slip records → balanced journal entries. Repeatable until the batch is locked at cutover; legacy records are never changed." meta={meta}
      actions={<>
        <button className={`${s.btn} ${s.btnPrimary}`} disabled={busy || !dry || dry.slip_count === 0} onClick={() => window.confirm(`Import ${dry.slip_count} slip(s) into the ledger as one batch?`) && act(() => api('migration/backfill', { method: 'POST' }), (r) => `Batch ${r.batch_id}: ${r.posted} posted, ${r.cancelled} cancelled, ${r.drafts} drafts`)}>Run backfill</button>
        <button className={s.btn} disabled={busy || !active.length || !allReconciled} title={allReconciled ? '' : 'Comparison must reconcile first'} onClick={() => window.confirm('Lock the backfill? After this, legacy slips that are in the ledger can no longer be edited or re-imported — corrections go through reversals.') && act(() => api('migration/lock', { method: 'POST' }), 'Backfill locked')}>Lock at cutover</button>
      </>}>
      {toastNode}
      <LoadError error={metaError || error} />
      {dry && (
        <div className={s.grid}>
          <div className={s.stat}><div className={s.statLabel}>Legacy slips</div><div className={s.statValue}>{dry.total_slips}</div><div className={s.statSub}>{dry.already_linked} already in the ledger</div></div>
          <div className={s.stat}><div className={s.statLabel}>Waiting to import</div><div className={s.statValue}>{dry.slip_count}</div><div className={s.statSub}>{dry.planned.post} post · {dry.planned.cancel} cancelled · {dry.planned.draft} draft · {dry.planned.errors} errors</div></div>
          <div className={s.stat}><div className={s.statLabel}>Comparison</div><div className={s.statValue}>{allReconciled ? <Badge kind="posted">reconciled</Badge> : <Badge kind="pending_approval">differences</Badge>}</div><div className={s.statSub}>Ledger Dr {fmt(cmp?.ledger_debits_minor)} / Cr {fmt(cmp?.ledger_credits_minor)}</div></div>
        </div>
      )}

      {cmp && (
        <div className={s.card} style={{ marginTop: 16 }}>
          <div className={s.cardHead}><h2>Legacy vs ledger — by idara, C/D and payment option</h2>
            <button className={`${s.btn} ${s.btnSmall}`} onClick={() => downloadCSV('migration-comparison.csv', ['Idara', 'C/D', 'Payment option', 'Legacy count', 'Linked', 'Posted', 'Cancelled', 'Drafts', 'Legacy total', 'Posted total', 'Draft total', 'Difference'], cmp.rows.map((r) => [r.idara, r.mode, r.method, r.legacy_count, r.linked_count, r.posted_count, r.cancelled_count, r.draft_count, plain(r.legacy_total_minor), plain(r.posted_total_minor), plain(r.draft_total_minor), plain(r.difference_minor)]))}>CSV</button></div>
          <div className={s.tableWrap}><table className={s.table}>
            <thead><tr><th>Idara</th><th>C/D</th><th>Payment option</th><th className={s.num}>Legacy #</th><th className={s.num}>Linked #</th><th className={s.num}>Posted / cancelled / draft</th><th className={s.num}>Legacy total</th><th className={s.num}>Posted total</th><th className={s.num}>Difference</th></tr></thead>
            <tbody>{cmp.rows.map((r) => (
              <tr key={r.idara + r.mode + r.method}><td>{r.idara}</td><td>{r.mode}</td><td>{r.method}</td><td className={s.num}>{r.legacy_count}</td><td className={s.num}>{r.linked_count}</td><td className={s.num}>{r.posted_count} / {r.cancelled_count} / {r.draft_count}</td>
                <td className={s.num}>{fmt(r.legacy_total_minor)}</td><td className={s.num}>{fmt(r.posted_total_minor)}</td><td className={s.num}>{r.difference_minor ? <span className={s.neg}>{fmt(r.difference_minor)}</span> : '0'}</td></tr>
            ))}</tbody>
          </table></div>
          <p className={s.hint}>Totals are in each slip&apos;s own amount; old slips have no currency, so all are treated as PKR (see flag below).</p>
        </div>
      )}

      {dry && (
        <div className={s.grid2}>
          <div className={s.card}>
            <h2>Data-quality flags</h2>
            <table className={s.table}><tbody>{Object.entries(dry.flag_counts).map(([k, n]) => (
              <tr key={k}><td><Badge kind="flag">{k.replace(/_/g, ' ')}</Badge></td><td className={s.num}>{n}</td><td className={s.hint}>{FLAG_HELP[k]}</td></tr>
            ))}</tbody></table>
            <h3>Duplicate receipt numbers ({dry.duplicates.length})</h3>
            <table className={s.table}><tbody>{dry.duplicates.map((x) => <tr key={x.id}><td>{x.idara}</td><td>{x.mode}</td><td>{String(x.receipt_no)}</td><td>slips #{x.duplicate_of} and #{x.id}</td></tr>)}</tbody></table>
            <p className={s.hint}>Both are kept with their original number; the second is marked as a historical duplicate.</p>
            {Object.entries(dry.flag_rows).map(([k, list]) => (
              <details key={k} style={{ marginTop: 8 }}>
                <summary>{k.replace(/_/g, ' ')} — {list.length} slip(s)</summary>
                <table className={s.table}><tbody>{list.slice(0, 200).map((r) => <tr key={r.id}><td>#{r.id}</td><td>{r.idara}</td><td>{r.mode}</td><td>{String(r.receipt_no)}</td><td>{r.date}</td><td className={s.num}>{r.amount}</td><td dir="auto">{r.purpose}</td><td>{r.method}</td></tr>)}</tbody></table>
              </details>
            ))}
          </div>
          <div className={s.card}>
            <h2>Batches</h2>
            <table className={s.table}>
              <thead><tr><th>#</th><th>Status</th><th>Created</th><th>Summary</th><th /></tr></thead>
              <tbody>{batches.map((b) => {
                const sm = b.summary_json ? JSON.parse(b.summary_json) : {};
                return (
                  <tr key={b.id}><td>{b.id}</td><td><Badge kind={b.status === 'locked' ? 'posted' : b.status === 'active' ? 'pending_approval' : 'cancelled'}>{b.status}</Badge></td><td>{String(b.created_at).slice(0, 16).replace('T', ' ')}<div className={s.hint}>{b.created_by}</div></td>
                    <td>{sm.slips} slips · {sm.posted} posted · {sm.cancelled} cancelled · {sm.drafts} drafts</td>
                    <td>{b.status === 'active' && <button className={`${s.btn} ${s.btnSmall} ${s.btnDanger}`} disabled={busy} onClick={() => window.confirm(`Remove every voucher created by batch ${b.id}? Legacy slips are not touched.`) && act(() => api('migration/rollback-batch', { method: 'POST', body: { id: b.id } }), 'Batch rolled back')}>Roll back</button>}</td></tr>
                );
              })}</tbody>
            </table>
            <h3>Mapping in use ({dry.mapping_use.length} distinct purposes waiting to import)</h3>
            <div className={s.tableWrap} style={{ maxHeight: 420, overflowY: 'auto' }}><table className={s.table}>
              <thead><tr><th>Idara</th><th>C/D</th><th>Purpose</th><th>→ Fund</th><th>→ Head</th><th className={s.num}>#</th></tr></thead>
              <tbody>{dry.mapping_use.map((m) => <tr key={m.idara + m.mode + m.purpose}><td>{m.idara.split(' ')[0]}</td><td>{m.mode}</td><td dir="auto">{m.purpose || <em>(blank)</em>}</td><td>{m.fund}</td><td>{m.head}{m.flags && <div className={s.hint}>{m.flags.replace(/_/g, ' ')}</div>}</td><td className={s.num}>{m.count}</td></tr>)}</tbody>
            </table></div>
          </div>
        </div>
      )}
    </Shell>
  );
}
