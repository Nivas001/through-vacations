-- People the team unticked for an email. Kept separately from the final list, so a reopened draft
-- still leaves them out while anyone who joined the list later is included.
ALTER TABLE travel_broadcasts ADD COLUMN excluded_emails_json TEXT;
