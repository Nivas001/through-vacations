-- Website photos uploaded from the admin desk (package covers and galleries, journal, gallery, banner).
-- Records elsewhere hold only the short /api/media/<id> address, so the package list stays far below
-- D1's 2 MB row limit no matter how many photos are added.
CREATE TABLE IF NOT EXISTS travel_media (
  id TEXT PRIMARY KEY NOT NULL,
  content_type TEXT NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp')),
  filename TEXT NOT NULL DEFAULT '',
  data_base64 TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  uploaded_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_travel_media_created ON travel_media(created_at DESC);
