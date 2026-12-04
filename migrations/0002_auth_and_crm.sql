-- Better Auth tables (SQLite / Cloudflare D1)
CREATE TABLE IF NOT EXISTS user (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  email_verified INTEGER NOT NULL DEFAULT 0,
  image TEXT,
  role TEXT NOT NULL DEFAULT 'traveler',
  branch TEXT NOT NULL DEFAULT 'pondicherry',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS session (
  id TEXT PRIMARY KEY NOT NULL,
  expires_at INTEGER NOT NULL,
  token TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS session_user_idx ON session(user_id);

CREATE TABLE IF NOT EXISTS account (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  access_token TEXT,
  refresh_token TEXT,
  id_token TEXT,
  access_token_expires_at INTEGER,
  refresh_token_expires_at INTEGER,
  scope TEXT,
  password TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS account_user_idx ON account(user_id);

CREATE TABLE IF NOT EXISTS verification (
  id TEXT PRIMARY KEY NOT NULL,
  identifier TEXT NOT NULL,
  value TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at INTEGER,
  updated_at INTEGER
);
CREATE INDEX IF NOT EXISTS verification_identifier_idx ON verification(identifier);

-- Unified Service Enquiries: flight bookings, passport assistance, B2B ground handling, contact messages, callbacks
CREATE TABLE IF NOT EXISTS travel_service_enquiries (
  id TEXT PRIMARY KEY NOT NULL,
  reference TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('flight', 'passport', 'b2b', 'contact', 'callback')),
  status TEXT NOT NULL DEFAULT 'new',
  branch TEXT NOT NULL DEFAULT 'pondicherry',
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL,
  internal_notes TEXT NOT NULL DEFAULT '',
  follow_up TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS travel_service_enquiries_kind_idx ON travel_service_enquiries(kind, created_at DESC);
CREATE INDEX IF NOT EXISTS travel_service_enquiries_status_idx ON travel_service_enquiries(status, created_at DESC);

-- Newsletter subscribers
CREATE TABLE IF NOT EXISTS travel_subscribers (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL
);

-- Payment ledger linked to booking/quote references
CREATE TABLE IF NOT EXISTS travel_payments (
  id TEXT PRIMARY KEY NOT NULL,
  request_reference TEXT NOT NULL REFERENCES travel_requests(reference) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount > 0),
  method TEXT NOT NULL CHECK (method IN ('upi', 'cash', 'bank', 'card')),
  note TEXT NOT NULL DEFAULT '',
  recorded_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS travel_payments_ref_idx ON travel_payments(request_reference, created_at DESC);

-- CRM metadata & 10-step workflow stage + 19-point quotation storage for travel_requests
CREATE TABLE IF NOT EXISTS travel_request_meta (
  reference TEXT PRIMARY KEY NOT NULL REFERENCES travel_requests(reference) ON DELETE CASCADE,
  workflow_stage TEXT NOT NULL DEFAULT 'enquiry',
  branch TEXT NOT NULL DEFAULT 'pondicherry',
  internal_notes TEXT NOT NULL DEFAULT '',
  follow_up TEXT,
  quotation_json TEXT,
  updated_at TEXT NOT NULL
);

-- Verified customer testimonials (never fabricated)
CREATE TABLE IF NOT EXISTS travel_testimonials (
  id TEXT PRIMARY KEY NOT NULL,
  customer_name TEXT NOT NULL,
  destination TEXT NOT NULL,
  travel_date TEXT NOT NULL DEFAULT '',
  rating INTEGER NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  quote TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'Google',
  published INTEGER NOT NULL DEFAULT 1 CHECK (published IN (0, 1)),
  created_at TEXT NOT NULL
);

-- Key-value JSON store for editable website CMS collections (packages, offers, stories, faqs, settings, branches, gallery, announcement)
CREATE TABLE IF NOT EXISTS travel_site_store (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
