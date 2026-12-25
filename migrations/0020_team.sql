-- People the owner lets into the admin. The owners' own addresses are in TRAVEL_TEAM_EMAILS and are never kept
-- here, so nobody can lock the company out.
CREATE TABLE IF NOT EXISTS travel_staff (
  email TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'manager', 'staff')),
  -- What this one person may do beyond the Staff role, as a JSON list.
  extra TEXT NOT NULL DEFAULT '[]',
  added_at TEXT NOT NULL,
  added_by TEXT NOT NULL,
  saved_at TEXT NOT NULL
);

-- What the team did, for the owner to look back on. Changes to quotations and vouchers are in travel_document_events.
CREATE TABLE IF NOT EXISTS travel_activity (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  who TEXT NOT NULL,
  what TEXT NOT NULL,
  -- A booking or document number, never a customer's details.
  about TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS travel_activity_at ON travel_activity (at DESC);
CREATE INDEX IF NOT EXISTS travel_document_events_at ON travel_document_events (at DESC);
