-- Broadcasts v2: Resend quota telemetry log + scheduled/draft campaign fields

CREATE TABLE IF NOT EXISTS travel_email_log (
  id TEXT PRIMARY KEY NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('broadcast', 'transactional')),
  category TEXT NOT NULL DEFAULT 'general',
  recipient_email TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  broadcast_id TEXT,
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed')),
  resend_id TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_travel_email_log_created ON travel_email_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_travel_email_log_source_created ON travel_email_log(source, created_at DESC);

ALTER TABLE travel_broadcasts ADD COLUMN status TEXT NOT NULL DEFAULT 'sent';
ALTER TABLE travel_broadcasts ADD COLUMN scheduled_for TEXT;
ALTER TABLE travel_broadcasts ADD COLUMN sent_at TEXT;
ALTER TABLE travel_broadcasts ADD COLUMN badge_text TEXT NOT NULL DEFAULT 'NEW UPDATE';
ALTER TABLE travel_broadcasts ADD COLUMN message TEXT NOT NULL DEFAULT '';
ALTER TABLE travel_broadcasts ADD COLUMN cta_label TEXT NOT NULL DEFAULT '';
ALTER TABLE travel_broadcasts ADD COLUMN cta_url TEXT NOT NULL DEFAULT '';
ALTER TABLE travel_broadcasts ADD COLUMN highlight_label TEXT NOT NULL DEFAULT '';
ALTER TABLE travel_broadcasts ADD COLUMN highlight_value TEXT NOT NULL DEFAULT '';
ALTER TABLE travel_broadcasts ADD COLUMN highlight_note TEXT NOT NULL DEFAULT '';
ALTER TABLE travel_broadcasts ADD COLUMN selected_recipients_json TEXT;
ALTER TABLE travel_broadcasts ADD COLUMN include_held INTEGER NOT NULL DEFAULT 0;
ALTER TABLE travel_broadcasts ADD COLUMN updated_at TEXT NOT NULL DEFAULT (datetime('now'));

CREATE INDEX IF NOT EXISTS idx_travel_broadcasts_status_sched ON travel_broadcasts(status, scheduled_for);
