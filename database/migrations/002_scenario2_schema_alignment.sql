-- Additive alignment migration for the Scenario 2 supplier workflow and import audit.
-- Safe for databases that have already applied 001_initial.sql.
ALTER TABLE submissions ADD COLUMN previous_price TEXT;
ALTER TABLE submissions ADD COLUMN previous_currency TEXT;
ALTER TABLE submissions ADD COLUMN previous_price_per INTEGER;
ALTER TABLE submissions ADD COLUMN change_percent TEXT;

ALTER TABLE import_runs ADD COLUMN source_summary_json TEXT;
ALTER TABLE data_import_warnings ADD COLUMN import_run_id TEXT REFERENCES import_runs(id);

CREATE INDEX IF NOT EXISTS idx_import_warnings_run ON data_import_warnings(import_run_id, id);
