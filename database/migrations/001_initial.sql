PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS suppliers (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, country TEXT, city TEXT, currency TEXT,
  active INTEGER NOT NULL DEFAULT 1, sap_known INTEGER NOT NULL DEFAULT 1, source_ref TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS materials (
  id TEXT PRIMARY KEY, description TEXT NOT NULL, material_group TEXT, uom TEXT,
  active INTEGER NOT NULL DEFAULT 1, sap_known INTEGER NOT NULL DEFAULT 1, source_ref TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY, description TEXT NOT NULL, plant TEXT NOT NULL DEFAULT '1000',
  active INTEGER NOT NULL DEFAULT 1, source_ref TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('supplier','item_manager','procurement','administrator')),
  supplier_id TEXT REFERENCES suppliers(id), password_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1, failed_login_count INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
  CHECK((role='supplier' AND supplier_id IS NOT NULL) OR (role<>'supplier' AND supplier_id IS NULL))
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL, created_at TEXT NOT NULL, last_seen_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);
CREATE TABLE IF NOT EXISTS fx_rates (
  currency TEXT NOT NULL, valid_from TEXT NOT NULL, rate_to_myr TEXT NOT NULL,
  source_ref TEXT, PRIMARY KEY(currency, valid_from)
);
CREATE TABLE IF NOT EXISTS supplier_materials (
  supplier_id TEXT NOT NULL REFERENCES suppliers(id), material_id TEXT NOT NULL REFERENCES materials(id),
  baseline_price TEXT NOT NULL, currency TEXT NOT NULL, price_per INTEGER NOT NULL,
  uom TEXT NOT NULL, valid_from TEXT NOT NULL, valid_to TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1, source_ref TEXT NOT NULL,
  PRIMARY KEY(supplier_id, material_id)
);
CREATE INDEX IF NOT EXISTS idx_supplier_material_material ON supplier_materials(material_id);
CREATE TABLE IF NOT EXISTS bom_lines (
  product_id TEXT NOT NULL REFERENCES products(id), item_no TEXT NOT NULL,
  material_id TEXT NOT NULL REFERENCES materials(id), qty TEXT NOT NULL, uom TEXT NOT NULL,
  current_unit_cost_myr TEXT NOT NULL, current_value_myr TEXT NOT NULL,
  valid_from TEXT, source_ref TEXT NOT NULL,
  PRIMARY KEY(product_id, item_no, material_id)
);
CREATE INDEX IF NOT EXISTS idx_bom_product ON bom_lines(product_id);
CREATE TABLE IF NOT EXISTS old_bom_lines (
  product_id TEXT NOT NULL REFERENCES products(id), item_no TEXT NOT NULL,
  material_id TEXT NOT NULL REFERENCES materials(id), description TEXT NOT NULL,
  qty TEXT NOT NULL, uom TEXT NOT NULL, old_unit_cost_myr TEXT NOT NULL,
  old_ext_cost_myr TEXT NOT NULL, source_ref TEXT NOT NULL,
  PRIMARY KEY(product_id, item_no, material_id)
);
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY, supplier_id TEXT NOT NULL REFERENCES suppliers(id),
  material_id TEXT NOT NULL REFERENCES materials(id), price TEXT NOT NULL,
  currency TEXT NOT NULL, price_per INTEGER NOT NULL CHECK(price_per IN (1,100,1000)),
  uom TEXT NOT NULL, effective_date TEXT NOT NULL, reason TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending','approved','rejected')) DEFAULT 'pending',
  flagged INTEGER NOT NULL DEFAULT 0, submitted_at TEXT NOT NULL,
  decided_at TEXT, decided_by TEXT REFERENCES users(id), decision_reason TEXT,
  UNIQUE(supplier_id, material_id, effective_date)
);
CREATE INDEX IF NOT EXISTS idx_submissions_queue ON submissions(status, submitted_at);
CREATE INDEX IF NOT EXISTS idx_submissions_effective ON submissions(supplier_id, material_id, status, effective_date);
CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY, actor_user_id TEXT, actor_role TEXT, action TEXT NOT NULL,
  entity_type TEXT NOT NULL, entity_id TEXT, old_value_json TEXT, new_value_json TEXT,
  reason TEXT, request_id TEXT, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_events(entity_type, entity_id, created_at);
CREATE TRIGGER IF NOT EXISTS audit_events_no_update BEFORE UPDATE ON audit_events
BEGIN SELECT RAISE(ABORT, 'audit_events are append-only'); END;
CREATE TRIGGER IF NOT EXISTS audit_events_no_delete BEFORE DELETE ON audit_events
BEGIN SELECT RAISE(ABORT, 'audit_events are append-only'); END;
CREATE TABLE IF NOT EXISTS login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ip_key TEXT NOT NULL, attempted_at TEXT NOT NULL, success INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON login_attempts(ip_key, attempted_at);
CREATE TABLE IF NOT EXISTS ai_call_logs (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), model TEXT NOT NULL,
  prompt_version TEXT NOT NULL, input_tokens INTEGER, output_tokens INTEGER, input_summary TEXT, output_summary TEXT,
  estimated_cost_usd TEXT NOT NULL, latency_ms INTEGER NOT NULL, status TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS data_import_warnings (
  id INTEGER PRIMARY KEY AUTOINCREMENT, severity TEXT NOT NULL, code TEXT NOT NULL,
  message TEXT NOT NULL, source_ref TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS import_runs (
  id TEXT PRIMARY KEY, started_at TEXT NOT NULL, finished_at TEXT,
  status TEXT NOT NULL, summary_json TEXT, error_text TEXT
);
CREATE TABLE IF NOT EXISTS setup_ai_tests (
  key_hash TEXT PRIMARY KEY, model TEXT NOT NULL, base_url TEXT NOT NULL, tested_at TEXT NOT NULL, expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS outbox (
  id TEXT PRIMARY KEY, recipient_user_id TEXT, event_type TEXT NOT NULL,
  payload_json TEXT NOT NULL, created_at TEXT NOT NULL, delivered_at TEXT
);
