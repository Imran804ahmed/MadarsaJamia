'use client';
import { useEffect, useMemo, useState } from 'react';
import s from '../Ledger.module.css';
import { Shell, api, useMeta, LoadError, useToast, Badge, plain } from '../_components/ledger';

const TABS = [['controls', 'Cutover & controls'], ['periods', 'Periods'], ['mappings', 'Legacy mappings'], ['accounts', 'Chart of accounts'], ['funds', 'Funds & eligible heads'], ['permissions', 'Permissions'], ['series', 'Number series']];
const ACTIONS = ['*', 'view', 'create', 'post', 'approve', 'reverse', 'export', 'cheque', 'recon', 'period', 'setup', 'migrate', 'delete_legacy'];

export default function Setup() {
  const { meta, error: metaError, reload } = useMeta();
  const [tab, setTab] = useState('controls');
  const [extra, setExtra] = useState(null);
  const [toast, toastNode] = useToast();
  const loadExtra = () => api('setup').then(setExtra).catch((e) => toast(e.message, 'err'));
  useEffect(() => { if (meta) loadExtra(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [meta]);

  const save = async (kind, body, msg = 'Saved') => {
    try { const r = await api(`setup/${kind}`, { method: 'POST', body }); toast(msg); await reload(); await loadExtra(); return r; }
    catch (e) { toast(e.message, 'err'); return null; }
  };
  const canSetup = meta?.user.can.setup;

  return (
    <Shell title="Finance setup" subtitle={canSetup ? 'Changes are audited.' : 'Read-only — you do not have the setup permission.'} meta={meta}>
      {toastNode}
      <LoadError error={metaError} />
      <div className={s.tabs}>{TABS.map(([k, l]) => <button key={k} className={`${s.tab} ${tab === k ? s.tabActive : ''}`} onClick={() => setTab(k)}>{l}</button>)}</div>
      {meta && tab === 'controls' && <Controls meta={meta} save={save} canSetup={canSetup} />}
      {meta && tab === 'periods' && <Periods meta={meta} toast={toast} />}
      {meta && extra && tab === 'mappings' && <Mappings meta={meta} maps={extra.legacy_maps} save={save} canSetup={canSetup} />}
      {meta && tab === 'accounts' && <Accounts meta={meta} save={save} canSetup={canSetup} />}
      {meta && tab === 'funds' && <Funds meta={meta} save={save} canSetup={canSetup} />}
      {meta && extra && tab === 'permissions' && <Permissions meta={meta} perms={extra.permissions} save={save} canSetup={canSetup} />}
      {meta && tab === 'series' && <Series meta={meta} save={save} canSetup={canSetup} />}
    </Shell>
  );
}

function Controls({ meta, save, canSetup }) {
  const st = meta.settings;
  const [v, setV] = useState({ ...st, approval_threshold_minor: st.approval_threshold_minor ? plain(st.approval_threshold_minor) : '' });
  const toggle = (k, label, hint) => (
    <label style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 10 }}>
      <input type="checkbox" disabled={!canSetup} checked={v[k] === '1'} onChange={(e) => setV({ ...v, [k]: e.target.checked ? '1' : '0' })} />
      <span><strong>{label}</strong>{hint && <div className={s.hint}>{hint}</div>}</span>
    </label>
  );
  return (
    <div className={s.grid2}>
      <div className={s.card}>
        <h2>Cutover</h2>
        <div className={s.field} style={{ maxWidth: 260, marginBottom: 12 }}><label>Opening balance date</label><input type="date" disabled={!canSetup} value={v.opening_balance_date || ''} onChange={(e) => setV({ ...v, opening_balance_date: e.target.value })} /><span className={s.hint}>Day before the first portal slip (2025-12-24). Historical slips after this date are backfilled; balances before it come from opening-balance vouchers.</span></div>
        {toggle('opening_balances_confirmed', 'Opening balances entered and confirmed by Finance', 'Required before dashboards can switch to the ledger.')}
        {toggle('legacy_autopost', 'Auto-post slips saved from the old receipt form', 'Confirmed mappings post straight to the ledger; anything unconfirmed becomes a draft for review.')}
        {toggle('ledger_live', 'Ledger is the official source for dashboards', 'Switch only after the migration comparison reconciles and the backfill is locked.')}
      </div>
      <div className={s.card}>
        <h2>Controls</h2>
        <div className={s.field} style={{ maxWidth: 260, marginBottom: 12 }}><label>Approval needed for payments / transfers at or above (PKR)</label><input disabled={!canSetup} value={v.approval_threshold_minor || ''} placeholder="No threshold" onChange={(e) => setV({ ...v, approval_threshold_minor: e.target.value.replace(/[^\d.,]/g, '') })} /></div>
        {toggle('segregate_approval', 'Approver must be a different user from the preparer')}
        {toggle('block_insufficient_fund', 'Block payments that exceed the fund’s available balance', 'Otherwise a warning is shown.')}
        {toggle('block_insufficient_account', 'Block payments that exceed the cash/bank account balance', 'Otherwise a warning is shown.')}
        <p className={s.hint}>Restricted-fund overrides, journals and opening balances always require approval.</p>
      </div>
      {canSetup && <div><button className={`${s.btn} ${s.btnPrimary}`} onClick={() => {
        const keys = ['opening_balance_date', 'opening_balances_confirmed', 'legacy_autopost', 'ledger_live', 'approval_threshold_minor', 'segregate_approval', 'block_insufficient_fund', 'block_insufficient_account'];
        save('settings', Object.fromEntries(keys.filter((k) => (v[k] ?? '') !== (k === 'approval_threshold_minor' ? (st[k] ? plain(st[k]) : '') : (st[k] ?? ''))).map((k) => [k, v[k] ?? ''])), 'Settings saved');
      }}>Save settings</button></div>}
    </div>
  );
}

function Periods({ meta, toast }) {
  const [rows, setRows] = useState([]);
  const [month, setMonth] = useState('');
  const load = () => api('periods').then(setRows).catch((e) => toast(e.message, 'err'));
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  const change = async (m, status) => {
    const reason = status === 'open' ? window.prompt(`Reason for reopening ${m}:`) : null;
    if (status === 'open' && !reason) return;
    try { setRows(await api('periods', { method: 'POST', body: { month: m, status, reason } })); toast(status === 'closed' ? `${m} closed` : `${m} reopened`); } catch (e) { toast(e.message, 'err'); }
  };
  return (
    <div className={s.card}>
      <h2>Accounting periods</h2>
      <p className={s.hint}>Posting, reversing or clearing into a closed month is refused. Reopening needs a reason and is audited.</p>
      {meta.user.can.period && <div className={s.filters} style={{ marginBottom: 12 }}><div className={s.field}><label>Month</label><input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></div><button className={`${s.btn} ${s.btnPrimary}`} disabled={!month} onClick={() => change(month, 'closed')}>Close month</button></div>}
      <table className={s.table}>
        <thead><tr><th>Month</th><th>Status</th><th>Closed</th><th>Reopened</th><th /></tr></thead>
        <tbody>{rows.map((p) => (
          <tr key={p.id}><td>{p.period_start.slice(0, 7)}</td><td><Badge kind={p.status === 'closed' ? 'reversed' : 'posted'}>{p.status}</Badge></td>
            <td>{p.closed_by} {p.closed_at ? String(p.closed_at).slice(0, 10) : ''}</td><td>{p.reopened_by ? `${p.reopened_by}: ${p.reopen_reason}` : ''}</td>
            <td>{meta.user.can.period && <button className={`${s.btn} ${s.btnSmall}`} onClick={() => change(p.period_start.slice(0, 7), p.status === 'closed' ? 'open' : 'closed')}>{p.status === 'closed' ? 'Reopen' : 'Close'}</button>}</td></tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function Mappings({ meta, maps, save, canSetup }) {
  const [filter, setFilter] = useState('');
  const [edits, setEdits] = useState({});
  const idaraCode = (id) => meta.idaras.find((i) => Number(i.id) === Number(id))?.code;
  const rows = maps.filter((m) => !filter || m.status === filter || m.field === filter);
  const val = (m, k) => (edits[m.id]?.[k] ?? m[k] ?? '');
  const set = (m, k, x) => setEdits({ ...edits, [m.id]: { ...edits[m.id], [k]: x } });
  return (
    <div className={s.card}>
      <div className={s.cardHead}><h2>Legacy value mapping</h2>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">All</option><option value="proposed">Proposed (to confirm)</option><option value="ambiguous">Ambiguous</option><option value="confirmed">Confirmed</option><option value="purpose">Purpose</option><option value="term">Amount Term</option><option value="method">Payment option</option></select>
      </div>
      <p className={s.hint}>How each old Purpose / Amount Term / Payment option maps to fund, head and account. Original text stays searchable on every document. Ambiguous values are posted to suspense / unallocated until confirmed; after changing a mapping, roll back and re-run the (pre-cutover) backfill.</p>
      <div className={s.tableWrap}><table className={s.table}>
        <thead><tr><th>Idara</th><th>Field</th><th>C/D</th><th>Original value</th><th>Fund</th><th>Head / account</th><th>Donation type</th><th>Status</th><th>Note</th><th /></tr></thead>
        <tbody>{rows.map((m) => (
          <tr key={m.id}>
            <td>{idaraCode(m.idara_id)}</td><td>{m.field}</td><td>{m.pay_mode}</td><td dir="auto">{m.raw_value || <em className={s.muted}>(blank)</em>}</td>
            <td>{m.field === 'purpose' && <select disabled={!canSetup} value={val(m, 'fund_id')} onChange={(e) => set(m, 'fund_id', e.target.value)}><option value="">—</option>{meta.funds.filter((f) => !f.idara_id || Number(f.idara_id) === Number(m.idara_id)).map((f) => <option key={f.id} value={f.id}>{f.code}</option>)}</select>}</td>
            <td>{m.field !== 'term' && <select disabled={!canSetup} value={val(m, 'account_id')} onChange={(e) => set(m, 'account_id', e.target.value)}><option value="">—</option>{meta.accounts.filter((a) => a.is_posting).map((a) => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}</select>}</td>
            <td>{m.field === 'term' && <select disabled={!canSetup} value={val(m, 'donation_type_id')} onChange={(e) => set(m, 'donation_type_id', e.target.value)}><option value="">—</option>{meta.donation_types.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>}</td>
            <td><select disabled={!canSetup} value={val(m, 'status')} onChange={(e) => set(m, 'status', e.target.value)}><option>proposed</option><option>confirmed</option><option>ambiguous</option></select></td>
            <td style={{ minWidth: 180 }}>{m.note}</td>
            <td>{canSetup && edits[m.id] && <button className={`${s.btn} ${s.btnSmall} ${s.btnPrimary}`} onClick={async () => { if (await save('legacy-map', { ...m, ...edits[m.id] })) setEdits({ ...edits, [m.id]: undefined }); }}>Save</button>}</td>
          </tr>
        ))}</tbody>
      </table></div>
      {canSetup && <button className={s.btn} style={{ marginTop: 10 }} onClick={async () => {
        const proposed = maps.filter((m) => m.status === 'proposed');
        if (!window.confirm(`Mark all ${proposed.length} proposed mappings as confirmed? Review them first.`)) return;
        for (const m of proposed) await save('legacy-map', { ...m, status: 'confirmed' }, `Confirmed ${proposed.length}`);
      }}>Confirm all proposed…</button>}
    </div>
  );
}

function Accounts({ meta, save, canSetup }) {
  const [edit, setEdit] = useState(null);
  const byParent = useMemo(() => {
    const m = {};
    for (const a of meta.accounts) (m[a.parent_id || 0] = m[a.parent_id || 0] || []).push(a);
    return m;
  }, [meta]);
  const idaraOf = (a) => meta.account_idaras.filter((r) => Number(r.account_id) === Number(a.id)).map((r) => Number(r.idara_id));
  const rows = [];
  const walk = (pid, depth) => (byParent[pid] || []).forEach((a) => { rows.push([a, depth]); walk(a.id, depth + 1); });
  walk(0, 0);
  return (
    <div className={s.grid2}>
      <div className={s.card}>
        <div className={s.cardHead}><h2>Chart of accounts</h2>{canSetup && <button className={s.btn} onClick={() => setEdit({ code: '', name: '', type: 'expense', is_posting: 1, is_active: 1, idara_ids: [] })}>+ Account</button>}</div>
        <div className={s.tableWrap}><table className={s.table}>
          <thead><tr><th>Code</th><th>Name</th><th>Type</th><th>Kind</th><th>Idare</th><th /></tr></thead>
          <tbody>{rows.map(([a, depth]) => (
            <tr key={a.id} style={{ opacity: a.is_active ? 1 : 0.5 }}>
              <td style={{ fontWeight: a.is_posting ? 400 : 800 }}>{a.code}</td>
              <td style={{ paddingLeft: 10 + depth * 18, fontWeight: a.is_posting ? 400 : 800 }}>{a.name}{a.name_ur ? <span className={s.hint}> · {a.name_ur}</span> : ''}</td>
              <td>{a.type}</td><td>{a.subtype || (a.is_posting ? '' : 'heading')}{a.currency ? ` · ${a.currency}` : ''}</td>
              <td>{idaraOf(a).map((i) => meta.idaras.find((x) => Number(x.id) === i)?.code).join(', ') || 'all'}</td>
              <td>{canSetup && <button className={`${s.btn} ${s.btnSmall}`} onClick={() => setEdit({ ...a, idara_ids: idaraOf(a) })}>Edit</button>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </div>
      {edit && (
        <div className={s.card}>
          <h2>{edit.id ? `Edit ${edit.code}` : 'New account'}</h2>
          <div className={s.formGrid}>
            {[['code', 'Code'], ['name', 'Name'], ['name_ur', 'Urdu name'], ['legacy_label', 'Legacy label']].map(([k, l]) => <div key={k} className={s.field}><label>{l}</label><input value={edit[k] || ''} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /></div>)}
            <div className={s.field}><label>Type</label><select value={edit.type} onChange={(e) => setEdit({ ...edit, type: e.target.value })}>{['asset', 'liability', 'net_assets', 'income', 'expense'].map((t) => <option key={t}>{t}</option>)}</select></div>
            <div className={s.field}><label>Kind</label><select value={edit.subtype || ''} onChange={(e) => setEdit({ ...edit, subtype: e.target.value })}><option value="">ordinary</option>{['cash', 'bank', 'cheque_in', 'cheque_out', 'fixed_asset', 'cwip', 'suspense'].map((t) => <option key={t}>{t}</option>)}</select></div>
            <div className={s.field}><label>Parent heading</label><select value={edit.parent_id || ''} onChange={(e) => setEdit({ ...edit, parent_id: e.target.value })}><option value="">—</option>{meta.accounts.filter((a) => !a.is_posting).map((a) => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}</select></div>
            <div className={s.field}><label>Fixed currency</label><select value={edit.currency || ''} onChange={(e) => setEdit({ ...edit, currency: e.target.value })}><option value="">none</option>{['PKR', 'USD', 'AED', 'SAR', 'GBP', 'EUR'].map((c) => <option key={c}>{c}</option>)}</select></div>
            <label><input type="checkbox" checked={!!edit.is_posting} onChange={(e) => setEdit({ ...edit, is_posting: e.target.checked ? 1 : 0 })} /> Posting account</label>
            <label><input type="checkbox" checked={!!edit.is_active} onChange={(e) => setEdit({ ...edit, is_active: e.target.checked ? 1 : 0 })} /> Active</label>
          </div>
          <h3>Available to</h3>
          {meta.idaras.map((i) => <label key={i.id} style={{ marginRight: 12 }}><input type="checkbox" checked={edit.idara_ids.includes(Number(i.id))} onChange={(e) => setEdit({ ...edit, idara_ids: e.target.checked ? [...edit.idara_ids, Number(i.id)] : edit.idara_ids.filter((x) => x !== Number(i.id)) })} /> {i.name}</label>)}
          <p className={s.hint}>None ticked = all idare.</p>
          <div className={s.modalActions}><button className={s.btn} onClick={() => setEdit(null)}>Close</button><button className={`${s.btn} ${s.btnPrimary}`} onClick={async () => { if (await save('account', edit)) setEdit(null); }}>Save</button></div>
        </div>
      )}
    </div>
  );
}

function Funds({ meta, save, canSetup }) {
  const [edit, setEdit] = useState(null);
  const rulesOf = (f) => meta.fund_rules.filter((r) => Number(r.fund_id) === Number(f.id)).map((r) => Number(r.account_id));
  const heads = meta.accounts.filter((a) => a.is_posting && ['expense', 'asset', 'liability'].includes(a.type) && !['cash', 'bank', 'cheque_in', 'cheque_out', 'inter_idara', 'suspense'].includes(a.subtype));
  return (
    <div className={s.grid2}>
      <div className={s.card}>
        <div className={s.cardHead}><h2>Funds</h2>{canSetup && <button className={s.btn} onClick={() => setEdit({ code: '', name: '', idara_id: '', restriction: 'restricted', is_active: 1, head_ids: [] })}>+ Fund</button>}</div>
        <div className={s.tableWrap}><table className={s.table}>
          <thead><tr><th>Code</th><th>Name</th><th>Idara</th><th>Type</th><th>Eligible heads</th><th /></tr></thead>
          <tbody>{meta.funds.map((f) => (
            <tr key={f.id} style={{ opacity: f.is_active ? 1 : 0.5 }}>
              <td>{f.code}</td><td>{f.name}{f.legacy_label ? <div className={s.hint} dir="auto">{f.legacy_label}</div> : null}</td>
              <td>{meta.idaras.find((i) => Number(i.id) === Number(f.idara_id))?.code || 'all'}</td>
              <td>{f.restriction === 'restricted' ? <Badge kind="pending_approval">restricted</Badge> : <Badge kind="draft">general</Badge>}</td>
              <td className={s.hint}>{f.restriction === 'restricted' ? (rulesOf(f).map((id) => meta.accounts.find((a) => Number(a.id) === id)?.code).join(', ') || 'none — all spending needs approval') : 'any'}</td>
              <td>{canSetup && <button className={`${s.btn} ${s.btnSmall}`} onClick={() => setEdit({ ...f, head_ids: rulesOf(f) })}>Edit</button>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </div>
      {edit && (
        <div className={s.card}>
          <h2>{edit.id ? `Edit ${edit.code}` : 'New fund'}</h2>
          <div className={s.formGrid}>
            {[['code', 'Code'], ['name', 'Name'], ['legacy_label', 'Legacy purpose label']].map(([k, l]) => <div key={k} className={s.field}><label>{l}</label><input value={edit[k] || ''} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /></div>)}
            <div className={s.field}><label>Idara</label><select value={edit.idara_id || ''} onChange={(e) => setEdit({ ...edit, idara_id: e.target.value })}><option value="">All idare</option>{meta.idaras.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></div>
            <div className={s.field}><label>Type</label><select value={edit.restriction} onChange={(e) => setEdit({ ...edit, restriction: e.target.value })}><option value="general">General</option><option value="restricted">Restricted</option></select></div>
            <label><input type="checkbox" checked={!!edit.is_active} onChange={(e) => setEdit({ ...edit, is_active: e.target.checked ? 1 : 0 })} /> Active</label>
          </div>
          {edit.restriction === 'restricted' && (
            <>
              <h3>Heads this fund may be charged with</h3>
              <div style={{ columns: 2, fontSize: 13 }}>{heads.map((h) => <label key={h.id} style={{ display: 'block' }}><input type="checkbox" checked={edit.head_ids.includes(Number(h.id))} onChange={(e) => setEdit({ ...edit, head_ids: e.target.checked ? [...edit.head_ids, Number(h.id)] : edit.head_ids.filter((x) => x !== Number(h.id)) })} /> {h.code} {h.name}</label>)}</div>
            </>
          )}
          <div className={s.modalActions}><button className={s.btn} onClick={() => setEdit(null)}>Close</button><button className={`${s.btn} ${s.btnPrimary}`} onClick={async () => { if (await save('fund', edit)) setEdit(null); }}>Save</button></div>
        </div>
      )}
    </div>
  );
}

function Permissions({ meta, perms, save, canSetup }) {
  const [p, setP] = useState({ role: '', action: 'view', idara_id: '' });
  return (
    <div className={s.card}>
      <h2>Finance permissions by role</h2>
      <p className={s.hint}>Roles are the values in each user&apos;s role list (Management → users), e.g. admin, editorFin. Add a new role such as <code>finWelfare</code> to a user, then grant it actions limited to one idara.</p>
      {canSetup && (
        <div className={s.filters} style={{ marginBottom: 12 }}>
          <div className={s.field}><label>Role</label><input value={p.role} onChange={(e) => setP({ ...p, role: e.target.value.trim() })} /></div>
          <div className={s.field}><label>Action</label><select value={p.action} onChange={(e) => setP({ ...p, action: e.target.value })}>{ACTIONS.map((a) => <option key={a}>{a}</option>)}</select></div>
          <div className={s.field}><label>Idara</label><select value={p.idara_id} onChange={(e) => setP({ ...p, idara_id: e.target.value })}><option value="">All idare</option>{meta.idaras.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></div>
          <button className={`${s.btn} ${s.btnPrimary}`} disabled={!p.role} onClick={() => save('permission', p, 'Permission granted')}>Grant</button>
        </div>
      )}
      <table className={s.table}>
        <thead><tr><th>Role</th><th>Action</th><th>Idara</th><th /></tr></thead>
        <tbody>{perms.map((x) => (
          <tr key={x.id}><td>{x.role}</td><td>{x.action === '*' ? 'everything' : x.action}</td><td>{meta.idaras.find((i) => Number(i.id) === Number(x.idara_id))?.name || 'all'}</td>
            <td>{canSetup && <button className={`${s.btn} ${s.btnSmall} ${s.btnDanger}`} onClick={() => save('permission', { ...x, remove: true }, 'Permission removed')}>Remove</button>}</td></tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function Series({ meta, save, canSetup }) {
  return (
    <div className={s.card}>
      <h2>Document number series</h2>
      <p className={s.hint}>Numbers are allocated at posting under a database lock, continue from the highest historical number, and skip any number already typed on the old form.</p>
      <table className={s.table}>
        <thead><tr><th>Idara</th><th>Document</th><th>Format</th><th>Next number</th><th>Current book</th><th /></tr></thead>
        <tbody>{meta.series.map((x) => (
          <tr key={x.id}><td>{meta.idaras.find((i) => Number(i.id) === Number(x.idara_id))?.code}</td><td>{x.doc_type}</td><td><code>{x.format}</code></td><td>{x.next_number}</td><td>{x.current_book || '—'}</td>
            <td>{canSetup && x.doc_type === 'IN' && <button className={`${s.btn} ${s.btnSmall}`} onClick={() => { const b = window.prompt('New receipt book number:', x.current_book || ''); if (b) save('series-book', { series_id: x.id, book: b }, 'Book updated'); }}>Start new book</button>}</td></tr>
        ))}</tbody>
      </table>
    </div>
  );
}
