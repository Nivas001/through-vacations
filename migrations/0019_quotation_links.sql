-- A private web page for a quotation. The address itself is never stored: it is worked out from the row and the
-- server's secret, so a copy of this database can't open anyone's page.
CREATE TABLE IF NOT EXISTS travel_document_links (
  token_hash TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES travel_documents(id) ON DELETE CASCADE,
  nonce TEXT NOT NULL,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL,
  -- The last time the customer, not the team, opened it.
  opened_at TEXT,
  -- An address that was switched off never works again.
  off_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS travel_document_links_one_on ON travel_document_links (document_id) WHERE off_at IS NULL;

-- What the customer answered on that page: their acceptance, or a question.
CREATE TABLE IF NOT EXISTS travel_document_answers (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES travel_documents(id) ON DELETE CASCADE,
  -- The version they were looking at, kept in travel_document_versions.
  version INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('accept', 'question')),
  name TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  -- For an acceptance: the option's place in that version, its name and its price.
  option_index INTEGER,
  option_name TEXT NOT NULL DEFAULT '',
  price INTEGER,
  at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS travel_document_answers_idx ON travel_document_answers (document_id, at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS travel_document_answers_one_accept ON travel_document_answers (document_id, version) WHERE kind = 'accept';
