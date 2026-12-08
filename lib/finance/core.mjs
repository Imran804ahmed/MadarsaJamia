// Shared server-side helpers for the finance ledger: auth, permissions, settings, audit, reference data.

export class FinError extends Error {
  constructor(message, status = 400, details = undefined) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// ---------- Auth & permissions ----------

export async function getFinanceUser(db, request) {
  const email = request.headers.get('x-email-id');
  const sessionId = request.headers.get('x-session-id');
  if (!email || !sessionId) throw new FinError('Unauthorized', 401);
  const [rows] = await db.query(
    `SELECT l.email_id, l.user_name, l.user_roll FROM sessions s
     JOIN login l ON l.email_id = s.user_email
     WHERE s.user_email = ? AND s.session_id = ? AND l.is_active = 1 LIMIT 1`,
    [email, sessionId]
  );
  if (!rows.length) throw new FinError('Unauthorized', 401);
  return loadUserPermissions(db, rows[0]);
}

export async function loadUserPermissions(db, login) {
  const roles = String(login.user_roll || '').split(',').map((r) => r.trim()).filter(Boolean);
  let perms = [];
  if (roles.length) {
    const [p] = await db.query(
      `SELECT action, idara_id FROM fin_role_permission WHERE role IN (${roles.map(() => '?').join(',')})`,
      roles
    );
    perms = p;
  }
  return { email: login.email_id, name: login.user_name, roles, perms };
}

// true if user may do `action` (optionally for a specific idara)
export function can(user, action, idaraId = null) {
  return user.perms.some((p) =>
    (p.action === '*' || p.action === action) &&
    (p.idara_id === null || idaraId === null || Number(p.idara_id) === Number(idaraId)));
}

// null = every idara; otherwise the list of idara ids the user may use for `action`
export function allowedIdaras(user, action) {
  const rel = user.perms.filter((p) => p.action === '*' || p.action === action);
  if (rel.some((p) => p.idara_id === null)) return null;
  return [...new Set(rel.map((p) => Number(p.idara_id)))];
}

export function requirePerm(user, action, idaraId = null) {
  if (!can(user, action, idaraId)) {
    throw new FinError(`You do not have the "${action}" finance permission${idaraId ? ' for this idara' : ''}.`, 403);
  }
}

// ---------- Settings ----------

export async function getSettings(db) {
  const [rows] = await db.query('SELECT setting_key, setting_value FROM fin_setting');
  const s = {};
  for (const r of rows) s[r.setting_key] = r.setting_value;
  return s;
}

export async function setSetting(conn, key, value, user) {
  await conn.query(
    `INSERT INTO fin_setting (setting_key, setting_value, updated_by) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
    [key, value == null ? null : String(value), user?.email || null]
  );
}

// ---------- Audit ----------

export async function audit(conn, user, entity, entityId, action, { reason = null, before = null, after = null } = {}) {
  await conn.query(
    `INSERT INTO fin_audit (entity, entity_id, action, reason, before_json, after_json, user_email, user_name)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [entity, String(entityId), action, reason,
      before ? JSON.stringify(before) : null, after ? JSON.stringify(after) : null,
      user?.email || null, user?.name || null]
  );
}

// ---------- Reference data ----------

export async function loadRefs(db) {
  const [idaras] = await db.query('SELECT * FROM fin_idara ORDER BY id');
  const [accounts] = await db.query('SELECT * FROM fin_account ORDER BY code');
  const [accountIdara] = await db.query('SELECT * FROM fin_account_idara');
  const [funds] = await db.query('SELECT * FROM fin_fund ORDER BY code');
  const [rules] = await db.query('SELECT * FROM fin_fund_head_rule');
  const [donationTypes] = await db.query('SELECT * FROM fin_donation_type ORDER BY id');
  const [projects] = await db.query('SELECT * FROM fin_project ORDER BY code');
  const byId = (arr) => new Map(arr.map((x) => [Number(x.id), x]));
  const refs = {
    idaras, accounts, funds, donationTypes, projects,
    idaraById: byId(idaras), accountById: byId(accounts), fundById: byId(funds),
    donationTypeById: byId(donationTypes), projectById: byId(projects),
    accountByCode: new Map(accounts.map((a) => [a.code, a])),
    fundByCode: new Map(funds.map((f) => [f.code, f])),
    idaraByLegacy: new Map(idaras.map((i) => [i.legacy_name, i])),
    idaraByCode: new Map(idaras.map((i) => [i.code, i])),
    accountIdaras: new Map(),
    fundRules: new Map(),
  };
  for (const r of accountIdara) {
    const k = Number(r.account_id);
    if (!refs.accountIdaras.has(k)) refs.accountIdaras.set(k, new Set());
    refs.accountIdaras.get(k).add(Number(r.idara_id));
  }
  for (const r of rules) {
    const k = Number(r.fund_id);
    if (!refs.fundRules.has(k)) refs.fundRules.set(k, new Set());
    refs.fundRules.get(k).add(Number(r.account_id));
  }
  return refs;
}

export function accountAllowedForIdara(refs, accountId, idaraId) {
  const set = refs.accountIdaras.get(Number(accountId));
  return !set || set.has(Number(idaraId));
}

export function fundAllowedForIdara(refs, fundId, idaraId) {
  const f = refs.fundById.get(Number(fundId));
  return !!f && (f.idara_id === null || Number(f.idara_id) === Number(idaraId));
}

export const MONEY_SUBTYPES = ['cash', 'bank', 'cheque_in'];
export const LIQUID_SUBTYPES = ['cash', 'bank', 'cheque_in', 'cheque_out'];

export async function ensureInstalled(db) {
  try {
    await db.query('SELECT 1 FROM fin_schema_version LIMIT 1');
  } catch {
    throw new FinError('The finance ledger is not installed yet. Run: node scripts/finance/migrate.mjs apply', 503);
  }
}

// Wraps a route handler with JSON error handling.
export function jsonError(err) {
  const status = err instanceof FinError ? err.status : 500;
  if (status === 500) console.error('[finance]', err);
  return { body: { status: false, message: err?.message || 'Server error', details: err?.details }, status };
}
