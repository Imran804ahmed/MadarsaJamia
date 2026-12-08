'use client';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import s from '../Ledger.module.css';
import { Shell, api, useMeta, useToast, LoadError, fmt, plain, CURRENCIES, fundLabel, newKey } from '../_components/ledger';

const TYPES = [
  { t: 'IN', title: 'Receipt (IN)', sub: 'Official Receipt — money received' },
  { t: 'OUT', title: 'Payment (OUT)', sub: 'Payment Voucher — money paid' },
  { t: 'TRF', title: 'Transfer', sub: 'Between cash / bank / funds / idare' },
  { t: 'JV', title: 'Journal', sub: 'Accountant adjustment', approver: true },
  { t: 'OB', title: 'Opening balance', sub: 'Balances at cutover', approver: true },
];
const HIDDEN_HEAD_SUBTYPES = ['cash', 'bank', 'cheque_in', 'cheque_out', 'inter_idara', 'fund_transfer', 'fx', 'opening', 'suspense'];

const today = () => new Date().toLocaleDateString('en-CA');
const blank = (type = 'IN') => ({
  voucher_type: type, idara_id: '', voucher_date: today(), party_title: '', party_name: '', party_phone: '', amount: '', currency: 'PKR',
  fx_rate: '', fx_rate_date: '', fund_id: '', donation_type_id: '', head_account_id: '', money_account_id: '', to_money_account_id: '',
  to_idara_id: '', to_fund_id: '', project_id: '', cheque_no: '', cheque_bank: '', cheque_date: '', book_no: '', requested_no: '', narration: '', feedback: '',
  override_reason: '', lines: [],
});

function Field({ label, req, children, wide, hint }) {
  return (
    <div className={`${s.field} ${wide ? s.fieldWide : ''}`}><label className={req ? s.req : undefined}>{label}</label>{children}{hint && <span className={s.hint}>{hint}</span>}</div>
  );
}

export default function Page() {
  return <Suspense><VoucherForm /></Suspense>;
}

function VoucherForm() {
  const router = useRouter();
  const params = useSearchParams();
  const editId = params.get('id');
  const { meta, error: metaError } = useMeta();
  const [form, setForm] = useState(blank(params.get('type') || 'IN'));
  const [preview, setPreview] = useState(null);
  const [previewError, setPreviewError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [idem, setIdem] = useState(newKey);
  const [toast, toastNode] = useToast();
  const [payByCheque, setPayByCheque] = useState(false);
  const timer = useRef(null);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const can = meta?.user?.can || {};
  const createIdaras = useMemo(() => {
    if (!meta) return [];
    const allowed = meta.user.idaras.create;
    return meta.idaras.filter((i) => !allowed || allowed.includes(Number(i.id)));
  }, [meta]);

  // defaults once meta is loaded
  useEffect(() => {
    if (meta && !form.idara_id && createIdaras.length && !editId) setForm((f) => ({ ...f, idara_id: String(createIdaras[0].id) }));
  }, [meta, createIdaras, editId, form.idara_id]);

  // load an existing draft for editing
  useEffect(() => {
    if (!editId) return;
    api(`vouchers/${editId}`).then(({ voucher: v }) => {
      if (!['draft', 'pending_approval'].includes(v.status)) { setLoadError(new Error('Only drafts can be edited. Posted documents are frozen — use Reverse & Replace.')); return; }
      const lines = v.lines_json ? JSON.parse(v.lines_json).map((l) => ({ ...l, debit: l.debit_minor ? plain(l.debit_minor) : '', credit: l.credit_minor ? plain(l.credit_minor) : '' })) : [];
      const str = (x) => (x === null || x === undefined ? '' : String(x));
      setForm({
        ...blank(v.voucher_type), ...Object.fromEntries(Object.keys(blank()).map((k) => [k, str(v[k])])),
        voucher_type: v.voucher_type, amount: v.amount_minor ? plain(v.amount_minor) : '', fx_rate: str(v.fx_rate), lines,
      });
      setPayByCheque(!!v.cheque_no && v.voucher_type === 'OUT');
    }).catch(setLoadError);
  }, [editId]);

  const accounts = meta?.accounts || [];
  const byId = (arr, id) => arr.find((x) => Number(x.id) === Number(id));
  const accIdaraOk = (a, idaraId) => {
    const rows = meta.account_idaras.filter((r) => Number(r.account_id) === Number(a.id));
    return !rows.length || rows.some((r) => Number(r.idara_id) === Number(idaraId));
  };
  const fundsFor = (idaraId) => (meta?.funds || []).filter((f) => f.is_active && (!f.idara_id || Number(f.idara_id) === Number(idaraId)));
  const moneyAccounts = (types) => accounts.filter((a) => a.is_posting && a.is_active && types.includes(a.subtype));
  const fundRules = (fundId) => new Set((meta?.fund_rules || []).filter((r) => Number(r.fund_id) === Number(fundId)).map((r) => Number(r.account_id)));

  const t = form.voucher_type;
  const fund = meta && byId(meta.funds, form.fund_id);
  const money = byId(accounts, form.money_account_id);
  const toMoney = byId(accounts, form.to_money_account_id);
  const head = byId(accounts, form.head_account_id);

  const headOptions = useMemo(() => {
    if (!meta || !form.idara_id) return [];
    const types = t === 'IN' ? ['income', 'liability'] : ['expense', 'asset', 'liability'];
    return accounts.filter((a) => a.is_posting && a.is_active && types.includes(a.type) && !HIDDEN_HEAD_SUBTYPES.includes(a.subtype) && accIdaraOk(a, form.idara_id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta, form.idara_id, t]);

  // OUT: restricted funds list only heads they allow (others need an override)
  const eligible = t === 'OUT' && fund?.restriction === 'restricted' ? fundRules(fund.id) : null;
  const headIneligible = eligible && head && !eligible.has(Number(head.id));
  const needsFx = (() => {
    if (t === 'IN' || t === 'OUT') return money?.currency && money.currency !== form.currency;
    if (t === 'TRF') { const a = money?.currency || form.currency; const b = toMoney?.currency || form.currency; return a !== b; }
    return false;
  })();
  const restrictedOutflow = t === 'TRF' && fund?.restriction === 'restricted' && form.to_fund_id && String(form.to_fund_id) !== String(form.fund_id);

  // donation type -> default income head
  const onDonationType = (id) => {
    const dt = byId(meta.donation_types, id);
    setForm((f) => ({ ...f, donation_type_id: id, head_account_id: dt?.default_income_account_id ? String(dt.default_income_account_id) : f.head_account_id }));
  };

  const payload = () => {
    const p = { ...form };
    if (t === 'OUT' && !payByCheque) { p.cheque_no = ''; p.cheque_date = ''; }
    if (t === 'TRF' && !p.to_idara_id) p.to_idara_id = p.idara_id;
    if (t === 'TRF' && !p.to_fund_id) p.to_fund_id = p.fund_id;
    if (!needsFx && t !== 'TRF') { p.fx_rate = p.fx_rate || ''; }
    return p;
  };

  // live preview of the journal lines
  useEffect(() => {
    if (!meta) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const p = payload();
      const ready = ['JV', 'OB'].includes(t) ? p.lines.length >= 1 : p.idara_id && Number(String(p.amount).replace(/,/g, '')) > 0;
      if (!ready) { setPreview(null); setPreviewError(null); return; }
      api('vouchers/preview', { method: 'POST', body: p }).then((r) => { setPreview(r); setPreviewError(null); }).catch((e) => { setPreview(null); setPreviewError(e.message); });
    }, 350);
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, payByCheque, meta]);

  const submit = async (action) => {
    setBusy(true);
    try {
      const body = { ...payload(), action };
      const r = editId
        ? await api(`vouchers/${editId}`, { method: 'PUT', body })
        : await api('vouchers', { method: 'POST', body, idem });
      setIdem(newKey());
      const msg = r.status === 'posted' ? `Posted ${r.doc_no}` : r.status === 'pending_approval' ? 'Sent for approval' : 'Draft saved';
      toast(msg + (r.warnings?.length ? ` — ${r.warnings.join(' ')}` : ''));
      router.push(`/Finances/Ledger/View?id=${r.id}`);
    } catch (e) {
      toast(e.message, 'err');
    } finally {
      setBusy(false);
    }
  };

  if (!meta) return <Shell title="New entry"><LoadError error={metaError} /></Shell>;
  if (!can.create) return <Shell title="New entry" meta={meta}><div className={`${s.alert} ${s.alertErr}`}>You do not have permission to create finance entries.</div></Shell>;

  const willNeedApproval = preview?.approvalReasons?.length > 0;
  const blocked = preview?.blocks?.length > 0;
  const idaraSelect = (k, label) => (
    <Field label={label} req>
      <select value={form[k]} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value, ...(k === 'idara_id' ? { fund_id: '', head_account_id: '' } : { to_fund_id: '' }) }))}>
        <option value="">Select</option>
        {createIdaras.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
      </select>
    </Field>
  );
  const fundSelect = (k, idaraId, label) => (
    <Field label={label} req hint={k === 'fund_id' && fund?.restriction === 'restricted' ? 'Restricted fund — only configured heads can be charged.' : undefined}>
      <select value={form[k]} onChange={(e) => set(k, e.target.value)}>
        <option value="">Select</option>
        {fundsFor(idaraId).map((f) => <option key={f.id} value={f.id}>{fundLabel(f)}</option>)}
      </select>
    </Field>
  );
  const moneySelect = (k, label, types) => (
    <Field label={label} req>
      <select value={form[k]} onChange={(e) => set(k, e.target.value)}>
        <option value="">Select</option>
        {moneyAccounts(types).map((a) => <option key={a.id} value={a.id}>{a.name}{a.currency ? '' : ' (any currency)'}</option>)}
      </select>
    </Field>
  );

  return (
    <Shell title={editId ? 'Edit draft' : 'New entry'} subtitle="Choose what happened — debit and credit lines are generated for you." meta={meta}>
      {toastNode}
      <LoadError error={loadError} />
      {!editId && (
        <div className={s.typeTabs}>
          {TYPES.filter((x) => !x.approver || can.approve).map((x) => (
            <button key={x.t} type="button" className={`${s.typeTab} ${t === x.t ? s.typeTabActive : ''}`} onClick={() => { setForm({ ...blank(x.t), idara_id: form.idara_id }); setPayByCheque(false); }}>
              <strong>{x.title}</strong><span>{x.sub}</span>
            </button>
          ))}
        </div>
      )}

      <div className={s.grid2}>
        <div className={s.card}>
          <h2>{TYPES.find((x) => x.t === t)?.title}</h2>
          <div className={s.formGrid}>
            {t === 'TRF' ? idaraSelect('idara_id', 'From idara') : idaraSelect('idara_id', 'Idara')}
            <Field label="Date" req><input type="date" value={form.voucher_date} onChange={(e) => set('voucher_date', e.target.value)} /></Field>
            {['IN', 'OUT', 'TRF'].includes(t) && (
              <>
                <Field label="Amount" req><input inputMode="decimal" placeholder="0" value={form.amount} onChange={(e) => set('amount', e.target.value.replace(/[^\d.,]/g, ''))} /></Field>
                <Field label="Currency">
                  <select value={form.currency} onChange={(e) => set('currency', e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
                </Field>
              </>
            )}

            {t === 'IN' && (
              <>
                <Field label="Donor title"><select value={form.party_title} onChange={(e) => set('party_title', e.target.value)}><option value="">—</option>{['Mr.', 'Mrs.', 'Miss.', 'M/s.', 'Mohtarma.'].map((x) => <option key={x}>{x}</option>)}</select></Field>
                <Field label="Received from" req><input value={form.party_name} onChange={(e) => set('party_name', e.target.value)} /></Field>
                <Field label="Phone"><input value={form.party_phone} onChange={(e) => set('party_phone', e.target.value.replace(/\D/g, '').slice(0, 15))} /></Field>
                <Field label="Donation type (Amount Term)">
                  <select value={form.donation_type_id} onChange={(e) => onDonationType(e.target.value)}>
                    <option value="">Select</option>{meta.donation_types.filter((d) => d.is_active).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </Field>
                {fundSelect('fund_id', form.idara_id, 'Fund (Purpose)')}
                <Field label="Income head" req hint="Filled from the donation type; change only if needed.">
                  <select value={form.head_account_id} onChange={(e) => set('head_account_id', e.target.value)}>
                    <option value="">Select</option>{headOptions.map((a) => <option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}
                  </select>
                </Field>
                {moneySelect('money_account_id', 'Received into', ['cash', 'bank', 'cheque_in'])}
                {money?.subtype === 'cheque_in' && (
                  <>
                    <Field label="Cheque no."><input value={form.cheque_no} onChange={(e) => set('cheque_no', e.target.value)} /></Field>
                    <Field label="Drawn on bank"><input value={form.cheque_bank} onChange={(e) => set('cheque_bank', e.target.value)} /></Field>
                    <Field label="Cheque date"><input type="date" value={form.cheque_date} onChange={(e) => set('cheque_date', e.target.value)} /></Field>
                    {moneySelect('to_money_account_id', 'To be deposited in', ['bank'])}
                  </>
                )}
                <Field label="Receipt no. (printed in book)" hint="Leave blank to auto-number. Checked against every used number, including book ranges."><input value={form.requested_no} onChange={(e) => set('requested_no', e.target.value.trim())} /></Field>
                <Field label="Book no." hint="Leave blank to continue the current book."><input value={form.book_no} onChange={(e) => set('book_no', e.target.value)} /></Field>
                <Field label="Feedback on receipt"><select value={form.feedback} onChange={(e) => set('feedback', e.target.value)}><option value="">—</option>{['JAZAKALLAH', 'SHUKRIA', 'THANK YOU'].map((x) => <option key={x}>{x}</option>)}</select></Field>
              </>
            )}

            {t === 'OUT' && (
              <>
                <Field label="Paid to" req><input value={form.party_name} onChange={(e) => set('party_name', e.target.value)} /></Field>
                <Field label="Voucher no." hint="Leave blank to auto-number (e.g. M-73/01)."><input value={form.requested_no} onChange={(e) => set('requested_no', e.target.value.trim())} /></Field>
                <Field label="Phone"><input value={form.party_phone} onChange={(e) => set('party_phone', e.target.value.replace(/\D/g, '').slice(0, 15))} /></Field>
                {fundSelect('fund_id', form.idara_id, 'Charge to fund')}
                <Field label="Expense / payment head" req hint={eligible ? (eligible.size ? 'Eligible heads for this restricted fund are listed first.' : 'No heads configured for this fund — every payment needs approval.') : undefined}>
                  <select value={form.head_account_id} onChange={(e) => set('head_account_id', e.target.value)}>
                    <option value="">Select</option>
                    {eligible && <optgroup label="Eligible for this fund">{headOptions.filter((a) => eligible.has(Number(a.id))).map((a) => <option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}</optgroup>}
                    <optgroup label={eligible ? 'Other heads (need approval)' : 'Heads'}>
                      {headOptions.filter((a) => !eligible || !eligible.has(Number(a.id))).map((a) => <option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}
                    </optgroup>
                  </select>
                </Field>
                {moneySelect('money_account_id', 'Paid from', ['cash', 'bank'])}
                {money?.subtype === 'bank' && (
                  <Field label="Pay by cheque?">
                    <select value={payByCheque ? '1' : ''} onChange={(e) => setPayByCheque(!!e.target.value)}><option value="">No — transfer / online</option><option value="1">Yes — cheque</option></select>
                  </Field>
                )}
                {payByCheque && money?.subtype === 'bank' && (
                  <>
                    <Field label="Cheque no." req><input value={form.cheque_no} onChange={(e) => set('cheque_no', e.target.value)} /></Field>
                    <Field label="Cheque date"><input type="date" value={form.cheque_date} onChange={(e) => set('cheque_date', e.target.value)} /></Field>
                  </>
                )}
              </>
            )}

            {t === 'TRF' && (
              <>
                {fundSelect('fund_id', form.idara_id, 'From fund')}
                {moneySelect('money_account_id', 'From account', ['cash', 'bank', 'cheque_in'])}
                <Field label="To idara">
                  <select value={form.to_idara_id} onChange={(e) => setForm((f) => ({ ...f, to_idara_id: e.target.value, to_fund_id: '' }))}>
                    <option value="">Same idara</option>{createIdaras.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </select>
                </Field>
                <Field label="To fund">
                  <select value={form.to_fund_id} onChange={(e) => set('to_fund_id', e.target.value)}>
                    <option value="">Same fund</option>{fundsFor(form.to_idara_id || form.idara_id).map((f) => <option key={f.id} value={f.id}>{fundLabel(f)}</option>)}
                  </select>
                </Field>
                {moneySelect('to_money_account_id', 'To account', ['cash', 'bank'])}
              </>
            )}

            {needsFx && (
              <>
                <Field label="Exchange rate" req hint={t === 'TRF' ? `${toMoney?.currency || form.currency} per 1 ${money?.currency || form.currency}` : `${money?.currency} per 1 ${form.currency}`}>
                  <input inputMode="decimal" value={form.fx_rate} onChange={(e) => set('fx_rate', e.target.value.replace(/[^\d.]/g, ''))} />
                </Field>
                <Field label="Rate date"><input type="date" value={form.fx_rate_date} onChange={(e) => set('fx_rate_date', e.target.value)} /></Field>
              </>
            )}

            {['IN', 'OUT'].includes(t) && meta.projects.length > 0 && (
              <Field label="Branch / project (optional)">
                <select value={form.project_id} onChange={(e) => set('project_id', e.target.value)}>
                  <option value="">—</option>{meta.projects.filter((p) => p.is_active && (!p.idara_id || Number(p.idara_id) === Number(form.idara_id))).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
            )}
            <Field label="Narration" wide><input value={form.narration} onChange={(e) => set('narration', e.target.value)} placeholder="What is this for?" /></Field>
            {(headIneligible || restrictedOutflow || (previewError && /override reason|needs a reason/.test(previewError))) && (
              <Field label="Override reason (sent for approval)" req wide>
                <textarea value={form.override_reason} onChange={(e) => set('override_reason', e.target.value)} placeholder="Why must this restricted money be used this way?" />
              </Field>
            )}
          </div>

          {['JV', 'OB'].includes(t) && <LinesEditor meta={meta} form={form} setForm={setForm} fundsFor={fundsFor} />}
        </div>

        <div className={s.card}>
          <h2>Journal preview</h2>
          {previewError && <div className={`${s.alert} ${s.alertErr}`}>{previewError}</div>}
          {!preview && !previewError && <p className={s.muted}>Fill in the form to see the debit and credit lines.</p>}
          {preview && (
            <>
              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead><tr><th>Account</th><th>Idara</th><th>Fund</th><th>Cur</th><th className={s.num}>Debit</th><th className={s.num}>Credit</th></tr></thead>
                  <tbody>
                    {preview.lines.map((l, k) => (
                      <tr key={k}><td>{l.account.code} · {l.account.name}{l.memo ? <div className={s.hint}>{l.memo}</div> : null}</td><td>{l.idara.code}</td><td>{l.fund?.code}</td><td>{l.currency}</td>
                        <td className={s.num}>{fmt(l.debit_minor, { blankZero: true })}</td><td className={s.num}>{fmt(l.credit_minor, { blankZero: true })}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {preview.blocks.map((b, k) => <div key={k} className={`${s.alert} ${s.alertErr}`} style={{ marginTop: 10 }}>{b}</div>)}
              {preview.warnings.map((w, k) => <div key={k} className={`${s.alert} ${s.alertWarn}`} style={{ marginTop: 10 }}>{w}</div>)}
              {willNeedApproval && <div className={`${s.alert} ${s.alertInfo}`} style={{ marginTop: 10 }}>Needs approval: {preview.approvalReasons.join('; ')}</div>}
            </>
          )}
          <div className={s.modalActions}>
            <button type="button" className={s.btn} disabled={busy} onClick={() => submit('draft')}>Save draft</button>
            <button type="button" className={`${s.btn} ${s.btnPrimary}`} disabled={busy || blocked || !preview || !can.post} onClick={() => submit('post')}>
              {busy ? 'Saving…' : willNeedApproval ? 'Submit for approval' : t === 'IN' ? 'Post & issue receipt' : 'Post'}
            </button>
          </div>
          {!can.post && <p className={s.hint}>You can save drafts; someone with posting rights must post them.</p>}
          <p className={s.hint}>The document number is allocated when the entry is posted.</p>
        </div>
      </div>
    </Shell>
  );
}

function LinesEditor({ meta, form, setForm, fundsFor }) {
  const lines = form.lines || [];
  const update = (k, patch) => setForm((f) => ({ ...f, lines: f.lines.map((l, i) => (i === k ? { ...l, ...patch } : l)) }));
  const add = () => setForm((f) => ({ ...f, lines: [...(f.lines || []), { account_id: '', idara_id: f.idara_id, fund_id: '', currency: 'PKR', debit: '', credit: '', memo: '' }] }));
  const remove = (k) => setForm((f) => ({ ...f, lines: f.lines.filter((_, i) => i !== k) }));
  const accts = meta.accounts.filter((a) => a.is_posting && a.is_active && (form.voucher_type !== 'OB' || !['income', 'expense'].includes(a.type)));
  return (
    <>
      <h3>Lines {form.voucher_type === 'OB' && <span className={s.hint}>— enter asset/liability balances; the fund balance line is added automatically</span>}</h3>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead><tr><th>Account</th><th>Idara</th><th>Fund</th><th>Cur</th><th>Debit</th><th>Credit</th><th>Memo</th><th /></tr></thead>
          <tbody>
            {lines.map((l, k) => (
              <tr key={k}>
                <td><select value={l.account_id || ''} onChange={(e) => update(k, { account_id: e.target.value })}><option value="">—</option>{accts.map((a) => <option key={a.id} value={a.id}>{a.code} {a.name}</option>)}</select></td>
                <td><select value={l.idara_id || ''} onChange={(e) => update(k, { idara_id: e.target.value, fund_id: '' })}>{meta.idaras.map((i) => <option key={i.id} value={i.id}>{i.code}</option>)}</select></td>
                <td><select value={l.fund_id || ''} onChange={(e) => update(k, { fund_id: e.target.value })}><option value="">—</option>{fundsFor(l.idara_id).map((f) => <option key={f.id} value={f.id}>{f.code}</option>)}</select></td>
                <td><select value={l.currency} onChange={(e) => update(k, { currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></td>
                <td><input style={{ width: 110 }} value={l.debit || ''} onChange={(e) => update(k, { debit: e.target.value.replace(/[^\d.,]/g, ''), credit: '' })} /></td>
                <td><input style={{ width: 110 }} value={l.credit || ''} onChange={(e) => update(k, { credit: e.target.value.replace(/[^\d.,]/g, ''), debit: '' })} /></td>
                <td><input value={l.memo || ''} onChange={(e) => update(k, { memo: e.target.value })} /></td>
                <td><button type="button" className={`${s.btn} ${s.btnSmall}`} onClick={() => remove(k)}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className={s.btn} style={{ marginTop: 8 }} onClick={add}>+ Add line</button>
    </>
  );
}
