-- Exclude expired unpaid seat holds from departure availability counts

DROP VIEW IF EXISTS travel_departure_availability;
CREATE VIEW travel_departure_availability AS
SELECT d.*, COALESCE((
  SELECT SUM(r.party_size) FROM travel_requests r
  WHERE r.departure_id = d.id
    AND (
      r.status IN ('confirmed', 'paid', 'completed')
      OR (
        r.status = 'held'
        AND unixepoch(COALESCE(json_extract(r.details, '$.holdExpiresAt'), datetime(r.created_at, '+48 hours'))) >= unixepoch('now')
      )
    )
), 0) AS website_seats
FROM travel_departures d;
