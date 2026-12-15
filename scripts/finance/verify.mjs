#!/usr/bin/env node
// End-to-end verification of the finance ledger against an ISOLATED clone database.
//   node scripts/finance/verify.mjs [--db jamia_fin_e2e]
// Clones finances_slip/login/sessions from DATABASE_NAME into the target, applies the schema,
// backfills, then exercises posting rules and controls. Never touches the source database.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connect, applySchema } from './migrate.mjs';
import { loadUserPermissions, loadRefs } from '../../lib/finance/core.mjs';
import { saveDraft, postVoucher, reverseVoucher, clearCheque, previewVoucher, assertBalanced } from '../../lib/finance/posting.mjs';
import { backfill, compareTotals, lockBatches, syncLegacySlip } from '../../lib/finance/legacy.mjs';
import { balances, trialBalance, incomeExpense, financialPosition, fundMovement, register, generalLedger } from '../../lib/finance/reports.mjs';
import { createStatement, setMatches, addItem, getReconciliation } from '../../lib/finance/recon.mjs';
import { setPeriodStatus, updateSettings } from '../../lib/finance/admin.mjs';
import { setSetting } from '../../lib/finance/core.mjs';
import { createTransfer } from '../../lib/finance/transfer.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const i = process.argv.indexOf('--db');
const target = i > 0 ? process.argv[i + 1] : 'jamia_fin_e2e';
execFileSync(process.execPath, [path.join(here, 'clone-db.mjs'), target], { stdio: 'inherit' });
const db = await connect(target);

let pass = 0; let fail = 0;
const results = [];
async function test(name, fn) {
  try { await fn(); pass++; results.push(['PASS', name]); console.log(`  PASS  ${name}`); }
  catch (e) { fail++; results.push(['FAIL', name, e.message]); console.log(`  FAIL  ${name}\n        ${e.stack?.split('\n').slice(0, 3).join('\n        ')}`); }
}
const eq = (a, b, msg) => { if (a !== b) throw new Error(`${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`); };
const ok = (c, msg) => { if (!c) throw new Error(msg); };
async function rejects(p, re, msg) {
  try { await p; } catch (e) { if (re && !re.test(e.message)) throw new Error(`${msg}: wrong error "${e.message}"`); return e; }
  throw new Error(`${msg}: expected rejection`);
}

await applySchema(db);
const refs = await loadRefs(db);
const A = (code) => refs.accountByCode.get(code).id;
const F = (code) => refs.fundByCode.get(code).id;
const I = (code) => refs.idaraByCode.get(code).id;
const DT = (code) => refs.donationTypes.find((d) => d.code === code).id;

await db.query("INSERT INTO fin_role_permission (role, action, idara_id) VALUES ('finWelfare','view',?),('finWelfare','create',?),('finWelfare','post',?)", [I('FKW'), I('FKW'), I('FKW')]);
const user = (email, roll) => loadUserPermissions(db, { email_id: email, user_name: email.split('@')[0], user_roll: roll });
const admin = await user('admin1@test', 'admin');
const admin2 = await user('admin2@test', 'admin');
const clerk = await user('clerk@test', 'editorFin');
const welfare = await user('welfare@test', 'finWelfare');
const nobody = await user('morn@test', 'editorMorn');

console.log('\nPhase 2 — legacy backfill');
await test('backfill imports every slip and reconciles by idara / C-D / payment option', async () => {
  const r = await backfill(db, admin);
  eq(r.errors.length, 0, 'errors');
  const c = await compareTotals(db);
  ok(c.rows.every((x) => x.difference_minor === 0 && x.linked_count === x.legacy_count), 'every group reconciles');
  eq(c.ledger_debits_minor, c.ledger_credits_minor, 'ledger balanced');
});
await test('re-running the backfill imports nothing twice', async () => {
  const r = await backfill(db, admin);
  eq(r.slips, 0, 'no new slips');
  const [[d]] = await db.query('SELECT COUNT(*) c FROM fin_voucher WHERE legacy_slip_id IS NOT NULL GROUP BY legacy_slip_id HAVING c > 1 LIMIT 1').catch(() => [[undefined]]);
  ok(!d, 'no slip linked twice');
});

// Opening balances so the controls have something to work with.
await updateSettings(db, admin, { opening_balance_date: '2025-12-23' });
const date = '2026-11-20';
const fundAvail = async (idara, fund, cur = 'PKR') => {
  const b = await balances(db, { idara_id: I(idara) }, null);
  return b.funds.find((f) => Number(f.fund_id) === F(fund) && f.currency === cur)?.available_minor || 0;
};
const accBal = async (code, cur = 'PKR', idara = null) => {
  const b = await balances(db, {}, null);
  const a = b.accounts.find((x) => x.code === code && x.currency === cur);
  return idara ? (a?.by_idara[I(idara)] || 0) : (a?.balance_minor || 0);
};
const ieSurplus = async () => (await incomeExpense(db, {}, null)).summary.PKR.surplus_minor;
const create = async (u, body, key) => (await saveDraft(db, u, body, { idempotencyKey: key })).id;
const post = (u, id, o) => postVoucher(db, u, id, o);

console.log('\nPhase 1 — posting rules');
await test('opening balance voucher plugs to fund balance and needs approval', async () => {
  const id = await create(admin, { voucher_type: 'OB', idara_id: I('MJA'), voucher_date: '2025-12-23', lines: [
    { account_id: A('1101'), idara_id: I('MJA'), fund_id: F('MJA-FOOD'), currency: 'PKR', debit: '500000' },
    { account_id: A('1111'), idara_id: I('MJA'), fund_id: F('MJA-GEN'), currency: 'PKR', debit: '2000000' },
    { account_id: A('1111'), idara_id: I('FKW'), fund_id: F('FKW-YTM'), currency: 'PKR', debit: '300000' },
  ] });
  const r = await post(admin, id);
  eq(r.status, 'pending_approval', 'needs approval');
  await rejects(post(admin, id, { approve: true }), /different user/, 'preparer cannot approve');
  const r2 = await post(admin2, id, { approve: true });
  eq(r2.status, 'posted', 'posted after approval');
  const [lines] = await db.query("SELECT * FROM fin_journal_line WHERE voucher_id = ? AND account_id = ?", [id, A('3100')]);
  eq(lines.length, 3, 'one plug line per idara/fund');
});

await test('IN debits the receiving account and credits income; fund + account increase', async () => {
  const fund0 = await fundAvail('MJA', 'MJA-FOOD'); const cash0 = await accBal('1101');
  const id = await create(clerk, { voucher_type: 'IN', idara_id: I('MJA'), voucher_date: date, fund_id: F('MJA-FOOD'), donation_type_id: DT('ZAKAT'),
    head_account_id: A('4100'), money_account_id: A('1101'), currency: 'PKR', amount: '10,000', party_name: 'Test Donor' }, 'k-in-1');
  const r = await post(clerk, id);
  eq(r.status, 'posted', 'posted');
  ok(/^\d+$/.test(r.doc_no), 'numeric receipt number');
  eq(await fundAvail('MJA', 'MJA-FOOD') - fund0, 1000000, 'fund +10,000');
  eq(await accBal('1101') - cash0, 1000000, 'cash +10,000');
  const [[l]] = await db.query('SELECT * FROM fin_journal_line WHERE voucher_id = ? AND account_id = ?', [id, A('4100')]);
  eq(Number(l.credit_minor), 1000000, 'Zakat income credited');
  const [[slip]] = await db.query('SELECT * FROM finances_slip WHERE id = (SELECT legacy_slip_id FROM fin_voucher WHERE id = ?)', [id]);
  eq(slip.receipt_no, r.doc_no, 'legacy mirror has the same receipt number');
  eq(slip.sliper_amount, '10,000', 'legacy amount format');
  eq(slip.amount_purpose, 'Food / راشن', 'legacy purpose label');
});

let outId;
await test('OUT debits the expense and credits the paying account; fund + account decrease', async () => {
  const fund0 = await fundAvail('MJA', 'MJA-FOOD'); const cash0 = await accBal('1101');
  outId = await create(clerk, { voucher_type: 'OUT', idara_id: I('MJA'), voucher_date: date, fund_id: F('MJA-FOOD'),
    head_account_id: A('5100'), money_account_id: A('1101'), currency: 'PKR', amount: '4000', party_name: 'Grocer' }, 'k-out-1');
  const r = await post(clerk, outId);
  eq(r.status, 'posted', 'posted');
  ok(/^M-\d{2,}\/01$/.test(r.doc_no), `OUT number format (${r.doc_no})`);
  eq(await fundAvail('MJA', 'MJA-FOOD') - fund0, -400000, 'fund -4,000');
  eq(await accBal('1101') - cash0, -400000, 'cash -4,000');
});

await test('internal transfer moves money between accounts and leaves income/expense unchanged', async () => {
  const s0 = await ieSurplus(); const cash0 = await accBal('1101'); const bank0 = await accBal('1111');
  const id = await create(clerk, { voucher_type: 'TRF', idara_id: I('MJA'), voucher_date: date, fund_id: F('MJA-FOOD'), to_fund_id: F('MJA-FOOD'),
    money_account_id: A('1101'), to_money_account_id: A('1111'), currency: 'PKR', amount: '1000' });
  eq((await post(clerk, id)).status, 'posted', 'posted');
  eq(await ieSurplus(), s0, 'surplus unchanged');
  eq(await accBal('1101') - cash0, -100000, 'cash -1,000');
  eq(await accBal('1111') - bank0, 100000, 'bank +1,000');
});

await test('inter-idara transfer balances each idara via the inter-idara account and nets to zero combined', async () => {
  const s0 = await ieSurplus(); const fkw0 = await accBal('1111', 'PKR', 'FKW'); const mja0 = await accBal('1111', 'PKR', 'MJA'); const bank0 = await accBal('1111');
  const id = await create(admin, { voucher_type: 'TRF', idara_id: I('MJA'), voucher_date: date, fund_id: F('MJA-GEN'), to_idara_id: I('FKW'), to_fund_id: F('FKW-GEN'),
    money_account_id: A('1111'), to_money_account_id: A('1111'), currency: 'PKR', amount: '2500' });
  eq((await post(admin, id)).status, 'posted', 'posted');
  const [ls] = await db.query('SELECT * FROM fin_journal_line WHERE voucher_id = ?', [id]);
  eq(ls.length, 4, 'four lines');
  const inter = ls.filter((l) => l.account_id === A('1900'));
  eq(inter.reduce((t, l) => t + Number(l.debit_minor) - Number(l.credit_minor), 0), 0, 'inter-idara nets to zero');
  eq(await ieSurplus(), s0, 'surplus unchanged');
  eq(await accBal('1111', 'PKR', 'FKW') - fkw0, 250000, 'welfare share of the shared bank +2,500');
  eq(await accBal('1111', 'PKR', 'MJA') - mja0, -250000, 'madarsa share -2,500');
  eq(await accBal('1111') - bank0, 0, 'physical bank balance unchanged');
});

await test('reversal offsets the original posting exactly and keeps the original document', async () => {
  const fund0 = await fundAvail('MJA', 'MJA-FOOD'); const cash0 = await accBal('1101');
  await rejects(reverseVoucher(db, clerk, outId, { reason: 'x' }), /reverse/, 'clerk lacks reverse permission');
  const r = await reverseVoucher(db, admin, outId, { date, reason: 'Wrong amount', replace: true });
  ok(r.reversal_no.startsWith('REV-M-'), 'REV number');
  eq(await fundAvail('MJA', 'MJA-FOOD') - fund0, 400000, 'fund restored');
  eq(await accBal('1101') - cash0, 400000, 'cash restored');
  const [[orig]] = await db.query('SELECT * FROM fin_voucher WHERE id = ?', [outId]);
  eq(orig.status, 'posted', 'original still posted (auditable)');
  eq(orig.is_reversed, 1, 'original flagged reversed');
  const [[rep]] = await db.query('SELECT * FROM fin_voucher WHERE id = ?', [r.replacement_id]);
  eq(rep.status, 'draft', 'replacement draft created');
  await rejects(reverseVoucher(db, admin, outId, { reason: 'again' }), /already/, 'cannot reverse twice');
});

await test('posted documents are frozen; drafts are editable', async () => {
  await rejects(saveDraft(db, admin, { voucher_type: 'OUT', idara_id: I('MJA'), voucher_date: date, fund_id: F('MJA-FOOD'), head_account_id: A('5100'), money_account_id: A('1101'), amount: '1' }, { id: outId }), /frozen/, 'posted edit rejected');
  const id = await create(clerk, { voucher_type: 'IN', idara_id: I('MJA'), voucher_date: date, fund_id: F('MJA-GEN'), donation_type_id: DT('SADQAH'), head_account_id: A('4110'), money_account_id: A('1101'), amount: '50' });
  await saveDraft(db, clerk, { voucher_type: 'IN', idara_id: I('MJA'), voucher_date: date, fund_id: F('MJA-GEN'), donation_type_id: DT('SADQAH'), head_account_id: A('4110'), money_account_id: A('1101'), amount: '75' }, { id });
  const [[v]] = await db.query('SELECT amount_minor, doc_no FROM fin_voucher WHERE id = ?', [id]);
  eq(Number(v.amount_minor), 7500, 'draft corrected'); eq(v.doc_no, null, 'no number until posting');
});

await test('unbalanced entries are rejected', async () => {
  ok(await rejects(Promise.resolve().then(() => assertBalanced([
    { idara_id: 1, fund_id: 1, currency: 'PKR', debit_minor: 100, credit_minor: 0, base_debit_minor: 100, base_credit_minor: 0 },
    { idara_id: 1, fund_id: 1, currency: 'PKR', debit_minor: 0, credit_minor: 90, base_debit_minor: 0, base_credit_minor: 90 }])), /Unbalanced/, 'engine'), '');
  await rejects(saveDraft(db, admin, { voucher_type: 'JV', idara_id: I('MJA'), voucher_date: date, lines: [
    { account_id: A('5120'), idara_id: I('MJA'), fund_id: F('MJA-GEN'), debit: '100' },
    { account_id: A('1101'), idara_id: I('MJA'), fund_id: F('MJA-GEN'), credit: '90' }] }), /Unbalanced/, 'JV');
  await rejects(saveDraft(db, admin, { voucher_type: 'JV', idara_id: I('MJA'), voucher_date: date, lines: [
    { account_id: A('5120'), idara_id: I('MJA'), fund_id: F('MJA-GEN'), debit: '100' },
    { account_id: A('1101'), idara_id: I('MJA'), fund_id: F('MJA-FOOD'), credit: '100' }] }), /Unbalanced/, 'per-fund balance');
});

let chequeVoucher;
await test('cheque receipt stays pending until cleared, then reaches the bank', async () => {
  const bank0 = await accBal('1112'); const pend0 = await accBal('1150');
  chequeVoucher = await create(clerk, { voucher_type: 'IN', idara_id: I('CJA'), voucher_date: date, fund_id: F('CJA-CONST'), donation_type_id: DT('NAFLI'),
    head_account_id: A('4120'), money_account_id: A('1150'), to_money_account_id: A('1112'), cheque_no: '778899', cheque_bank: 'HBL', amount: '25000' });
  await post(clerk, chequeVoucher);
  eq(await accBal('1112') - bank0, 0, 'bank unchanged while pending');
  eq(await accBal('1150') - pend0, 2500000, 'pending cheques +25,000');
  const b = await balances(db, {}, null);
  const c = b.pending_cheques.find((x) => Number(x.voucher_id) === chequeVoucher);
  ok(c && c.status === 'pending', 'listed as pending');
  await clearCheque(db, clerk, c.id, { date: '2026-11-22', bank_account_id: A('1112') });
  eq(await accBal('1112') - bank0, 2500000, 'bank +25,000 after clearing');
  eq(await accBal('1150') - pend0, 0, 'pending back to zero');
});

await test('issued cheque credits uncleared cheques, bank moves when presented', async () => {
  const bank0 = await accBal('1111');
  const id = await create(admin, { voucher_type: 'OUT', idara_id: I('CJA'), voucher_date: date, fund_id: F('CJA-CONST'), head_account_id: A('1530'),
    money_account_id: A('1111'), cheque_no: '000123', amount: '1500' });
  await post(admin, id);
  eq(await accBal('1111') - bank0, 0, 'bank unchanged until presented');
  const [[c]] = await db.query('SELECT id FROM fin_cheque WHERE voucher_id = ?', [id]);
  await clearCheque(db, admin, c.id, { date: '2026-11-25' });
  eq(await accBal('1111') - bank0, -150000, 'bank -1,500 when presented');
});

await test('mixed currencies stay separate; conversion needs a rate', async () => {
  const id = await create(clerk, { voucher_type: 'IN', idara_id: I('FKW'), voucher_date: date, fund_id: F('FKW-YTM'), donation_type_id: DT('ZAKAT'),
    head_account_id: A('4100'), money_account_id: A('1102'), currency: 'USD', amount: '100' });
  await post(clerk, id);
  eq(await accBal('1102', 'USD'), 10000, 'USD 100 held as USD');
  const [[l]] = await db.query('SELECT base_debit_minor FROM fin_journal_line WHERE voucher_id = ? AND debit_minor > 0', [id]);
  eq(l.base_debit_minor, null, 'no base value without a known rate');
  await rejects(saveDraft(db, clerk, { voucher_type: 'IN', idara_id: I('FKW'), voucher_date: date, fund_id: F('FKW-YTM'), donation_type_id: DT('ZAKAT'),
    head_account_id: A('4100'), money_account_id: A('1111'), currency: 'USD', amount: '100' }), /exchange rate/, 'rate required for PKR bank');
  const bank0 = await accBal('1111');
  const id2 = await create(clerk, { voucher_type: 'IN', idara_id: I('FKW'), voucher_date: date, fund_id: F('FKW-YTM'), donation_type_id: DT('ZAKAT'),
    head_account_id: A('4100'), money_account_id: A('1111'), currency: 'USD', amount: '100', fx_rate: '280.5', fx_rate_date: date });
  await post(clerk, id2);
  eq(await accBal('1111') - bank0, 2805000, 'PKR 28,050 into the PKR bank');
  const [[v]] = await db.query('SELECT currency, amount_minor, base_amount_minor FROM fin_voucher WHERE id = ?', [id2]);
  eq(`${v.currency} ${v.amount_minor} ${v.base_amount_minor}`, 'USD 10000 2805000', 'original currency and amount kept');
  const ex = await create(admin, { voucher_type: 'TRF', idara_id: I('FKW'), voucher_date: date, fund_id: F('FKW-YTM'), money_account_id: A('1102'),
    to_money_account_id: A('1111'), currency: 'USD', amount: '100', fx_rate: '281' });
  await post(admin, ex);
  eq(await accBal('1102', 'USD'), 0, 'USD cash exchanged');
  const tb = await trialBalance(db, {}, null);
  for (const [cur, t] of Object.entries(tb.totals)) eq(t.debit_minor, t.credit_minor, `trial balance ${cur}`);
});

await test('duplicate submissions create one voucher and post once', async () => {
  const body = { voucher_type: 'IN', idara_id: I('MJA'), voucher_date: date, fund_id: F('MJA-GEN'), donation_type_id: DT('SADQAH'), head_account_id: A('4110'), money_account_id: A('1101'), amount: '321' };
  const ids = await Promise.all([1, 2, 3, 4].map(() => saveDraft(db, clerk, body, { idempotencyKey: 'dup-key-1' })));
  eq(new Set(ids.map((x) => x.id)).size, 1, 'one voucher for one key');
  const posts = await Promise.allSettled([1, 2, 3].map(() => post(clerk, ids[0].id)));
  ok(posts.every((p) => p.status === 'fulfilled'), 'retries succeed');
  const [[c]] = await db.query('SELECT COUNT(*) c FROM fin_journal_line WHERE voucher_id = ?', [ids[0].id]);
  eq(Number(c.c), 2, 'lines written once');
});

await test('concurrent postings receive unique consecutive numbers', async () => {
  const ids = [];
  for (let k = 0; k < 8; k++) ids.push(await create(clerk, { voucher_type: 'IN', idara_id: I('CJA'), voucher_date: date, fund_id: F('CJA-GEN'), donation_type_id: DT('NAFLI'), head_account_id: A('4120'), money_account_id: A('1101'), amount: String(100 + k) }));
  const r = await Promise.all(ids.map((id) => post(clerk, id)));
  const nums = r.map((x) => Number(x.doc_no)).sort((a, b) => a - b);
  eq(new Set(nums).size, 8, 'unique');
  eq(nums[7] - nums[0], 7, 'consecutive');
});

await test('receipt-book numbers: typed numbers are checked against used numbers and book ranges', async () => {
  const base = { voucher_type: 'IN', idara_id: I('MJA'), voucher_date: date, fund_id: F('MJA-GEN'), donation_type_id: DT('SADQAH'), head_account_id: A('4110'), money_account_id: A('1101'), amount: '10' };
  const inRange = await create(clerk, { ...base, requested_no: '3405' }); // inside legacy "3401 to 3408"
  await rejects(post(clerk, inRange), /already used/, 'number inside a paper-book range');
  const [[used]] = await db.query("SELECT receipt_no FROM finances_slip WHERE slip_method='Madarsa Jamia Ali' AND Pay_mode='IN' AND receipt_no REGEXP '^[0-9]+$' LIMIT 1");
  const dup = await create(clerk, { ...base, requested_no: used.receipt_no });
  await rejects(post(clerk, dup), /already used/, 'exact duplicate');
  const fresh = await create(clerk, { ...base, requested_no: '880001', book_no: '77' });
  const r = await post(clerk, fresh);
  eq(r.doc_no, '880001', 'printed number kept');
  const auto = await post(clerk, await create(clerk, base));
  ok(Number(auto.doc_no) > 880001, `auto continues above all used numbers (${auto.doc_no})`);
  const [[v]] = await db.query('SELECT book_no FROM fin_voucher WHERE id = ?', [fresh]);
  eq(v.book_no, '77', 'book recorded');
});

await test('closed periods reject posting; reopening needs a reason and is audited', async () => {
  await setPeriodStatus(db, admin, '2026-10', 'closed');
  const id = await create(clerk, { voucher_type: 'IN', idara_id: I('MJA'), voucher_date: '2026-10-15', fund_id: F('MJA-GEN'), donation_type_id: DT('SADQAH'), head_account_id: A('4110'), money_account_id: A('1101'), amount: '10' });
  await rejects(post(clerk, id), /closed/, 'posting into closed period');
  await rejects(setPeriodStatus(db, admin, '2026-10', 'open'), /reason/, 'reason required');
  await rejects(setPeriodStatus(db, clerk, '2026-10', 'open', 'x'), /period/, 'clerk cannot reopen');
  await setPeriodStatus(db, admin, '2026-10', 'open', 'Late bank receipt');
  eq((await post(clerk, id)).status, 'posted', 'posts after reopening');
  const [a] = await db.query("SELECT action FROM fin_audit WHERE entity = 'period' AND entity_id = '2026-10'");
  eq(a.map((x) => x.action).join(','), 'close,reopen', 'audited');
});

await test('role and idara restrictions are enforced server-side', async () => {
  await rejects(saveDraft(db, welfare, { voucher_type: 'IN', idara_id: I('MJA'), voucher_date: date, fund_id: F('MJA-GEN'), donation_type_id: DT('SADQAH'), head_account_id: A('4110'), money_account_id: A('1101'), amount: '1' }), /permission/, 'welfare user blocked from Madarsa');
  const id = await create(welfare, { voucher_type: 'IN', idara_id: I('FKW'), voucher_date: date, fund_id: F('FKW-GEN'), donation_type_id: DT('SADQAH'), head_account_id: A('4110'), money_account_id: A('1101'), amount: '1' });
  eq((await post(welfare, id)).status, 'posted', 'welfare user can post for welfare');
  await rejects(saveDraft(db, nobody, { voucher_type: 'IN', idara_id: I('FKW'), voucher_date: date, fund_id: F('FKW-GEN'), donation_type_id: DT('SADQAH'), head_account_id: A('4110'), money_account_id: A('1101'), amount: '1' }), /permission/, 'non-finance role blocked');
  const r = await register(db, {}, [I('FKW')], {});
  ok(r.rows.every((x) => Number(x.idara_id) === I('FKW')), 'register limited to allowed idara');
});

await test('restricted fund: ineligible head needs reason + independent approval', async () => {
  const body = { voucher_type: 'OUT', idara_id: I('FKW'), voucher_date: date, fund_id: F('FKW-YTM'), head_account_id: A('5150'), money_account_id: A('1111'), amount: '200' };
  await rejects(saveDraft(db, clerk, body), /override reason/, 'reason required');
  const id = await create(clerk, { ...body, override_reason: 'Orphan medical emergency, committee approved' });
  eq((await post(clerk, id)).status, 'pending_approval', 'sent for approval');
  await rejects(post(clerk, id, { approve: true }), /approve/, 'clerk cannot approve');
  eq((await post(admin, id, { approve: true })).status, 'posted', 'approved by another user');
  const ok2 = await create(clerk, { ...body, head_account_id: A('5140') });
  eq((await post(clerk, ok2)).status, 'posted', 'eligible head posts directly');
});

await test('insufficient balance warns, and blocks when configured', async () => {
  const body = { voucher_type: 'OUT', idara_id: I('FKW'), voucher_date: date, fund_id: F('FKW-WED'), head_account_id: A('5160'), money_account_id: A('1101'), amount: '99999999' };
  const p = await previewVoucher(db, body);
  ok(p.warnings.some((w) => /Available balance/.test(w)), 'fund warning');
  await updateSettings(db, admin, { block_insufficient_fund: '1' });
  const id = await create(clerk, body);
  await rejects(post(clerk, id), /Available balance/, 'blocked');
  await updateSettings(db, admin, { block_insufficient_fund: '0' });
});

await test('legacy slip edits re-sync before cutover and are blocked after lock', async () => {
  const [[s]] = await db.query("SELECT id FROM finances_slip WHERE slip_method = 'Madarsa Jamia Ali' AND Pay_mode = 'IN' AND sliper_amount = '5,000' LIMIT 1");
  await db.query("UPDATE finances_slip SET sliper_amount = '5,500' WHERE id = ?", [s.id]);
  const conn = await db.getConnection();
  try { await conn.beginTransaction(); const r = await syncLegacySlip(conn, db, admin, s.id, { autopost: false }); await conn.commit(); ok(!r.blocked, 'resynced'); } finally { conn.release(); }
  const [[v]] = await db.query('SELECT amount_minor, status FROM fin_voucher WHERE legacy_slip_id = ?', [s.id]);
  eq(Number(v.amount_minor), 550000, 'ledger follows the corrected slip');
  await lockBatches(db, admin);
  const conn2 = await db.getConnection();
  try { await conn2.beginTransaction(); const r = await syncLegacySlip(conn2, db, admin, s.id, { autopost: false }); await conn2.rollback(); ok(r.blocked, 'blocked after cutover'); } finally { conn2.release(); }
});

console.log('\nCash ⇄ bank transfers from the slip form');
// Net of the 3900 lines of the given transfer legs (zero when both legs are posted).
const viaNet = async (...slipIds) => {
  const [[r]] = await db.query("SELECT COALESCE(SUM(l.debit_minor - l.credit_minor),0) b FROM fin_journal_line l JOIN fin_account a ON a.id = l.account_id JOIN fin_voucher v ON v.id = l.voucher_id WHERE a.code = '3900' AND v.legacy_slip_id IN (?)", [slipIds]);
  return Number(r.b);
};
const trf = (u, extra = {}) => createTransfer(db, { installed: true, user: u, body: { slip_method: 'Complex Jamia Ali', from_method: 'Cash', to_method: 'FK Faysal Account (1482)', sliper_amount: '50,000', slip_date: '2026-11-20', sliper_name: 'Transfer Test', currency: 'Rs.', amount_purpose: 'Construction / تعمیرات', amount_term: 'Nafli-Sadqah / نفلی صدقہ', ...extra } });
await test('transfer saves an OUT and an IN slip under one number and moves money between accounts only', async () => {
  await setSetting(db, 'legacy_autopost', '1', admin);
  // Auto-post only happens for confirmed mappings, as it would after Finance's review.
  await db.query("UPDATE fin_legacy_map SET status = 'confirmed' WHERE field IN ('purpose','method') AND (raw_value IN ('Construction / تعمیرات', 'Land / زمین') OR field = 'method')");
  try {
    const cash0 = await accBal('1101', 'PKR', 'CJA'); const fk0 = await accBal('1111', 'PKR', 'CJA'); const ie0 = await ieSurplus();
    const t = await trf(clerk);
    ok(/^C-T\d+$/.test(t.number), 'transfer number format');
    const [legs] = await db.query('SELECT Pay_mode, transac_method, sliper_amount, book_no, currency FROM finances_slip WHERE receipt_no = ? ORDER BY Pay_mode', [t.number]);
    eq(legs.map((l) => `${l.Pay_mode}:${l.transac_method}`).join(','), 'IN:FK Faysal Account (1482),OUT:Cash', 'two legs');
    ok(legs.every((l) => l.book_no === 'TRF' && l.currency === 'PKR'), 'book TRF, currency stored');
    const [vs] = await db.query('SELECT status FROM fin_voucher WHERE legacy_slip_id IN (?,?)', [t.out_id, t.in_id]);
    eq(vs.map((v) => v.status).join(','), 'posted,posted', 'both legs posted');
    eq(await accBal('1101', 'PKR', 'CJA'), cash0 - 5000000, 'cash down');
    eq(await accBal('1111', 'PKR', 'CJA'), fk0 + 5000000, 'Faysal up');
    eq(await viaNet(t.out_id, t.in_id), 0, '3900 nets to zero');
    eq(await ieSurplus(), ie0, 'income & expense unchanged');
    const [legRows] = await db.query('SELECT amount_purpose, amount_term FROM finances_slip WHERE receipt_no = ?', [t.number]);
    ok(legRows.every((l) => l.amount_purpose === 'Construction / تعمیرات' && l.amount_term === 'Nafli-Sadqah / نفلی صدقہ'), 'both legs keep the chosen purpose and term');
    const [funds] = await db.query('SELECT DISTINCT l.fund_id FROM fin_journal_line l JOIN fin_voucher v ON v.id = l.voucher_id WHERE v.legacy_slip_id IN (?,?)', [t.out_id, t.in_id]);
    eq(funds.map((f) => Number(f.fund_id)).join(','), String(F('CJA-CONST')), 'money stays in the Construction Fund');
    const t2 = await trf(clerk, { from_method: 'FK Faysal Account (1482)', to_method: 'Meezan Account (4157)', sliper_amount: '1,000' });
    eq(Number(t2.number.slice(3)), Number(t.number.slice(3)) + 1, 'next transfer number');
  } finally { await setSetting(db, 'legacy_autopost', '0', admin); }
});
await test('transfer with a different IN purpose moves money from one fund to the other (Madarsa General → Food)', async () => {
  await setSetting(db, 'legacy_autopost', '1', admin);
  await db.query("UPDATE fin_legacy_map SET status = 'confirmed' WHERE field = 'purpose' AND raw_value IN ('Jamia Ali / مدرسہ اخراجات', 'Food / راشن')");
  const mtrf = (extra) => trf(clerk, { slip_method: 'Madarsa Jamia Ali', amount_purpose: 'Jamia Ali / مدرسہ اخراجات', amount_term: 'Sadqah / صدقہ', ...extra });
  try {
    const g0 = await fundAvail('MJA', 'MJA-GEN'); const f0 = await fundAvail('MJA', 'MJA-FOOD'); const ie0 = await ieSurplus();
    const mz0 = await accBal('1112', 'PKR', 'MJA'); const cash0 = await accBal('1101', 'PKR', 'MJA');
    const t = await mtrf({ to_method: 'Meezan Account (4157)', to_purpose: 'Food / راشن', sliper_amount: '20,000' });
    ok(/^M-T\d+$/.test(t.number), 'Madarsa transfer number');
    const [legs] = await db.query('SELECT Pay_mode, amount_purpose FROM finances_slip WHERE slip_method = ? AND receipt_no = ? ORDER BY Pay_mode', ['Madarsa Jamia Ali', t.number]);
    eq(legs.map((l) => `${l.Pay_mode}:${l.amount_purpose}`).join(','), 'IN:Food / راشن,OUT:Jamia Ali / مدرسہ اخراجات', 'each leg keeps its own purpose');
    const [vs] = await db.query('SELECT status FROM fin_voucher WHERE legacy_slip_id IN (?,?)', [t.out_id, t.in_id]);
    eq(vs.map((v) => v.status).join(','), 'posted,posted', 'both legs posted (no restricted-fund approval for a transfer)');
    eq(await fundAvail('MJA', 'MJA-GEN'), g0 - 2000000, 'General Fund down');
    eq(await fundAvail('MJA', 'MJA-FOOD'), f0 + 2000000, 'Food Fund up');
    eq(await accBal('1101', 'PKR', 'MJA'), cash0 - 2000000, 'cash down');
    eq(await accBal('1112', 'PKR', 'MJA'), mz0 + 2000000, 'Meezan up');
    eq(await viaNet(t.out_id, t.in_id), 0, '3900 nets to zero across the two funds');
    eq(await ieSurplus(), ie0, 'income & expense unchanged');
    // Same account, different purpose: only the fund changes.
    const t2 = await mtrf({ to_method: 'Cash', to_purpose: 'Food / راشن', sliper_amount: '5,000' });
    eq(await accBal('1101', 'PKR', 'MJA'), cash0 - 2000000, 'cash unchanged by a fund-only move');
    eq(await fundAvail('MJA', 'MJA-FOOD'), f0 + 2500000, 'Food Fund up again');
    ok(/^M-T\d+$/.test(t2.number), 'numbered');
  } finally { await setSetting(db, 'legacy_autopost', '0', admin); }
});
await test('Complex has one super head: transfers use Construction only, never a sub head', async () => {
  await rejects(trf(clerk, { to_purpose: 'Land / زمین' }), /without a Sub Head/, 'IN leg to a sub head');
  await rejects(trf(clerk, { amount_purpose: 'Cement / سیمنٹ' }), /without a Sub Head/, 'OUT leg from a sub head');
  await rejects(trf(clerk, { to_method: 'Cash', to_purpose: 'Construction / تعمیرات' }), /must be different/, 'same account, same super head');
});
await test('transfer validation and permissions', async () => {
  await rejects(trf(clerk, { to_method: 'Cash' }), /must be different/, 'same account');
  await rejects(trf(clerk, { sliper_amount: '0' }), /greater than zero/, 'zero amount');
  await rejects(trf(clerk, { from_method: 'Cheque' }), /comes from/, 'cheque not allowed');
  await rejects(trf(nobody), null, 'non-finance role');
  await rejects(trf(welfare), null, 'welfare-only role on Complex');
});

console.log('\nPhase 3 — reports reconcile with one ledger');
await test('trial balance balances per currency', async () => {
  const tb = await trialBalance(db, { from: '2026-01-01', to: '2026-12-31' }, null);
  for (const [cur, t] of Object.entries(tb.totals)) { eq(t.debit_minor, t.credit_minor, `period ${cur}`); eq(t.closing_dr_minor, t.closing_cr_minor, `closing ${cur}`); }
});
await test('statement of financial position balances and surplus equals income & expense', async () => {
  const fp = await financialPosition(db, {}, null);
  for (const [cur, c] of Object.entries(fp.by_currency)) ok(c.balanced, `balanced ${cur}`);
  const ie = await incomeExpense(db, {}, null);
  eq(fp.by_currency.PKR.surplus_minor, ie.summary.PKR.surplus_minor, 'surplus agrees');
});
await test('fund movement: opening + movements = closing, and closing = fund balances', async () => {
  const fm = await fundMovement(db, { from: '2026-06-01', to: '2026-11-30' }, null);
  for (const r of fm.rows) eq(r.opening_available_minor + r.receipts_minor - r.expense_minor - r.capital_minor + r.transfers_minor + r.other_minor, r.closing_available_minor, `fund ${r.fund_code}`);
  const b = await balances(db, { to: '2026-11-30' }, null);
  for (const r of fm.rows) {
    const f = b.funds.find((x) => Number(x.fund_id) === Number(r.fund_id) && Number(x.idara_id) === Number(r.idara_id) && x.currency === r.currency);
    eq(f?.available_minor || 0, r.closing_available_minor, `fund ${r.fund_code} vs balances`);
  }
});
await test('account balances equal the sum of fund balances, and cash book closes to the balance', async () => {
  const b = await balances(db, {}, null);
  const acc = b.accounts.filter((a) => a.currency === 'PKR').reduce((t, a) => t + a.balance_minor, 0);
  const fund = b.funds.filter((f) => f.currency === 'PKR').reduce((t, f) => t + f.available_minor, 0);
  eq(acc, fund, 'accounts = funds');
  const cb = await generalLedger(db, { from: '2026-01-01' }, null, { subtypes: ['cash'] });
  const cash = cb.accounts.find((a) => a.code === '1101');
  eq(cash.closing_minor, await accBal('1101'), 'cash book closing');
});
await test('register totals match ledger movements on the same filters', async () => {
  const f = { idara_id: I('CJA'), from: '2026-01-01', to: '2026-12-31' };
  const r = await register(db, f, null, { types: ['IN'] });
  const inPKR = r.totals.find((t) => t.voucher_type === 'IN' && t.currency === 'PKR').amount_minor;
  const [[l]] = await db.query(
    `SELECT SUM(l.debit_minor) d FROM fin_journal_line l JOIN fin_voucher v ON v.id = l.voucher_id JOIN fin_account a ON a.id = l.account_id
     WHERE v.voucher_type = 'IN' AND v.idara_id = ? AND l.voucher_date BETWEEN '2026-01-01' AND '2026-12-31' AND a.subtype IN ('cash','bank','cheque_in','suspense') AND l.currency = 'PKR'`, [I('CJA')]);
  eq(inPKR, Number(l.d), 'IN register = money debits');
});
await test('bank reconciliation shows outstanding items and an explained difference', async () => {
  // Balance as at the statement date, so later real slips in the cloned data do not count.
  const bal = (await balances(db, { to: '2026-11-30' }, null)).accounts.find((x) => x.code === '1112' && x.currency === 'PKR')?.balance_minor || 0;
  const { id } = await createStatement(db, admin, { account_id: A('1112'), statement_date: '2026-11-30', closing_balance: String((bal - 2500000 + 120000) / 100) });
  let r = await getReconciliation(db, id);
  const matchIds = r.lines.filter((l) => !(l.debit_minor === 2500000 && l.voucher_type === 'CLR')).map((l) => l.line_id);
  r = await setMatches(db, admin, id, { match: matchIds });
  eq(r.outstanding_deposits_minor, 2500000, 'cleared cheque not yet on statement');
  eq(r.difference_minor, 120000, 'unexplained bank credit');
  r = await addItem(db, admin, id, { description: 'Bank profit', amount: '1200' });
  eq(r.difference_minor, 0, 'explained');
});
await test('historical receipts remain intact and linked', async () => {
  const [[s]] = await db.query("SELECT COUNT(*) c FROM finances_slip");
  ok(Number(s.c) >= 2392, 'legacy rows retained');
  const [[x]] = await db.query("SELECT v.doc_no, f.receipt_no FROM fin_voucher v JOIN finances_slip f ON f.id = v.legacy_slip_id WHERE v.import_batch_id IS NOT NULL AND v.doc_no NOT LIKE 'LEGACY-%' AND TRIM(f.receipt_no) <> v.doc_no LIMIT 1");
  ok(!x, 'imported numbers equal the historical numbers');
});

await db.end();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
