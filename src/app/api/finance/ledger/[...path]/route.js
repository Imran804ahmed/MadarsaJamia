// Finance ledger API. Every route authenticates the portal session and checks fin_role_permission server-side.
import { NextResponse } from 'next/server';
import { createConnection } from '../../../../../../lib/db.js';
import { getFinanceUser, ensureInstalled, jsonError, requirePerm, allowedIdaras, can, loadRefs, getSettings, FinError } from '../../../../../../lib/finance/core.mjs';
import { saveDraft, postVoucher, reverseVoucher, cancelDraft, previewVoucher, clearCheque, bounceCheque } from '../../../../../../lib/finance/posting.mjs';
import * as R from '../../../../../../lib/finance/reports.mjs';
import * as Recon from '../../../../../../lib/finance/recon.mjs';
import * as Admin from '../../../../../../lib/finance/admin.mjs';
import { dryRun, backfill, compareTotals, rollbackBatch, lockBatches } from '../../../../../../lib/finance/legacy.mjs';

export const dynamic = 'force-dynamic';

const FILTER_KEYS = ['from', 'to', 'idara_id', 'fund_id', 'account_id', 'currency', 'donation_type_id', 'project_id', 'q', 'review'];

function filtersFrom(url) {
  const f = {};
  for (const k of FILTER_KEYS) { const v = url.searchParams.get(k); if (v) f[k] = v; }
  return f;
}

// Reports: view permission, limited to the idare the user may view; downloads need "export".
function reportScope(user, url) {
  requirePerm(user, 'view');
  if (url.searchParams.get('export') === '1') requirePerm(user, 'export');
  const allowed = allowedIdaras(user, 'view');
  const f = filtersFrom(url);
  if (f.idara_id && allowed && !allowed.includes(Number(f.idara_id))) throw new FinError('You do not have access to this idara.', 403);
  return { f, allowed };
}

const REPORTS = {
  balances: async (db, f, a) => ({ ...(await R.balances(db, f, a)), ...(await R.baseTotals(db, f, a)) }),
  'trial-balance': (db, f, a) => R.trialBalance(db, f, a),
  ledger: (db, f, a) => R.generalLedger(db, f, a),
  'cash-book': (db, f, a) => R.generalLedger(db, f, a, { subtypes: ['cash'] }),
  'bank-book': (db, f, a) => R.generalLedger(db, f, a, { subtypes: ['bank', 'cheque_in', 'cheque_out'] }),
  'income-expense': (db, f, a) => R.incomeExpense(db, f, a),
  'financial-position': (db, f, a) => R.financialPosition(db, f, a),
  'fund-movement': (db, f, a) => R.fundMovement(db, f, a),
  register: (db, f, a, url) => R.register(db, f, a, {
    types: url.searchParams.get('types') ? url.searchParams.get('types').split(',') : null,
    statuses: url.searchParams.get('statuses') ? url.searchParams.get('statuses').split(',') : ['posted'],
  }),
};

async function handle(request, ctx, method) {
  const db = await createConnection();
  try {
    await ensureInstalled(db);
    const user = await getFinanceUser(db, request);
    const url = new URL(request.url);
    const path = (await ctx.params).path || [];
    const [p0, p1, p2, p3] = path;
    const body = ['POST', 'PUT'].includes(method) ? await request.json().catch(() => ({})) : {};
    const ok = (data, status = 200) => NextResponse.json({ status: true, data }, { status });

    // ---- reference data for forms ----
    if (method === 'GET' && p0 === 'meta') {
      requirePerm(user, 'view');
      const refs = await loadRefs(db);
      const settings = await getSettings(db);
      const allowedView = allowedIdaras(user, 'view');
      const [series] = await db.query('SELECT * FROM fin_doc_series');
      const [rules] = await db.query('SELECT * FROM fin_fund_head_rule');
      const [accIdara] = await db.query('SELECT * FROM fin_account_idara');
      const actions = ['view', 'create', 'post', 'approve', 'reverse', 'export', 'cheque', 'recon', 'period', 'setup', 'migrate', 'delete_legacy'];
      return ok({
        user: { email: user.email, name: user.name, roles: user.roles, can: Object.fromEntries(actions.map((a) => [a, can(user, a)])), idaras: Object.fromEntries(actions.map((a) => [a, allowedIdaras(user, a)])) },
        idaras: refs.idaras.filter((i) => !allowedView || allowedView.includes(Number(i.id))),
        accounts: refs.accounts, funds: refs.funds, donation_types: refs.donationTypes, projects: refs.projects,
        fund_rules: rules, account_idaras: accIdara, settings, series,
      });
    }

    // ---- vouchers ----
    if (p0 === 'vouchers') {
      if (method === 'GET' && !p1) {
        const { f, allowed } = reportScope(user, url);
        return ok(await REPORTS.register(db, f, allowed, url));
      }
      if (method === 'GET' && p1) {
        requirePerm(user, 'view');
        return ok(await R.voucherDetail(db, Number(p1), allowedIdaras(user, 'view')));
      }
      if (method === 'POST' && p1 === 'preview') { requirePerm(user, 'create'); return ok(await previewVoucher(db, body)); }
      if (method === 'POST' && !p1) {
        const key = request.headers.get('idempotency-key') || body.idempotency_key || null;
        const saved = await saveDraft(db, user, body, { idempotencyKey: key });
        if (body.action === 'post') return ok({ ...saved, ...(await postVoucher(db, user, saved.id)) }, 201);
        return ok(saved, 201);
      }
      if (method === 'PUT' && p1) {
        const saved = await saveDraft(db, user, body, { id: Number(p1) });
        if (body.action === 'post') return ok({ ...saved, ...(await postVoucher(db, user, saved.id)) });
        return ok(saved);
      }
      if (method === 'POST' && p2 === 'post') return ok(await postVoucher(db, user, Number(p1)));
      if (method === 'POST' && p2 === 'approve') return ok(await postVoucher(db, user, Number(p1), { approve: true }));
      if (method === 'POST' && p2 === 'reverse') return ok(await reverseVoucher(db, user, Number(p1), body));
      if (method === 'POST' && p2 === 'cancel') return ok(await cancelDraft(db, user, Number(p1), body.reason));
    }

    // ---- cheques ----
    if (p0 === 'cheques') {
      if (method === 'GET') {
        requirePerm(user, 'view');
        const allowed = allowedIdaras(user, 'view');
        const status = url.searchParams.get('status');
        const [rows] = await db.query(
          `SELECT c.*, DATE_FORMAT(c.cheque_date,'%Y-%m-%d') cheque_date, DATE_FORMAT(c.cleared_date,'%Y-%m-%d') cleared_date,
                  v.doc_no, DATE_FORMAT(v.voucher_date,'%Y-%m-%d') voucher_date, v.party_name, i.code idara_code, a.name bank_name
           FROM fin_cheque c JOIN fin_voucher v ON v.id = c.voucher_id JOIN fin_idara i ON i.id = c.idara_id
           LEFT JOIN fin_account a ON a.id = c.bank_account_id
           WHERE 1=1 ${status ? 'AND c.status = ?' : ''} ${allowed ? `AND c.idara_id IN (${allowed.length ? allowed.join(',') : 'NULL'})` : ''}
           ORDER BY v.voucher_date DESC`, status ? [status] : []);
        return ok(rows);
      }
      if (method === 'POST' && p2 === 'clear') return ok(await clearCheque(db, user, Number(p1), body));
      if (method === 'POST' && p2 === 'bounce') return ok(await bounceCheque(db, user, Number(p1), body));
    }

    // ---- reports ----
    if (method === 'GET' && p0 === 'reports' && REPORTS[p1]) {
      const { f, allowed } = reportScope(user, url);
      return ok(await REPORTS[p1](db, f, allowed, url));
    }

    // ---- bank reconciliation ----
    if (p0 === 'recon') {
      requirePerm(user, 'recon');
      if (method === 'GET' && !p2) return ok(await Recon.listStatements(db, url.searchParams.get('account_id')));
      if (method === 'POST' && !p2) return ok(await Recon.createStatement(db, user, body), 201);
      if (method === 'GET' && p2) return ok(await Recon.getReconciliation(db, Number(p2)));
      if (method === 'POST' && p3 === 'match') return ok(await Recon.setMatches(db, user, Number(p2), body));
      if (method === 'POST' && p3 === 'item') return ok(await Recon.addItem(db, user, Number(p2), body));
      if (method === 'POST' && p3 === 'resolve') return ok(await Recon.resolveItem(db, user, Number(p2), Number(body.item_id), body));
      if (method === 'POST' && p3 === 'finalize') return ok(await Recon.finalizeStatement(db, user, Number(p2)));
    }

    // ---- periods ----
    if (p0 === 'periods') {
      if (method === 'GET') { requirePerm(user, 'view'); return ok(await Admin.listPeriods(db)); }
      if (method === 'POST') return ok(await Admin.setPeriodStatus(db, user, body.month, body.status, body.reason));
    }

    // ---- setup ----
    if (p0 === 'setup') {
      if (method === 'GET') {
        requirePerm(user, 'view');
        const [maps] = await db.query('SELECT * FROM fin_legacy_map ORDER BY idara_id, field, pay_mode, raw_value');
        const [perms] = await db.query('SELECT * FROM fin_role_permission ORDER BY role, action');
        return ok({ legacy_maps: maps, permissions: perms });
      }
      if (method === 'POST') {
        const handlers = {
          account: () => Admin.saveAccount(db, user, body), fund: () => Admin.saveFund(db, user, body),
          'legacy-map': () => Admin.saveLegacyMap(db, user, body), permission: () => Admin.setPermission(db, user, body),
          settings: () => Admin.updateSettings(db, user, body), 'series-book': () => Admin.setSeriesBook(db, user, body.series_id, body.book),
        };
        if (handlers[p1]) return ok(await handlers[p1]());
      }
    }

    // ---- legacy migration ----
    if (p0 === 'migration') {
      requirePerm(user, 'migrate');
      if (method === 'GET' && p1 === 'dryrun') return ok(await dryRun(db));
      if (method === 'GET' && p1 === 'compare') return ok(await compareTotals(db));
      if (method === 'GET' && p1 === 'batches') { const [b] = await db.query('SELECT * FROM fin_import_batch ORDER BY id DESC'); return ok(b); }
      if (method === 'POST' && p1 === 'backfill') return ok(await backfill(db, user));
      if (method === 'POST' && p1 === 'rollback-batch') return ok(await rollbackBatch(db, user, Number(body.id)));
      if (method === 'POST' && p1 === 'lock') return ok(await lockBatches(db, user));
    }

    // ---- audit trail ----
    if (method === 'GET' && p0 === 'audit') {
      requirePerm(user, 'view');
      const [rows] = await db.query('SELECT * FROM fin_audit WHERE entity = ? AND entity_id = ? ORDER BY id', [url.searchParams.get('entity'), url.searchParams.get('id')]);
      return ok(rows);
    }

    return NextResponse.json({ status: false, message: 'Not found' }, { status: 404 });
  } catch (err) {
    const { body, status } = jsonError(err);
    return NextResponse.json(body, { status });
  }
}

export const GET = (req, ctx) => handle(req, ctx, 'GET');
export const POST = (req, ctx) => handle(req, ctx, 'POST');
export const PUT = (req, ctx) => handle(req, ctx, 'PUT');
