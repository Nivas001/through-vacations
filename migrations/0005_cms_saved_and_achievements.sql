-- Cross-device saved / favourite tours per logged-in user
CREATE TABLE IF NOT EXISTS travel_user_saved (
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  package_slug TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (user_id, package_slug)
);
CREATE INDEX IF NOT EXISTS travel_user_saved_user_idx ON travel_user_saved(user_id, created_at DESC);

-- Verified holographic achievement cards earned by travellers
CREATE TABLE IF NOT EXISTS travel_user_achievements (
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  awarded_at TEXT NOT NULL,
  source_ref TEXT,
  awarded_by TEXT NOT NULL DEFAULT 'system',
  PRIMARY KEY (user_id, slug)
);
CREATE INDEX IF NOT EXISTS travel_user_achievements_user_idx ON travel_user_achievements(user_id, awarded_at DESC);
