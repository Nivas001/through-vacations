-- Broadcasts v3: Rich email design blocks (themes, photos, gallery, trip cards, checklist, WhatsApp CTA)
-- plus D1-backed public media store so admin-uploaded photos render reliably in Gmail, Apple Mail & Outlook.

ALTER TABLE travel_broadcasts ADD COLUMN design_json TEXT;

CREATE TABLE IF NOT EXISTS travel_broadcast_media (
  id TEXT PRIMARY KEY NOT NULL,
  content_type TEXT NOT NULL,
  filename TEXT NOT NULL DEFAULT '',
  data_base64 TEXT NOT NULL,
  byte_size INTEGER NOT NULL DEFAULT 0,
  uploaded_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_travel_broadcast_media_created ON travel_broadcast_media(created_at DESC);
