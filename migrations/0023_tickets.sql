-- Flight and train quotations, and ticket confirmations, use the same tables as every other document.
INSERT OR IGNORE INTO travel_number_series (name, prefix, width, next) VALUES ('flight', 'TV-FLT-', 4, 1), ('train', 'TV-RAIL-', 4, 1), ('ticket-voucher', 'TV-TKT-', 4, 1);
-- Passport details and dates of birth for a flight quotation. Kept apart so nothing else ever carries them, and erased after the trip.
CREATE TABLE IF NOT EXISTS travel_document_papers (
  document_id TEXT PRIMARY KEY REFERENCES travel_documents(id) ON DELETE CASCADE,
  details TEXT NOT NULL,
  saved_by TEXT NOT NULL,
  saved_at TEXT NOT NULL
);
