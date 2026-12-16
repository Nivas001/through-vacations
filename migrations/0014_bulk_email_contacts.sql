-- Bulk email contacts: enrich travel_subscribers with optional contact name, list/group tag, and import source
-- so admins can bulk-import CSV / Google Drive / Sheets email lists, organize them into named groups,
-- and target specific groups or selected individuals from the Admin Email Broadcasts desk.

ALTER TABLE travel_subscribers ADD COLUMN name TEXT NOT NULL DEFAULT '';
ALTER TABLE travel_subscribers ADD COLUMN group_name TEXT NOT NULL DEFAULT '';
ALTER TABLE travel_subscribers ADD COLUMN source TEXT NOT NULL DEFAULT 'website';

CREATE INDEX IF NOT EXISTS idx_travel_subscribers_group ON travel_subscribers(group_name, created_at DESC);
