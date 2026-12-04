-- Expand travel_testimonials with trip duration, customer photos array, homepage featured toggle, and sort order
ALTER TABLE travel_testimonials ADD COLUMN trip_duration TEXT NOT NULL DEFAULT '';
ALTER TABLE travel_testimonials ADD COLUMN photos TEXT NOT NULL DEFAULT '[]';
ALTER TABLE travel_testimonials ADD COLUMN featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1));
ALTER TABLE travel_testimonials ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 100;

-- Seed the 6 verified customer testimonials supplied by Through Vacations (Google Reviews)
INSERT OR IGNORE INTO travel_testimonials (id, customer_name, destination, trip_duration, travel_date, rating, quote, source, photos, featured, sort_order, published, created_at) VALUES
(
  'rev-bhuvaneswar-phuquoc',
  'Bhuvaneswar',
  'Phu Quoc, Vietnam',
  '5 Nights / 6 Days',
  '',
  5,
  'Our 5N6D Phu Quoc trip planned through Through Vacations was a wonderful experience. Everything was well organized from the beginning, and the whole trip went smoothly without any stress. We really enjoyed exploring Phu Quoc, especially the beautiful beaches, Grand World, VinWonders, the cable car ride, and the island sightseeing. Every place was amazing, and we had enough time to enjoy everything without feeling rushed. The hotel arrangements, airport transfers, sightseeing, and activity timings were all properly managed. The team was always available whenever we needed any help. Thank you for making our Phu Quoc trip so comfortable and memorable!',
  'Google Reviews',
  '["/media/testimonials/image1.png","/media/testimonials/image2.png","/media/testimonials/image3.png"]',
  1,
  10,
  1,
  '2026-12-01T10:00:00.000Z'
),
(
  'rev-vijayaprathap-malaysia',
  'Vijaya Prathap',
  'Malaysia',
  '',
  '',
  5,
  'Recently went on a Malaysia trip and my friend Vijay took care of everything. From flight tickets, currency exchange, hotels, sightseeing to MDAC, he handled the entire process. Everything went smoothly and he was always there to help whenever needed. Really happy with his coordination and support. Thanks to Vijay and Through Vacations!',
  'Google Reviews',
  '["/media/testimonials/image13.png","/media/testimonials/image14.png","/media/testimonials/image15.png","/media/testimonials/image16.png"]',
  1,
  20,
  1,
  '2026-11-28T10:00:00.000Z'
),
(
  'rev-senthamizh-manali',
  'Senthamizh Selvan',
  'Manali & Shimla, India',
  '',
  '',
  5,
  'We experienced amazing fun with Through Vacations package. We felt safe and visited all the places in Manali and Shimla.',
  'Google Reviews',
  '["/media/testimonials/image7.png","/media/testimonials/image8.png","/media/testimonials/image9.png"]',
  1,
  30,
  1,
  '2026-11-25T10:00:00.000Z'
),
(
  'rev-ashin-thailand',
  'Ashin Rohith',
  'Thailand',
  '',
  '',
  5,
  'Had a really good time in Thailand with my friends. We enjoyed the whole trip and made some great memories. Thanks to Through Vacations!',
  'Google Reviews',
  '["/media/testimonials/image4.png","/media/testimonials/image5.png","/media/testimonials/image6.png"]',
  0,
  40,
  1,
  '2026-11-22T10:00:00.000Z'
),
(
  'rev-livin-singapore',
  'LiViN oP',
  'Singapore',
  '',
  '',
  5,
  'Our Singapore trip was well arranged by Through Vacations. Special thanks to Mr. Pagalavan for his excellent visa support and tour guidance.',
  'Google Reviews',
  '["/media/testimonials/image10.png","/media/testimonials/image11.png","/media/testimonials/image12.png"]',
  0,
  50,
  1,
  '2026-11-20T10:00:00.000Z'
),
(
  'rev-yazhini-danang',
  'Yazhini',
  'Da Nang, Vietnam',
  '',
  '',
  5,
  'Our Da Nang trip was really nice and we enjoyed a lot. Thanks to Through Vacations.',
  'Google Reviews',
  '[]',
  0,
  60,
  1,
  '2026-11-18T10:00:00.000Z'
);
