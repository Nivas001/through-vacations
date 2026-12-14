-- Optional explicit package slug link for testimonials/reviews (empty = auto-match by destination)
ALTER TABLE travel_testimonials ADD COLUMN package_slug TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS travel_testimonials_package_slug_idx
  ON travel_testimonials(package_slug)
  WHERE package_slug != '';
