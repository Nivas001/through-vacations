CREATE TABLE travel_departures (
  id TEXT PRIMARY KEY,
  package_slug TEXT NOT NULL,
  start_date TEXT NOT NULL,
  published INTEGER NOT NULL CHECK (published IN (0, 1)),
  status TEXT NOT NULL CHECK (status IN ('open', 'filling', 'full', 'closed')),
  seats_total INTEGER NOT NULL CHECK (seats_total > 0),
  seats_booked INTEGER NOT NULL CHECK (seats_booked BETWEEN 0 AND seats_total),
  details TEXT NOT NULL
);

CREATE INDEX travel_departures_upcoming ON travel_departures(published, start_date);

CREATE TABLE travel_requests (
  reference TEXT PRIMARY KEY,
  request_key TEXT NOT NULL UNIQUE,
  traveler_id TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('booking', 'quote')),
  departure_id TEXT REFERENCES travel_departures(id) ON DELETE RESTRICT,
  party_size INTEGER NOT NULL CHECK (party_size > 0),
  status TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  created_at TEXT NOT NULL,
  details TEXT NOT NULL
);

CREATE INDEX travel_requests_owner ON travel_requests(traveler_id, created_at DESC);
CREATE INDEX travel_requests_departure ON travel_requests(departure_id, status);
CREATE INDEX travel_requests_recent ON travel_requests(created_at DESC);

CREATE VIEW travel_departure_availability AS
SELECT d.*, COALESCE((
  SELECT SUM(r.party_size) FROM travel_requests r
  WHERE r.departure_id = d.id AND r.status IN ('confirmed', 'paid', 'completed')
), 0) AS website_seats
FROM travel_departures d;

CREATE TRIGGER travel_confirm_capacity
BEFORE UPDATE OF status ON travel_requests
WHEN NEW.departure_id IS NOT NULL
  AND NEW.status IN ('confirmed', 'paid', 'completed')
  AND OLD.status NOT IN ('confirmed', 'paid', 'completed')
BEGIN
  SELECT RAISE(ABORT, 'travel_capacity') WHERE NOT EXISTS (
    SELECT 1 FROM travel_departure_availability d WHERE d.id = NEW.departure_id
      AND NEW.party_size <= d.seats_total - d.seats_booked - d.website_seats
  );
END;

CREATE TRIGGER travel_edit_capacity
BEFORE UPDATE OF seats_total, seats_booked ON travel_departures
BEGIN
  SELECT RAISE(ABORT, 'travel_capacity') WHERE EXISTS (
    SELECT 1 FROM travel_departure_availability d WHERE d.id = OLD.id
      AND d.website_seats > NEW.seats_total - NEW.seats_booked
  );
END;

CREATE TABLE travel_conversations (
  traveler_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL
);

CREATE TABLE travel_messages (
  sequence INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL,
  traveler_id TEXT NOT NULL REFERENCES travel_conversations(traveler_id),
  sender TEXT NOT NULL CHECK (sender IN ('traveler', 'team')),
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (traveler_id, id)
);

CREATE INDEX travel_messages_thread ON travel_messages(traveler_id, sequence DESC);

CREATE TRIGGER travel_keep_requested_departure
BEFORE UPDATE OF package_slug, start_date ON travel_departures
WHEN (OLD.package_slug <> NEW.package_slug OR OLD.start_date <> NEW.start_date)
  AND EXISTS (SELECT 1 FROM travel_requests WHERE departure_id = OLD.id AND status <> 'cancelled')
BEGIN
  SELECT RAISE(ABORT, 'travel_departure_in_use');
END;
