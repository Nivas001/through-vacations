-- Link verified customer-submitted reviews to their user account & completed booking (1 review per booking)
ALTER TABLE travel_testimonials ADD COLUMN traveler_id TEXT;
ALTER TABLE travel_testimonials ADD COLUMN booking_reference TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS travel_testimonials_booking_ref_uidx
  ON travel_testimonials(booking_reference)
  WHERE booking_reference IS NOT NULL AND booking_reference != '';

-- Track last admin alert timestamp for expired seat holds so cron never spams
ALTER TABLE travel_request_meta ADD COLUMN hold_alert_sent_at TEXT;
