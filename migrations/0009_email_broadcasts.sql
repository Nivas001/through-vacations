-- Email broadcast campaign history
CREATE TABLE IF NOT EXISTS travel_broadcasts (
  id TEXT PRIMARY KEY,
  subject TEXT NOT NULL,
  headline TEXT NOT NULL,
  audience_kind TEXT NOT NULL,
  audience_label TEXT NOT NULL,
  departure_id TEXT,
  recipient_count INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  sent_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_travel_broadcasts_created ON travel_broadcasts(created_at DESC);
