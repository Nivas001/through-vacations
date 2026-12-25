-- The quotation a voucher was made from, and the booking it belongs to.
ALTER TABLE travel_documents ADD COLUMN parent_id TEXT;
ALTER TABLE travel_documents ADD COLUMN booking_ref TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS travel_documents_booking_idx ON travel_documents (booking_ref);

INSERT OR IGNORE INTO travel_number_series (name, prefix, width, next) VALUES ('hotel', 'TV-HOT-', 4, 1), ('hotel-voucher', 'TV-HV-', 4, 1);

-- Private files, such as a hotel's confirmation. Only the team can open them, unlike travel_media, which is public.
CREATE TABLE IF NOT EXISTS travel_files (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES travel_documents(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL,
  uploaded_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS travel_files_document_idx ON travel_files (document_id);
-- A row can hold 2 MB, so a file is kept in pieces.
CREATE TABLE IF NOT EXISTS travel_file_parts (
  file_id TEXT NOT NULL REFERENCES travel_files(id) ON DELETE CASCADE,
  part INTEGER NOT NULL,
  data_base64 TEXT NOT NULL,
  PRIMARY KEY (file_id, part)
);
