-- Finance ledger — migration 001 (additive only).
-- Creates the fin_* tables. Never alters or deletes existing finances_slip data;
-- the only change to finances_slip is one new nullable column (currency).
-- Apply with:  node scripts/finance/migrate.mjs apply
-- Roll back with: node scripts/finance/migrate.mjs rollback   (drops fin_* tables only)

CREATE TABLE IF NOT EXISTS fin_schema_version (
  version INT NOT NULL PRIMARY KEY,
  applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fin_setting (
  setting_key VARCHAR(64) NOT NULL PRIMARY KEY,
  setting_value TEXT NULL,
  updated_by VARCHAR(100) NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fin_idara (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  legacy_name VARCHAR(100) NOT NULL UNIQUE,      -- value stored in finances_slip.slip_method
  legal_entity VARCHAR(100) NULL,                 -- NULL until Finance confirms the legal structure
  doc_prefix VARCHAR(5) NOT NULL,                 -- C / M / F (existing OUT prefix)
  is_active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Chart of accounts: headings (is_posting = 0) and posting-level accounts.
CREATE TABLE IF NOT EXISTS fin_account (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(10) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  name_ur VARCHAR(120) NULL,
  type ENUM('asset','liability','net_assets','income','expense') NOT NULL,
  subtype VARCHAR(20) NULL,     -- cash | bank | cheque_in | cheque_out | inter_idara | fund_transfer | fx | opening | suspense | fixed_asset | cwip
  parent_id INT NULL,
  is_posting TINYINT(1) NOT NULL DEFAULT 1,
  currency CHAR(3) NULL,        -- fixed currency for money accounts (NULL = line takes the document currency)
  legacy_label VARCHAR(100) NULL, -- finances_slip.transac_method / amount_purpose label this account mirrors to
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  KEY ix_fin_account_parent (parent_id),
  CONSTRAINT fk_fin_account_parent FOREIGN KEY (parent_id) REFERENCES fin_account(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Which idare may use a head. No rows for an account = available to all idare.
CREATE TABLE IF NOT EXISTS fin_account_idara (
  account_id INT NOT NULL,
  idara_id INT NOT NULL,
  PRIMARY KEY (account_id, idara_id),
  CONSTRAINT fk_fai_account FOREIGN KEY (account_id) REFERENCES fin_account(id),
  CONSTRAINT fk_fai_idara FOREIGN KEY (idara_id) REFERENCES fin_idara(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fin_fund (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  idara_id INT NULL,                              -- NULL = usable by every idara
  restriction ENUM('general','restricted') NOT NULL DEFAULT 'general',
  legacy_label VARCHAR(100) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  description VARCHAR(255) NULL,
  CONSTRAINT fk_fin_fund_idara FOREIGN KEY (idara_id) REFERENCES fin_idara(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Heads a restricted fund may be charged with. Anything else needs approval + reason.
CREATE TABLE IF NOT EXISTS fin_fund_head_rule (
  fund_id INT NOT NULL,
  account_id INT NOT NULL,
  PRIMARY KEY (fund_id, account_id),
  CONSTRAINT fk_ffhr_fund FOREIGN KEY (fund_id) REFERENCES fin_fund(id),
  CONSTRAINT fk_ffhr_account FOREIGN KEY (account_id) REFERENCES fin_account(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fin_donation_type (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  legacy_label VARCHAR(100) NULL,
  default_income_account_id INT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_fdt_account FOREIGN KEY (default_income_account_id) REFERENCES fin_account(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fin_project (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  kind ENUM('branch','project') NOT NULL DEFAULT 'project',
  idara_id INT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_fin_project_idara FOREIGN KEY (idara_id) REFERENCES fin_idara(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Document number series. Numbers are allocated under SELECT ... FOR UPDATE at posting.
CREATE TABLE IF NOT EXISTS fin_doc_series (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  idara_id INT NOT NULL,
  doc_type ENUM('IN','OUT','TRF','JV','REV','OB','CLR') NOT NULL,
  format VARCHAR(40) NOT NULL,                    -- e.g. '{n}' or 'C-{n:2}/01'
  next_number BIGINT NOT NULL DEFAULT 1,
  current_book VARCHAR(20) NULL,
  UNIQUE KEY ux_series (idara_id, doc_type),
  CONSTRAINT fk_series_idara FOREIGN KEY (idara_id) REFERENCES fin_idara(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fin_import_batch (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  kind VARCHAR(30) NOT NULL,
  status ENUM('active','locked','rolled_back') NOT NULL DEFAULT 'active',
  summary_json LONGTEXT NULL,
  created_by VARCHAR(100) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  locked_by VARCHAR(100) NULL,
  locked_at DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fin_voucher (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  voucher_type ENUM('IN','OUT','TRF','JV','REV','OB','CLR') NOT NULL,
  status ENUM('draft','pending_approval','posted','cancelled') NOT NULL DEFAULT 'draft',
  is_reversed TINYINT(1) NOT NULL DEFAULT 0,
  reverses_id INT NULL,
  reversed_by_id INT NULL,
  replaces_id INT NULL,
  idara_id INT NOT NULL,
  series_id INT NULL,
  doc_no VARCHAR(64) NULL,
  requested_no VARCHAR(64) NULL,                  -- pre-printed book number typed by the clerk (checked for uniqueness at posting)
  dup_seq INT NOT NULL DEFAULT 0,                 -- >0 only for preserved historical duplicate numbers
  book_no VARCHAR(20) NULL,
  voucher_date DATE NOT NULL,
  party_title VARCHAR(20) NULL,
  party_name VARCHAR(150) NULL,
  party_phone VARCHAR(50) NULL,
  narration VARCHAR(500) NULL,
  feedback VARCHAR(100) NULL,
  signature VARCHAR(100) NULL,
  currency CHAR(3) NOT NULL DEFAULT 'PKR',
  amount_minor BIGINT NOT NULL DEFAULT 0,         -- document amount in original currency (minor units)
  fx_rate DECIMAL(18,8) NULL,                     -- units of base currency per 1 unit of document currency
  fx_rate_date DATE NULL,
  base_amount_minor BIGINT NULL,
  fund_id INT NULL,
  donation_type_id INT NULL,
  head_account_id INT NULL,                       -- counterpart (income / expense / asset / liability)
  money_account_id INT NULL,                      -- cash / bank / cheque account (source for TRF)
  to_money_account_id INT NULL,
  to_idara_id INT NULL,
  to_fund_id INT NULL,
  project_id INT NULL,
  cheque_no VARCHAR(40) NULL,
  cheque_bank VARCHAR(100) NULL,
  cheque_date DATE NULL,
  lines_json LONGTEXT NULL,                       -- manual lines for JV / OB drafts
  override_reason VARCHAR(500) NULL,
  approval_required TINYINT(1) NOT NULL DEFAULT 0,
  approval_reasons VARCHAR(500) NULL,
  idempotency_key VARCHAR(64) NULL,
  legacy_slip_id INT NULL,
  legacy_purpose VARCHAR(100) NULL,
  legacy_term VARCHAR(100) NULL,
  legacy_method VARCHAR(50) NULL,
  import_batch_id INT NULL,
  review_flags VARCHAR(500) NULL,
  created_by VARCHAR(100) NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by VARCHAR(100) NULL, updated_at DATETIME NULL,
  submitted_by VARCHAR(100) NULL, submitted_at DATETIME NULL,
  approved_by VARCHAR(100) NULL, approved_at DATETIME NULL,
  posted_by VARCHAR(100) NULL, posted_at DATETIME NULL,
  reversed_by_user VARCHAR(100) NULL, reversed_at DATETIME NULL, reversal_reason VARCHAR(500) NULL,
  UNIQUE KEY ux_voucher_number (series_id, doc_no, dup_seq),
  UNIQUE KEY ux_voucher_idem (idempotency_key),
  UNIQUE KEY ux_voucher_legacy (legacy_slip_id),
  KEY ix_voucher_date (voucher_date),
  KEY ix_voucher_status (status, voucher_type),
  KEY ix_voucher_batch (import_batch_id),
  CONSTRAINT fk_v_idara FOREIGN KEY (idara_id) REFERENCES fin_idara(id),
  CONSTRAINT fk_v_series FOREIGN KEY (series_id) REFERENCES fin_doc_series(id),
  CONSTRAINT fk_v_fund FOREIGN KEY (fund_id) REFERENCES fin_fund(id),
  CONSTRAINT fk_v_head FOREIGN KEY (head_account_id) REFERENCES fin_account(id),
  CONSTRAINT fk_v_money FOREIGN KEY (money_account_id) REFERENCES fin_account(id),
  CONSTRAINT fk_v_reverses FOREIGN KEY (reverses_id) REFERENCES fin_voucher(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Journal lines exist only for posted vouchers; they are the authoritative ledger.
CREATE TABLE IF NOT EXISTS fin_journal_line (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  voucher_id INT NOT NULL,
  line_no INT NOT NULL,
  voucher_date DATE NOT NULL,
  account_id INT NOT NULL,
  idara_id INT NOT NULL,
  fund_id INT NULL,
  donation_type_id INT NULL,
  project_id INT NULL,
  currency CHAR(3) NOT NULL,
  debit_minor BIGINT NOT NULL DEFAULT 0,
  credit_minor BIGINT NOT NULL DEFAULT 0,
  base_debit_minor BIGINT NULL,
  base_credit_minor BIGINT NULL,
  memo VARCHAR(255) NULL,
  UNIQUE KEY ux_line (voucher_id, line_no),
  KEY ix_line_account_date (account_id, voucher_date),
  KEY ix_line_dims (idara_id, fund_id, currency),
  CONSTRAINT fk_jl_voucher FOREIGN KEY (voucher_id) REFERENCES fin_voucher(id),
  CONSTRAINT fk_jl_account FOREIGN KEY (account_id) REFERENCES fin_account(id),
  CONSTRAINT fk_jl_idara FOREIGN KEY (idara_id) REFERENCES fin_idara(id),
  CONSTRAINT fk_jl_fund FOREIGN KEY (fund_id) REFERENCES fin_fund(id),
  CONSTRAINT ck_jl_side CHECK ((debit_minor >= 0 AND credit_minor >= 0) AND (debit_minor = 0 OR credit_minor = 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fin_cheque (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  voucher_id INT NOT NULL,
  direction ENUM('in','out') NOT NULL,
  cheque_no VARCHAR(40) NULL,
  cheque_bank VARCHAR(100) NULL,
  cheque_date DATE NULL,
  idara_id INT NOT NULL,
  fund_id INT NULL,
  currency CHAR(3) NOT NULL,
  amount_minor BIGINT NOT NULL,
  bank_account_id INT NULL,                       -- bank it was deposited to / drawn on (known at clearing)
  status ENUM('pending','cleared','bounced','cancelled') NOT NULL DEFAULT 'pending',
  clearing_voucher_id INT NULL,
  cleared_date DATE NULL,
  notes VARCHAR(255) NULL,
  UNIQUE KEY ux_cheque_voucher (voucher_id),
  CONSTRAINT fk_cheque_voucher FOREIGN KEY (voucher_id) REFERENCES fin_voucher(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fin_period (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  period_start DATE NOT NULL UNIQUE,
  period_end DATE NOT NULL,
  status ENUM('open','closed') NOT NULL DEFAULT 'open',
  closed_by VARCHAR(100) NULL, closed_at DATETIME NULL,
  reopened_by VARCHAR(100) NULL, reopened_at DATETIME NULL, reopen_reason VARCHAR(500) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Server-side permissions. role = a value used in login.user_roll; idara_id NULL = all idare.
CREATE TABLE IF NOT EXISTS fin_role_permission (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  role VARCHAR(50) NOT NULL,
  action VARCHAR(30) NOT NULL,
  idara_id INT NULL,
  UNIQUE KEY ux_role_action (role, action, idara_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fin_audit (
  id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  entity VARCHAR(30) NOT NULL,
  entity_id VARCHAR(40) NOT NULL,
  action VARCHAR(40) NOT NULL,
  reason VARCHAR(500) NULL,
  before_json LONGTEXT NULL,
  after_json LONGTEXT NULL,
  user_email VARCHAR(100) NULL,
  user_name VARCHAR(100) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_audit_entity (entity, entity_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Legacy value -> dimension mapping (Amount Term / Purpose / Payment option).
CREATE TABLE IF NOT EXISTS fin_legacy_map (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  idara_id INT NOT NULL,
  pay_mode VARCHAR(3) NOT NULL,                   -- IN / OUT / * (any)
  field ENUM('purpose','term','method') NOT NULL,
  raw_value VARCHAR(191) NOT NULL,
  norm_value VARCHAR(191) NOT NULL,
  fund_id INT NULL,
  account_id INT NULL,
  donation_type_id INT NULL,
  project_id INT NULL,
  status ENUM('proposed','confirmed','ambiguous') NOT NULL DEFAULT 'proposed',
  note VARCHAR(255) NULL,
  UNIQUE KEY ux_legacy_map (idara_id, pay_mode, field, norm_value)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS fin_bank_statement (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  account_id INT NOT NULL,
  currency CHAR(3) NOT NULL,
  statement_date DATE NOT NULL,
  closing_balance_minor BIGINT NOT NULL,
  status ENUM('draft','finalized') NOT NULL DEFAULT 'draft',
  notes VARCHAR(255) NULL,
  created_by VARCHAR(100) NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  finalized_by VARCHAR(100) NULL, finalized_at DATETIME NULL,
  CONSTRAINT fk_bs_account FOREIGN KEY (account_id) REFERENCES fin_account(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Items on the statement that are not (yet) in the books: charges, profit, unknown credits.
CREATE TABLE IF NOT EXISTS fin_bank_statement_item (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  statement_id INT NOT NULL,
  item_date DATE NOT NULL,
  description VARCHAR(255) NOT NULL,
  amount_minor BIGINT NOT NULL,                   -- + money in, - money out
  resolved_voucher_id INT NULL,
  CONSTRAINT fk_bsi_statement FOREIGN KEY (statement_id) REFERENCES fin_bank_statement(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A ledger line on a bank account that appeared on a statement (cleared).
CREATE TABLE IF NOT EXISTS fin_recon_match (
  line_id BIGINT NOT NULL PRIMARY KEY,
  statement_id INT NOT NULL,
  matched_by VARCHAR(100) NULL,
  matched_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rm_line FOREIGN KEY (line_id) REFERENCES fin_journal_line(id),
  CONSTRAINT fk_rm_statement FOREIGN KEY (statement_id) REFERENCES fin_bank_statement(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO fin_schema_version (version) VALUES (1);
