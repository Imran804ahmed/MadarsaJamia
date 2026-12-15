# Finance Ledger Upgrade — runbook

Double-entry ledger for the Finance module (Madarsa Jamia Ali, Complex Jamia Ali, Fikreakhirat Welfare).
The existing slip screens keep working throughout. Nothing changes in the database until someone runs
`migrate.mjs apply`.

## 1. What the audit found (finances_slip, Dec 2025 – Oct 2026, 2,392 slips)

| Area | Finding | Effect |
|---|---|---|
| Amounts | `VARCHAR` with commas; no decimals in data; 27 slips are `00` | Parsed exactly into integer paisa; `00` slips kept as *cancelled* documents |
| Currency | Never stored (the form said "display only") | Every historical slip is treated as PKR and flagged `currency_assumed_PKR` |
| Balances | Old dashboard summed all currencies together in the browser | Ledger keeps balances per currency; no cross-currency total without a known rate |
| Numbering | Worked out in the browser as max + 1. Madarsa and Welfare follow **physical receipt books** (e.g. Madarsa book 48 reached 3400 in March, current receipts are in the 2700s). 18 slips cover whole ranges ("3451 to 3473"); 4 duplicate numbers, 3 null, 1 `NaN` | New numbers are checked under a database lock against every used number, including ranges. Clerks can type the printed number or leave it blank to auto-number |
| Cheques | 21 IN slips say "Cheque" with no bank | Posted to *Cheques Received – Pending Clearing* until Finance records clearance |
| Shared banks | Faysal 1482 and Meezan 4157 are used by all three idare | One account each; each idara's share is shown separately |
| Opening balances | Welfare Faysal shows OUT 3,110,260 > IN 2,803,934 | Money existed before the first slip, so opening balances are needed (§5) |
| Permissions | Server checked only "logged in". Any role, including non-finance editors, could create, edit or hard-delete slips | Finance permissions are now checked on the server for every action and idara |
| Edits | Any field of any slip could be overwritten or deleted, with no trail | Posted documents are frozen. Corrections go through a reversal plus a replacement. Everything is audited |

## 2. Design

**Idara is a self-balancing dimension.** Every voucher must balance per *idara + fund + currency*.
Movements between idare go through `1900 Inter-Idara Current Account`. This is correct whether the
three idare are one legal entity (the account nets to zero when combined) or separate entities
(it is their due-to / due-from). **Finance must confirm which structure applies** (§5).

Dimensions on every journal line: account (chart of accounts), idara, fund, donation type, branch/project, currency.

| Clerk chooses | Debit | Credit |
|---|---|---|
| Receipt (IN) | Cash / Bank / Cheques-pending (fund) | Income head from the donation type, e.g. 4100 Zakat (fund) |
| Payment (OUT) | Expense head, or asset (Land 1510, CWIP 1530), or liability | Cash / Bank, or *Cheques issued – not presented* when paid by cheque |
| Transfer, same idara and fund | Destination account | Source account |
| Transfer between funds | Destination (to-fund) + 3900 (from-fund) | 3900 (to-fund) + source (from-fund) |
| Transfer between idare | Destination + 1900 (to-idara) | 1900 + source (from-idara) |
| Currency exchange | Destination (new currency) + 3950 | 3950 + source (old currency) |
| Cheque cleared / presented | Bank, or 2160 | 1150, or Bank |
| Opening balance | Asset balances you enter | 3100 Accumulated Fund (added automatically) |
| Slip form "Transfer (Cash ⇄ Bank)" | Two linked slips `X-T{n}` (book `TRF`). OUT leg: Dr 3900 / Cr source, in the fund of its purpose. IN leg: Dr destination / Cr 3900, in the fund of its own purpose (same by default, e.g. Madarsa General → Food if chosen; Complex has one super head, so its transfers stay on Construction) | Same purpose: 3900 nets to zero in the fund. Different purposes: money moves between the two funds. Income and expense are not touched. Amount, date and term edits apply to both legs; deleting one leg deletes both |

Transfers never touch income or expense. Reversals are linked documents (`REV-…`) that offset the
original exactly; the original stays on record.

**Controls**
- Restricted funds may only be charged with their configured heads. Anything else needs an override reason and approval by a different user.
- Journals and opening balances always need approval.
- Optional approval threshold, and optional blocking when a fund or account balance is too low (otherwise a warning).
- Closed months refuse postings, reversals and clearings. Reopening a month needs a reason and is audited.

**Safety**
- Each voucher, its lines, document number, cheque, legacy mirror row and audit event are written in one transaction.
- An idempotency key stops double submissions from creating two vouchers. Posting the same voucher twice returns the first result.
- Number allocation runs under a `SELECT … FOR UPDATE` lock on the series, shared with the old slip form.

**Compatibility**
- Every posted IN/OUT also writes a `finances_slip` row. The old list, Summary, EditSlip print/PDF/JPG and Excel export keep working, and the voucher page links to that print layout.
- The only change to an existing table is a new nullable `finances_slip.currency` column.

## 3. Migration (run in this order)

All commands accept `--db NAME`. They read DB settings from `.env.local` or the environment.
**Take a database backup first.**

```bash
# 0. Optional rehearsal on a copy (copies finances_slip, login, sessions only)
node scripts/finance/clone-db.mjs jamia_fin_rehearsal
node scripts/finance/verify.mjs --db jamia_fin_e2e      # 28 automated end-to-end checks on its own copy

# 1. Install (additive: fin_* tables, finances_slip.currency, starter configuration)
node scripts/finance/migrate.mjs apply
node scripts/finance/migrate.mjs status

# 2. Review the mapping report (no writes)
node scripts/finance/migrate.mjs dryrun --out dryrun.json
#    or Finance Ledger → Migration in the portal

# 3. Finance reviews Setup → Legacy mappings and confirms or changes each row (see §5)

# 4. Backfill: one atomic batch; re-running only imports slips not yet linked
node scripts/finance/migrate.mjs backfill --yes
node scripts/finance/migrate.mjs compare          # every row must show difference 0

# 5. Changed a mapping after backfilling? Roll the batch back and backfill again (allowed until it is locked)
node scripts/finance/migrate.mjs rollback-batch <id> --yes

# 6. Enter opening balances as at 2025-12-23 (Finance Ledger → New entry → Opening balance; needs approval)

# 7. Cutover: lock the backfill, then in Setup → Cutover tick
#    "opening balances confirmed", "auto-post legacy slips", then "ledger is the official source"
node scripts/finance/migrate.mjs lock --yes
```

Historical slips are imported with their original dates. Opening balances are dated the day *before*
the first slip, so no movement is counted twice. The old dashboard cards switch to ledger balances
only after step 7.

## 4. Rollback

| When | How |
|---|---|
| Before lock | `rollback-batch <id> --yes` removes that batch's vouchers. Legacy slips are untouched |
| Anytime (full) | `node scripts/finance/migrate.mjs rollback --yes` drops every `fin_*` table. Add `--drop-currency-column` to also drop `finances_slip.currency` (this loses the currency of slips saved after the upgrade). The old pages detect the missing ledger and go back to their previous behaviour |
| After go-live | Prefer reversal entries over dropping tables, because vouchers posted in the ledger also exist as mirrored slips |

## 5. Finance must confirm

1. **Legal structure.** Are the three idare one legal entity or separate trusts? This decides whether 1900 is eliminated on consolidation or reported as due-to/due-from.
2. **Opening balances at 2025-12-23**, from bank statements and cash counts per idara, fund and currency: Faysal 1482, Meezan 4157, cash, and any foreign currency. None have been entered; the system will not guess them.
3. **Currency of historical slips.** All 2,392 are assumed PKR because currency was never saved. Name any slips that were actually USD/AED/SAR/GBP/EUR.
4. **Capitalisation.** Complex OUT for Land → `1510 Land`. Construction, Cement, Crush, Iron-rod, Labour and Water-proofing → `1530 Capital Work-in-Progress`, not expense. Confirm.
5. **Fund interpretation of Purpose.** IN purposes are proposed as donor-designated, restricted funds. Fitrah/Fidyah, Qurbani hides, Collection Box and Hafiz fees are proposed as income types under the General fund. Complex material names (Cement, Crush, …) are proposed as one Construction Fund. Salaries are paid from each idara's Salaries Fund. Confirm or change each row in Setup → Legacy mappings.
6. **Eligible heads per restricted fund**, and whether Zakat needs its own ring-fenced fund.
7. **Ambiguous items (posted to suspense / Unallocated until resolved):**
   - Blank purpose: Madarsa receipts 2051, 2057, 2066, 2075 (slips 18, 39, 70, 83)
   - Welfare OUT `F-29/01` "Col Box" 15,000 (slip 1995): which head and fund?
   - Welfare receipt 1139, "Ub Faysal Account", 500 (slip 173): which bank?
8. **21 cheque receipts with no bank** (e.g. Madarsa 2585, 2696, 2738; Complex 2366 … 2986). Record clearance in the ledger, or confirm they were cleared and into which bank.
9. **Numbering.**
   - Duplicates: Madarsa 2053 (slips 17, 22), Madarsa 2467 (1016, 1017), Welfare 1613 (1417, 1424).
   - No number: slips 1296, 1347 (`NaN`), 2213, 2332.
   - 27 zero-amount slips: confirm they are cancelled receipts.
10. **Rozgar Fund** has spending but no receipts recorded, so it shows negative. Confirm the source.
11. **Roles.** `admin` has every permission. `editorFin` can view, create, post, export, clear cheques and reconcile, but not approve, reverse, close periods, change setup or migrate. Adjust in Setup → Permissions; idara-limited roles are supported.

## 6. Known limitations

- Periods are closed for all idare at once, not per idara.
- Realised FX gain/loss is not computed. Exchanges are recorded at the transaction rate through `3950`.
- Transfers and reversals are not mirrored into `finances_slip`. Before cutover the old dashboard does not reflect them; after cutover its cards come from the ledger.
- Bank statement lines are entered by hand (no file import yet).
