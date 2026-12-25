-- Quotations and vouchers. One row per document, saved separately from every other.
CREATE TABLE IF NOT EXISTS travel_clients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  -- The last ten digits, so "+91 98765 43210" and "9876543210" are the same person.
  phone_key TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '' COLLATE NOCASE,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS travel_clients_phone_idx ON travel_clients (phone_key);
CREATE INDEX IF NOT EXISTS travel_clients_email_idx ON travel_clients (email);

CREATE TABLE IF NOT EXISTS travel_documents (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  number TEXT UNIQUE,
  thv_id TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  version INTEGER NOT NULL DEFAULT 1,
  client_id TEXT REFERENCES travel_clients(id) ON DELETE SET NULL,
  title TEXT NOT NULL DEFAULT '',
  guest TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL DEFAULT '',
  destination TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL DEFAULT '',
  valid_until TEXT NOT NULL DEFAULT '',
  price TEXT NOT NULL DEFAULT '',
  -- Never holds a cost, profit or private note: those are in travel_document_costs.
  details TEXT NOT NULL,
  created_at TEXT NOT NULL,
  saved_at TEXT NOT NULL,
  saved_by TEXT NOT NULL DEFAULT '',
  -- A deleted document keeps its row, emptied, so its numbers are never given out again.
  deleted_at TEXT
);
CREATE INDEX IF NOT EXISTS travel_documents_list_idx ON travel_documents (kind, saved_at DESC);
CREATE INDEX IF NOT EXISTS travel_documents_thv_idx ON travel_documents (thv_id);

CREATE TABLE IF NOT EXISTS travel_document_costs (
  document_id TEXT PRIMARY KEY REFERENCES travel_documents(id) ON DELETE CASCADE,
  details TEXT NOT NULL
);

-- Exactly what the customer was sent.
CREATE TABLE IF NOT EXISTS travel_document_versions (
  document_id TEXT NOT NULL REFERENCES travel_documents(id) ON DELETE CASCADE,
  version INTEGER NOT NULL,
  contents TEXT NOT NULL,
  sent_at TEXT NOT NULL,
  PRIMARY KEY (document_id, version)
);

CREATE TABLE IF NOT EXISTS travel_document_events (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  document_id TEXT NOT NULL REFERENCES travel_documents(id) ON DELETE CASCADE,
  at TEXT NOT NULL,
  who TEXT NOT NULL,
  what TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS travel_document_events_idx ON travel_document_events (document_id, sequence DESC);

CREATE TABLE IF NOT EXISTS travel_number_series (
  name TEXT PRIMARY KEY,
  prefix TEXT NOT NULL,
  width INTEGER NOT NULL,
  next INTEGER NOT NULL
);
INSERT OR IGNORE INTO travel_number_series (name, prefix, width, next) VALUES ('thv', 'THV', 6, 1), ('tour', 'TV-QTN-', 4, 1);

CREATE TABLE IF NOT EXISTS travel_hotels (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL,
  saved_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS travel_document_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  value TEXT NOT NULL,
  saved_at TEXT NOT NULL
);

-- Carry over the itineraries saved in the old quote builder. That list stays where it is, as a backup.
INSERT OR IGNORE INTO travel_documents (id, kind, title, destination, price, details, created_at, saved_at)
SELECT json_extract(item.value, '$.id'), 'tour',
  COALESCE(json_extract(item.value, '$.title'), ''), COALESCE(json_extract(item.value, '$.destination'), ''), COALESCE(json_extract(item.value, '$.totalPrice'), ''),
  item.value,
  COALESCE(json_extract(item.value, '$.updatedAt'), '2026-12-25T00:00:00.000Z'),
  COALESCE(json_extract(item.value, '$.updatedAt'), '2026-12-25T00:00:00.000Z')
FROM travel_site_store AS store, json_each(CASE WHEN json_valid(store.value) THEN store.value ELSE '[]' END) AS item
WHERE store.key = 'quote_itineraries' AND json_extract(item.value, '$.id') IS NOT NULL;
