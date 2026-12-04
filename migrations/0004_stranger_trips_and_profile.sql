-- Stranger trips immediate seat holding, confirmed customer trip details, and user profile contact storage

DROP VIEW IF EXISTS travel_departure_availability;
CREATE VIEW travel_departure_availability AS
SELECT d.*, COALESCE((
  SELECT SUM(r.party_size) FROM travel_requests r
  WHERE r.departure_id = d.id AND r.status IN ('held', 'confirmed', 'paid', 'completed')
), 0) AS website_seats
FROM travel_departures d;

DROP TRIGGER IF EXISTS travel_hold_capacity;
CREATE TRIGGER travel_hold_capacity
BEFORE INSERT ON travel_requests
WHEN NEW.departure_id IS NOT NULL
  AND NEW.status IN ('held', 'confirmed', 'paid', 'completed')
BEGIN
  SELECT RAISE(ABORT, 'travel_capacity') WHERE NOT EXISTS (
    SELECT 1 FROM travel_departure_availability d WHERE d.id = NEW.departure_id
      AND NEW.party_size <= d.seats_total - d.seats_booked - d.website_seats
  );
END;

DROP TRIGGER IF EXISTS travel_confirm_capacity;
CREATE TRIGGER travel_confirm_capacity
BEFORE UPDATE OF status ON travel_requests
WHEN NEW.departure_id IS NOT NULL
  AND NEW.status IN ('held', 'confirmed', 'paid', 'completed')
  AND OLD.status NOT IN ('held', 'confirmed', 'paid', 'completed')
BEGIN
  SELECT RAISE(ABORT, 'travel_capacity') WHERE NOT EXISTS (
    SELECT 1 FROM travel_departure_availability d WHERE d.id = NEW.departure_id
      AND NEW.party_size <= d.seats_total - d.seats_booked - d.website_seats
  );
END;

CREATE UNIQUE INDEX IF NOT EXISTS travel_requests_one_active_per_departure
  ON travel_requests(traveler_id, departure_id)
  WHERE traveler_id IS NOT NULL
    AND departure_id IS NOT NULL
    AND status IN ('held', 'confirmed', 'paid');

ALTER TABLE travel_request_meta ADD COLUMN confirmed_total INTEGER;
ALTER TABLE travel_request_meta ADD COLUMN trip_details_json TEXT;

CREATE TABLE IF NOT EXISTS travel_user_profiles (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  phone TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);
