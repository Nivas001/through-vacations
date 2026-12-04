import type { PackageMode } from "../types";

type DayEntry = PackageMode["plans"][number]["itinerary"][number];

/**
 * Verified client package details from Through Vacations Google Drive (International):
 * - Bali: 9 Customised Packages (Couple / Family / Friends × 3N/4D, 4N/5D, 5N/6D)
 * - Dubai: 6 Packages (Couple / Family × 3N/4D, 4N/5D, 5N/6D)
 * - Maldives: Couple Resort + Water Villa Split Stay (3N/4D & 4N/5D)
 * - Phu Quoc: 4 Packages (Couple / Family × 3N/4D, 4N/5D)
 * - Sri Lanka: 6 Packages (Couple / Family × 3N/4D, 4N/5D, 5N/6D)
 */

/* ═══════════════════════════════════════════════════════════════════════════
   1. BALI — 9 CUSTOMISED PACKAGES (COUPLE / FAMILY / FRIENDS × 3N, 4N, 5N)
   ═══════════════════════════════════════════════════════════════════════════ */

export const BALI_PRICE_NOTES: string[] = [
  "All prices are indicative land package estimates per person on twin-sharing basis (3-star hotels & private mainland transfers).",
  "International flight tickets, Indonesia Visa / e-VOA, and Bali Tourist Levy are excluded from all packages.",
  "Nusa Penida speedboat trips depend on sea conditions; Mount Batur sunrise trek depends on weather & fitness suitability.",
  "Child rates, peak-season supplements (Christmas / New Year), GST & TCS (if applicable) are confirmed in your final quote.",
];

export const BALI_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  { title: "Private Pool Villa Upgrade (Ubud / Seminyak)", note: "Upgrade 1–2 Ubud nights to a private pool villa with floating breakfast on request." },
  { title: "Seminyak Beach Clubs & Sunset Cruises", note: "Finns, Atlas, or Potato Head beach club seating & Jimbaran seafood sunsets available as add-ons." },
];

const BALI_TERMS: string[] = [
  "3-star hotel accommodation with daily breakfast (Kuta & Ubud splits on 4N/5N packages).",
  "Private airport pickup/drop and private mainland sightseeing transfers (vehicle size matches group).",
  "International flights, Indonesia Visa / e-VOA, Bali Tourist Levy, travel insurance, GST & TCS are excluded.",
  "Nusa Penida fast boat tours are subject to sea & weather conditions.",
  "Mount Batur sunrise trekking requires good physical fitness and favourable mountain weather.",
  "Peak-season supplements apply during Christmas, New Year, and public holidays.",
];

export const BALI_MODES: PackageMode[] = [
  {
    id: "bali-couple",
    label: "Couple Special – Romantic Bali",
    shortLabel: "Couple Special",
    vehicleKind: "couple",
    transportLabel: "Private AC car & fast boat to Nusa Penida",
    pickupDrop: "Ngurah Rai International Airport, Bali (DPS)",
    subtitle: "Romantic candlelight dinners, Uluwatu Kecak sunset dance, Bali Swing, Couple's Balinese Spa, and turquoise Nusa Penida cliffs.",
    idealFor: "Couples & honeymooners seeking romance, cliffs & Ubud serenity",
    travellerPreset: { type: "Couples", adults: 2, children: 0 },
    terms: BALI_TERMS,
    plans: [
      {
        nights: 3, days: 4, durationLabel: "3 Nights / 4 Days", pricePerPerson: 28999, minPax: 2,
        priceBasis: "Couple Special · Per Person · Twin Sharing (Flights Excluded)",
        stayBreakdown: "3N Kuta (3-star hotel)",
        mealsSummary: "Daily breakfast + Romantic Candlelight Dinner",
        upgradeBadge: "Ubud Swing, Uluwatu Kecak & Candlelight Dinner",
        highlights: ["Kintamani Volcano & Tegalalang Rice Terrace", "Bali Swing standard entry included", "Uluwatu Temple & Kecak Fire Dance", "Romantic candlelight dinner for two"],
        summary: "Bali Romantic Escape 3N/4D — Kintamani Volcano, Tegalalang Rice Terrace, Bali Swing, Padang Padang Beach, Uluwatu Temple Kecak Fire Dance & a romantic candlelight dinner.",
        itinerary: [
          { day: 1, title: "Arrival in Bali", stops: ["Bali Airport (DPS)", "Kuta Beach"], overnight: "Kuta", bullets: ["Arrive at Ngurah Rai International Airport, meet & greet, and private transfer to Kuta hotel.", "Check-in and evening free for beachside leisure."] },
          { day: 2, title: "Kintamani & Ubud Tour", badge: "Bali Swing Included", stops: ["Kintamani Volcano", "Tegalalang Rice Terrace", "Ubud Art Market", "Bali Swing"], overnight: "Kuta", bullets: ["Visit Kintamani Volcano viewpoint and explore Tegalalang Rice Terrace.", "Visit Ubud Art Market and enjoy the iconic Bali Swing experience. Return to hotel."] },
          { day: 3, title: "Uluwatu & Romantic Evening", badge: "Kecak + Candlelight Dinner", stops: ["Padang Padang Beach", "Uluwatu Temple", "Kecak Fire Dance"], overnight: "Kuta", bullets: ["Visit Padang Padang Beach and clifftop Uluwatu Temple.", "Watch the dramatic sunset Kecak Fire Dance followed by a romantic candlelight dinner for two."] },
          { day: 4, title: "Departure", stops: ["Bali Airport (DPS)"], overnight: "Departure", bullets: ["Breakfast, check-out, and private airport transfer."] },
        ],
        inclusions: ["3 nights 3-star hotel accommodation & daily breakfast.", "Private airport pickup/drop & private sightseeing transportation.", "Kintamani, Ubud, Tegalalang & Bali Swing (standard package).", "Uluwatu Temple, Kecak Fire Dance entry & romantic candlelight dinner for two.", "Local driver charges & parking."],
        exclusions: ["International flight tickets, Visa / e-VOA & Bali tourist levy.", "Lunch and dinner except the specified romantic dinner.", "Personal expenses, travel insurance, tips, GST/TCS & optional activities."],
      },
      {
        nights: 4, days: 5, durationLabel: "4 Nights / 5 Days", pricePerPerson: 32999, minPax: 2,
        priceBasis: "Couple Special · Per Person · 2N Kuta + 2N Ubud (Flights Excluded)",
        stayBreakdown: "2N Kuta + 2N Ubud",
        mealsSummary: "Daily breakfast + Romantic Candlelight Dinner",
        upgradeBadge: "+ Nusa Penida Speedboat & 60-Min Couple Spa",
        highlights: ["2N Kuta + 2N Ubud split stay", "Nusa Penida West Island tour + fast boat", "60-minute Couple's Balinese Spa", "Bali Swing & Romantic Candlelight Dinner"],
        summary: "Bali Honeymoon Discovery 4N/5D — adds a full-day Nusa Penida West Island speedboat tour, 2 peaceful nights in Ubud, and a 60-minute Couple's Spa session.",
        itinerary: [
          { day: 1, title: "Arrival in Bali", stops: ["Bali Airport (DPS)", "Kuta Beach"], overnight: "Kuta", bullets: ["Private airport pickup to Kuta hotel, check-in & beach evening."] },
          { day: 2, title: "Nusa Penida West Island Tour", badge: "Fast Boat Included", stops: ["Kelingking Beach", "Broken Beach", "Angel's Billabong", "Crystal Bay"], overnight: "Kuta", bullets: ["Early transfer to Sanur Harbour and speedboat to Nusa Penida.", "Visit Kelingking Beach, Broken Beach, Angel's Billabong (sea conditions permitting) & Crystal Bay. Return to Kuta."] },
          { day: 3, title: "Transfer to Ubud & Sightseeing", badge: "Waterfall + Swing", stops: ["Tegenungan Waterfall", "Tegalalang Rice Terrace", "Bali Swing", "Ubud Art Market"], overnight: "Ubud", bullets: ["Breakfast, check-out, visit Tegenungan Waterfall, Tegalalang Rice Terrace, Bali Swing & Ubud Market.", "Check-in to your Ubud hotel."] },
          { day: 4, title: "Kintamani, Spa & Candlelight Dinner", badge: "Couple Spa + Dinner", stops: ["Kintamani Volcano", "Coffee Plantation"], overnight: "Ubud", bullets: ["Visit Kintamani Volcano viewpoint, local coffee plantation & traditional villages.", "Unwind with a 60-minute couple's Balinese spa session followed by a romantic candlelight dinner."] },
          { day: 5, title: "Departure", stops: ["Bali Airport (DPS)"], overnight: "Departure", bullets: ["Breakfast, check-out & private airport transfer."] },
        ],
        inclusions: ["4 nights 3-star hotels (2N Kuta + 2N Ubud) & daily breakfast.", "Private airport transfers & Kuta–Ubud hotel transfer.", "Nusa Penida West Island full-day tour with return fast boat & island transport.", "Ubud, Tegenungan, Kintamani sightseeing & Bali Swing entry.", "60-minute couple's spa session & romantic candlelight dinner.", "Driver charges & parking."],
        exclusions: ["International flight tickets, Visa / e-VOA & Bali tourist levy.", "Lunch and dinner except the romantic dinner.", "Optional water sports, travel insurance, tips, personal expenses & GST/TCS."],
      },
      {
        nights: 5, days: 6, durationLabel: "5 Nights / 6 Days", pricePerPerson: 37999, minPax: 2,
        priceBasis: "Couple Special · Per Person · 2N Kuta + 3N Ubud (Flights Excluded)",
        stayBreakdown: "2N Kuta + 3N Ubud",
        mealsSummary: "Daily breakfast + Kintamani Lunch + Candlelight Dinner",
        upgradeBadge: "+ Uluwatu Kecak Dance & 3rd Night in Ubud",
        highlights: ["2N Kuta + 3N Ubud ultimate split", "Nusa Penida West Island speedboat tour", "Uluwatu Temple & Kecak Fire Dance", "Couple's Spa + Candlelight Dinner"],
        summary: "Bali Ultimate Couple Holiday 5N/6D — combines EVERY iconic highlight: Nusa Penida, Ubud waterfalls & Bali Swing, Kintamani volcano, Uluwatu Kecak Dance, Couple's Spa & candlelight dinner.",
        itinerary: [
          { day: 1, title: "Arrival in Bali", stops: ["Bali Airport (DPS)", "Kuta Beach"], overnight: "Kuta", bullets: ["Airport pickup, Kuta hotel check-in & beach evening."] },
          { day: 2, title: "Nusa Penida West Tour", badge: "Fast Boat Included", stops: ["Kelingking Beach", "Broken Beach", "Angel's Billabong", "Crystal Bay"], overnight: "Kuta", bullets: ["Speedboat from Sanur Harbour to Nusa Penida covering Kelingking, Broken Beach, Angel's Billabong & Crystal Bay."] },
          { day: 3, title: "Kuta to Ubud", badge: "Waterfalls & Swing", stops: ["Tegenungan Waterfall", "Tegalalang Rice Terrace", "Bali Swing", "Ubud Palace"], overnight: "Ubud", bullets: ["Check-out, visit Tegenungan Waterfall, Tegalalang Rice Terrace, Bali Swing, Ubud Palace & Art Market. Check-in at Ubud."] },
          { day: 4, title: "Kintamani Volcano Tour", stops: ["Kintamani Volcano", "Coffee Plantation"], overnight: "Ubud", bullets: ["Kintamani viewpoint, coffee plantation, traditional Balinese villages & local lunch."] },
          { day: 5, title: "Uluwatu, Kecak, Spa & Dinner", badge: "Grand Romantic Finale", stops: ["Uluwatu Temple", "Kecak Fire Dance", "Padang Padang Beach"], overnight: "Ubud", bullets: ["Visit Uluwatu Temple, Kecak Fire Dance & Padang Padang Beach, plus couple's spa session and romantic candlelight dinner."] },
          { day: 6, title: "Departure", stops: ["Bali Airport (DPS)"], overnight: "Departure", bullets: ["Breakfast, check-out & private airport transfer."] },
        ],
        inclusions: ["5 nights 3-star hotels (2N Kuta + 3N Ubud) & daily breakfast.", "Private airport & inter-hotel transfers.", "Nusa Penida West Island tour with return fast boat & island transport.", "Ubud, Kintamani, Bali Swing, Uluwatu Temple & Kecak Fire Dance entries.", "Couple's spa session & romantic candlelight dinner."],
        exclusions: ["International flights, Visa / e-VOA & Bali tourist levy.", "Unlisted meals, optional activities, travel insurance, tips & GST/TCS."],
      },
    ],
  },
  {
    id: "bali-family",
    label: "Family Special – Bali Family Fun",
    shortLabel: "Family Special",
    vehicleKind: "family",
    transportLabel: "Private AC family car + fast boat (5N)",
    pickupDrop: "Ngurah Rai International Airport, Bali (DPS)",
    subtitle: "Kid-friendly Bali Safari & Marine Park, Tanjung Benoa Banana Boat & Glass Bottom Boat, rice terraces, and Nusa Penida.",
    idealFor: "Families with kids & multi-generational holidays",
    travellerPreset: { type: "Family", adults: 2, children: 2 },
    terms: BALI_TERMS,
    plans: [
      {
        nights: 3, days: 4, durationLabel: "3 Nights / 4 Days", pricePerPerson: 25999, minPax: 2,
        priceBasis: "Family Special · Per Person · Twin Sharing (Flights Excluded)",
        stayBreakdown: "3N Kuta (3-star hotel)",
        mealsSummary: "Daily hotel breakfast (3 breakfasts)",
        upgradeBadge: "Includes Bali Safari & Marine Park",
        highlights: ["Bali Safari & Marine Park admission", "Kintamani Volcano & Tegalalang", "Bali Swing standard entry", "Private airport & sightseeing car"],
        summary: "Bali Family Fun 3N/4D — combines Ubud's rice terraces, Kintamani volcano, and Bali Swing with a full family day at Bali Safari & Marine Park.",
        itinerary: [
          { day: 1, title: "Arrival in Bali", stops: ["Bali Airport (DPS)", "Kuta Beach"], overnight: "Kuta", bullets: ["Private airport pickup, hotel check-in & relaxed evening."] },
          { day: 2, title: "Ubud & Kintamani Tour", badge: "Bali Swing", stops: ["Kintamani Volcano", "Tegalalang Rice Terrace", "Ubud Art Market", "Bali Swing"], overnight: "Kuta", bullets: ["Visit Kintamani Volcano viewpoint, Tegalalang Rice Terrace, Ubud Art Market & Bali Swing."] },
          { day: 3, title: "Bali Safari & Marine Park", badge: "Wildlife Park Included", stops: ["Bali Safari & Marine Park"], overnight: "Kuta", bullets: ["Full family visit to Bali Safari & Marine Park with animal exhibits and scheduled shows."] },
          { day: 4, title: "Departure", stops: ["Bali Airport (DPS)"], overnight: "Departure", bullets: ["Breakfast, check-out & private airport transfer."] },
        ],
        inclusions: ["3 nights 3-star hotel & daily breakfast.", "Private airport & sightseeing transfers.", "Kintamani, Tegalalang, Bali Swing & Bali Safari & Marine Park standard admission."],
        exclusions: ["International flights, Visa / e-VOA, Bali tourist levy, lunch/dinner, premium safari add-ons, insurance & GST/TCS."],
      },
      {
        nights: 4, days: 5, durationLabel: "4 Nights / 5 Days", pricePerPerson: 32999, minPax: 2,
        priceBasis: "Family Special · Per Person · 2N Kuta + 2N Ubud (Flights Excluded)",
        stayBreakdown: "2N Kuta + 2N Ubud",
        mealsSummary: "Daily hotel breakfast (4 breakfasts)",
        upgradeBadge: "+ Tanjung Benoa Water Rides & Ubud Stay",
        highlights: ["Banana Boat & Glass Bottom Boat included", "2N Kuta + 2N Ubud split stay", "Bali Safari & Marine Park included", "Tegenungan Waterfall & Tegalalang"],
        summary: "Bali Family Explorer 4N/5D — adds Tanjung Benoa Banana Boat & Glass Bottom Boat rides, Nusa Dua Beach, Tegenungan Waterfall, and 2 nights in Ubud alongside Bali Safari.",
        itinerary: [
          { day: 1, title: "Arrival in Bali", stops: ["Bali Airport (DPS)", "Kuta Beach"], overnight: "Kuta", bullets: ["Airport pickup to Kuta hotel, check-in & leisure."] },
          { day: 2, title: "Water Sports & Nusa Dua", badge: "2 Rides Included", stops: ["Tanjung Benoa", "Nusa Dua Beach"], overnight: "Kuta", bullets: ["Visit Tanjung Benoa with included Banana Boat & Glass Bottom Boat rides, Nusa Dua Beach & shopping."] },
          { day: 3, title: "Ubud Transfer & Sightseeing", stops: ["Tegenungan Waterfall", "Tegalalang Rice Terrace", "Ubud Art Market"], overnight: "Ubud", bullets: ["Check-out, visit Tegenungan Waterfall, Tegalalang Rice Terrace & Ubud Market. Check-in at Ubud."] },
          { day: 4, title: "Kintamani & Bali Safari", badge: "Safari Included", stops: ["Kintamani Volcano", "Coffee Plantation", "Bali Safari & Marine Park"], overnight: "Ubud", bullets: ["Kintamani Volcano viewpoint, coffee plantation & Bali Safari & Marine Park."] },
          { day: 5, title: "Departure", stops: ["Bali Airport (DPS)"], overnight: "Departure", bullets: ["Breakfast, check-out & private airport transfer."] },
        ],
        inclusions: ["4 nights 3-star hotels (2N Kuta + 2N Ubud) & daily breakfast.", "Private airport & inter-hotel transfers.", "Tanjung Benoa Banana Boat & Glass Bottom Boat rides + Nusa Dua visit.", "Tegenungan Waterfall, Tegalalang, Kintamani & Bali Safari & Marine Park admission."],
        exclusions: ["International flights, Visa / e-VOA, Bali tourist levy, lunch/dinner, extra water sports, insurance & GST/TCS."],
      },
      {
        nights: 5, days: 6, durationLabel: "5 Nights / 6 Days", pricePerPerson: 38999, minPax: 2,
        priceBasis: "Family Special · Per Person · 2N Kuta + 3N Ubud (Flights Excluded)",
        stayBreakdown: "2N Kuta + 3N Ubud",
        mealsSummary: "Daily hotel breakfast (5 breakfasts)",
        upgradeBadge: "+ Full-Day Nusa Penida Island Tour",
        highlights: ["Nusa Penida speedboat tour included", "Banana Boat & Glass Bottom Boat", "Bali Safari & Marine Park included", "2N Kuta + 3N Ubud family pace"],
        summary: "Bali Complete Family Vacation 5N/6D — adds a full-day Nusa Penida West Island speedboat excursion and Water Blow viewpoint alongside Tanjung Benoa rides, Ubud & Bali Safari.",
        itinerary: [
          { day: 1, title: "Arrival in Bali", stops: ["Bali Airport (DPS)", "Kuta Beach"], overnight: "Kuta", bullets: ["Airport pickup, Kuta hotel check-in & leisure."] },
          { day: 2, title: "Tanjung Benoa & Nusa Dua", badge: "Water Rides", stops: ["Tanjung Benoa", "Nusa Dua Beach"], overnight: "Kuta", bullets: ["Banana Boat, Glass Bottom Boat, Nusa Dua Beach & Water Blow viewpoint."] },
          { day: 3, title: "Nusa Penida Island Tour", badge: "Fast Boat Included", stops: ["Kelingking Beach", "Broken Beach", "Angel's Billabong", "Crystal Bay"], overnight: "Kuta", bullets: ["Return speedboat from Sanur to Nusa Penida West Island viewpoints."] },
          { day: 4, title: "Ubud Transfer & Sightseeing", stops: ["Tegenungan Waterfall", "Tegalalang Rice Terrace", "Ubud Palace"], overnight: "Ubud", bullets: ["Tegenungan Waterfall, Tegalalang Rice Terrace, Ubud Palace & Ubud check-in."] },
          { day: 5, title: "Kintamani & Bali Safari", badge: "Wildlife Park", stops: ["Kintamani Volcano", "Coffee Plantation", "Bali Safari & Marine Park"], overnight: "Ubud", bullets: ["Kintamani viewpoint, coffee plantation & Bali Safari & Marine Park."] },
          { day: 6, title: "Departure", stops: ["Bali Airport (DPS)"], overnight: "Departure", bullets: ["Breakfast, check-out & private airport transfer."] },
        ],
        inclusions: ["5 nights 3-star hotels (2N Kuta + 3N Ubud) & daily breakfast.", "Private transfers, Tanjung Benoa Banana Boat & Glass Bottom Boat.", "Nusa Penida West Island tour + fast boat, Ubud, Kintamani & Bali Safari admission."],
        exclusions: ["International flights, Visa / e-VOA, Bali tourist levy, lunch/dinner, optional water sports, insurance & GST/TCS."],
      },
    ],
  },
  {
    id: "bali-friends",
    label: "Friends Special – Adventure & Beach Clubs",
    shortLabel: "Friends Special",
    vehicleKind: "friends",
    transportLabel: "Private AC car + fast boat + river rafting",
    pickupDrop: "Ngurah Rai International Airport, Bali (DPS)",
    subtitle: "Action-packed crew trip — Jet Ski, Parasailing, Banana Boat, Ayung River Rafting, Seminyak beach clubs, Nusa Penida & Mount Batur Sunrise Trek!",
    idealFor: "Friend groups craving adventure, water sports & nightlife",
    travellerPreset: { type: "Group", adults: 4, children: 0 },
    terms: BALI_TERMS,
    plans: [
      {
        nights: 3, days: 4, durationLabel: "3 Nights / 4 Days", pricePerPerson: 26999, minPax: 2,
        priceBasis: "Friends Special · Per Person · Twin Sharing (Flights Excluded)",
        stayBreakdown: "3N Kuta (3-star hotel)",
        mealsSummary: "Daily breakfast + Ayung Rafting Lunch",
        upgradeBadge: "3 Water Sports + Ayung Rafting + Uluwatu",
        highlights: ["Banana Boat, Jet Ski & Parasailing included", "Ayung River Rafting with lunch", "Uluwatu Temple & Kecak Fire Dance", "Bali Swing & Kuta nightlife"],
        summary: "Bali Friends Adventure 3N/4D — packs 3 Tanjung Benoa water sports, Uluwatu Kecak sunset, Ayung River Rafting with lunch, and Bali Swing into an electric 4-day squad trip.",
        itinerary: [
          { day: 1, title: "Arrival & Kuta Nightlife", stops: ["Bali Airport (DPS)", "Kuta Beach"], overnight: "Kuta", bullets: ["Airport pickup, Kuta check-in, Kuta Beach & evening markets/nightlife."] },
          { day: 2, title: "Water Sports & Uluwatu", badge: "3 Water Sports + Kecak", stops: ["Tanjung Benoa", "Uluwatu Temple", "Kecak Fire Dance"], overnight: "Kuta", bullets: ["Tanjung Benoa Banana Boat, Jet Ski & Parasailing (all included!).", "Sunset at Uluwatu Temple with Kecak Fire Dance."] },
          { day: 3, title: "Ubud Rafting & Swing", badge: "Ayung Rafting + Lunch", stops: ["Ayung River Rafting", "Tegalalang Rice Terrace", "Bali Swing", "Ubud Art Market"], overnight: "Kuta", bullets: ["Ayung River Rafting with standard equipment & lunch, Tegalalang Rice Terrace, Bali Swing & Ubud Market."] },
          { day: 4, title: "Departure", stops: ["Bali Airport (DPS)"], overnight: "Departure", bullets: ["Breakfast, check-out & private airport transfer."] },
        ],
        inclusions: ["3 nights 3-star hotel, daily breakfast & private transfers.", "Banana Boat, Jet Ski & Parasailing activities.", "Uluwatu Temple, Kecak Fire Dance, Ayung River Rafting (with lunch) & Bali Swing."],
        exclusions: ["International flights, Visa / e-VOA, Bali tourist levy, nightlife/drinks, unlisted meals, insurance & GST/TCS."],
      },
      {
        nights: 4, days: 5, durationLabel: "4 Nights / 5 Days", pricePerPerson: 34999, minPax: 2,
        priceBasis: "Friends Special · Per Person · 3N Kuta + 1N Ubud (Flights Excluded)",
        stayBreakdown: "3N Kuta + 1N Ubud",
        mealsSummary: "Daily breakfast + Ayung Rafting Lunch",
        upgradeBadge: "+ Nusa Penida Speedboat & Seminyak Beach Club",
        highlights: ["Nusa Penida West Island speedboat tour", "Banana Boat, Jet Ski & Parasailing", "Ayung River Rafting with lunch", "Seminyak beach club & nightlife"],
        summary: "Bali Adventure & Island Explorer 4N/5D — adds a full-day Nusa Penida speedboat tour, Seminyak beach club time, and a final night in Ubud after Ayung Rafting.",
        itinerary: [
          { day: 1, title: "Arrival & Seminyak Nightlife", stops: ["Bali Airport (DPS)", "Kuta Beach", "Seminyak"], overnight: "Kuta", bullets: ["Airport pickup, Kuta check-in, Kuta Beach & Seminyak nightlife."] },
          { day: 2, title: "Nusa Penida West Island Tour", badge: "Fast Boat Included", stops: ["Kelingking Beach", "Broken Beach", "Angel's Billabong", "Crystal Bay"], overnight: "Kuta", bullets: ["Speedboat from Sanur Harbour to Nusa Penida viewpoints & Crystal Bay."] },
          { day: 3, title: "Water Sports & Beach Club", badge: "3 Sports + Beach Club", stops: ["Tanjung Benoa", "Seminyak"], overnight: "Kuta", bullets: ["Tanjung Benoa Banana Boat, Jet Ski & Parasailing, then sunset vibes at a Seminyak beach club."] },
          { day: 4, title: "Ubud Rafting & Swing", badge: "Ayung Rafting", stops: ["Ayung River Rafting", "Tegalalang Rice Terrace", "Bali Swing"], overnight: "Ubud", bullets: ["Check-out, Ayung River Rafting with lunch, Tegalalang Rice Terrace, Bali Swing & Ubud hotel check-in."] },
          { day: 5, title: "Departure", stops: ["Bali Airport (DPS)"], overnight: "Departure", bullets: ["Breakfast, check-out & private airport transfer."] },
        ],
        inclusions: ["4 nights 3-star hotels (3N Kuta + 1N Ubud), daily breakfast & private transfers.", "Nusa Penida West Island tour + fast boat.", "Banana Boat, Jet Ski, Parasailing, Ayung River Rafting (with lunch) & Bali Swing."],
        exclusions: ["International flights, Visa / e-VOA, Bali tourist levy, beach club minimum spend/entry, nightlife, insurance & GST/TCS."],
      },
      {
        nights: 5, days: 6, durationLabel: "5 Nights / 6 Days", pricePerPerson: 39999, minPax: 2,
        priceBasis: "Friends Special · Per Person · 3N Kuta + 2N Ubud (Flights Excluded)",
        stayBreakdown: "3N Kuta + 2N Ubud",
        mealsSummary: "Daily breakfast + Rafting Lunch + Trek Breakfast",
        upgradeBadge: "+ Mount Batur Sunrise Volcano Trek",
        highlights: ["Mount Batur Sunrise Trek with guide included", "Nusa Penida speedboat tour", "Jet Ski, Parasailing, Banana Boat & Rafting", "3N Kuta + 2N Ubud epic crew split"],
        summary: "Bali Ultimate Friends Trip 5N/6D — the full bucket-list squad adventure adding an unforgettable Mount Batur Volcano Sunrise Trek alongside Nusa Penida, water sports & Ayung Rafting.",
        itinerary: [
          { day: 1, title: "Arrival & Kuta Nightlife", stops: ["Bali Airport (DPS)", "Kuta Beach"], overnight: "Kuta", bullets: ["Airport pickup, Kuta check-in & Kuta nightlife."] },
          { day: 2, title: "Nusa Penida Adventure", badge: "Fast Boat", stops: ["Kelingking Beach", "Broken Beach", "Angel's Billabong", "Crystal Bay"], overnight: "Kuta", bullets: ["Return speedboat to Nusa Penida West Island highlights."] },
          { day: 3, title: "Water Sports & Beach Club", badge: "3 Sports Included", stops: ["Tanjung Benoa", "Seminyak"], overnight: "Kuta", bullets: ["Banana Boat, Jet Ski, Parasailing & afternoon beach club."] },
          { day: 4, title: "Kuta to Ubud & Rafting", badge: "Ayung Rafting", stops: ["Ayung River Rafting", "Tegenungan Waterfall", "Ubud Art Market"], overnight: "Ubud", bullets: ["Ayung River Rafting with lunch, Tegenungan Waterfall, Ubud Market & Ubud hotel check-in."] },
          { day: 5, title: "Mount Batur Sunrise Trek", badge: "Volcano Sunrise · 1,717 m", stops: ["Mount Batur", "Kintamani Volcano", "Tegalalang Rice Terrace", "Bali Swing"], overnight: "Ubud", bullets: ["Early morning guided Mount Batur sunrise trekking with breakfast.", "Kintamani viewpoint, Tegalalang Rice Terrace & Bali Swing."] },
          { day: 6, title: "Departure", stops: ["Bali Airport (DPS)"], overnight: "Departure", bullets: ["Breakfast, check-out & private airport transfer."] },
        ],
        inclusions: ["5 nights 3-star hotels (3N Kuta + 2N Ubud), daily breakfast & private transfers.", "Nusa Penida tour + fast boat, Banana Boat, Jet Ski & Parasailing.", "Ayung River Rafting (with lunch), Mount Batur Sunrise Trek (with guide & breakfast), Tegenungan & Bali Swing."],
        exclusions: ["International flights, Visa / e-VOA, Bali tourist levy, beach club spend, unlisted meals, insurance & GST/TCS."],
      },
    ],
  },
];

/* ═══════════════════════════════════════════════════════════════════════════
   2. DUBAI HOLIDAY PACKAGES (COUPLE & FAMILY × 3N, 4N, 5N)
   ═══════════════════════════════════════════════════════════════════════════ */

export const DUBAI_PRICE_NOTES: string[] = [
  "Land package prices in INR per person (3-star hotel in Bur Dubai / Deira with daily breakfast).",
  "Includes return private airport transfers, Dhow Creek Cruise with buffet dinner, Burj Khalifa 124th Floor (Non-Prime), Desert Safari with BBQ dinner, complimentary SIM & basic travel insurance.",
  "Flight tickets, UAE tourist visa charges, and Tourism Dirham hotel tax are excluded.",
  "Family package pricing applies for a minimum of 4 Pax (2 Double Rooms or family room).",
];

export const DUBAI_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  { title: "Burj Khalifa Prime-Time Sunset Slot & Museum of the Future", note: "Upgrade your 124th Floor entry to golden-hour prime time or add Museum of the Future tickets." },
  { title: "Ferrari World / Warner Bros. Abu Dhabi / Miracle Garden", note: "Add Yas Island theme parks on your Day 4 Abu Dhabi tour or seasonal Miracle Garden / Global Village." },
];

const DUBAI_TERMS: string[] = [
  "3-star hotel stay in Bur Dubai / Deira with daily breakfast; return airport transfers are private and city/desert sightseeing operates on SIC basis.",
  "One complimentary SIM per package and basic travel insurance (subject to policy eligibility & issuance) are included.",
  "International flights, UAE tourist visa, Tourism Dirham tax (payable directly at hotel), and GST/TCS are excluded.",
  "Sheikh Zayed Grand Mosque requires modest attire; dress rental if needed is payable directly.",
  "Final rates depend on travel dates, exhibitions/events, and live availability.",
];

function dubaiDays(nights: number): DayEntry[] {
  const days: DayEntry[] = [
    { day: 1, title: "Arrival in Dubai & Dhow Creek Cruise", badge: "Buffet Dinner Cruise", stops: ["Dubai Airport (DXB)", "Dubai Creek Dhow Cruise"], overnight: "Dubai", bullets: ["Arrive at Dubai International Airport, private airport pickup & hotel check-in.", "Evening Dhow Creek Cruise with international buffet dinner. Overnight in Dubai."] },
    { day: 2, title: "Dubai City Tour & Burj Khalifa 124th", badge: "Burj Khalifa Included", stops: ["Zabeel Palace", "Jumeirah Mosque", "Burj Al Arab", "Palm Jumeirah", "Atlantis The Palm", "Burj Khalifa", "Dubai Mall"], overnight: "Dubai", bullets: ["Breakfast and half-day Dubai city tour (Zabeel Palace, Jumeirah Mosque, Burj Al Arab, Jumeirah Beach, Palm Jumeirah & Atlantis photo stops).", "Visit Burj Khalifa 124th Floor (Non-Prime) + Dubai Mall & Fountain show."] },
    { day: 3, title: "Desert Safari & BBQ Dinner", badge: "Dunes + BBQ Dinner", stops: ["Dubai Desert Safari"], overnight: "Dubai", bullets: ["Breakfast and morning leisure/shopping.", "Afternoon Standard Desert Safari: dune bashing, camel ride, sunset photography, sandboarding, live shows & BBQ buffet dinner."] },
  ];
  if (nights >= 4) {
    days.push({ day: 4, title: "Full-Day Abu Dhabi City Tour", badge: "Grand Mosque", stops: ["Sheikh Zayed Grand Mosque", "Emirates Palace", "Abu Dhabi Corniche", "Heritage Village", "Dates Market"], overnight: "Dubai", bullets: ["Breakfast and full-day Abu Dhabi city tour.", "Visit iconic Sheikh Zayed Grand Mosque, Emirates Palace photo stop, Heritage Village, Corniche & Dates Market. Return to Dubai."] });
  }
  if (nights >= 5) {
    days.push({ day: 5, title: "Dubai Frame, Old Dubai & Gold Souk", badge: "Dubai Frame Ticket", stops: ["Dubai Frame", "Gold Souk", "Meena Bazaar"], overnight: "Dubai", bullets: ["Breakfast at hotel.", "Visit Dubai Frame (entry ticket included), explore Old Dubai, Gold Souk & Meena Bazaar / Dubai Mall shopping."] });
  }
  days.push({ day: nights + 1, title: "Departure", stops: ["Dubai Airport (DXB)"], overnight: "Departure", bullets: ["Breakfast, check-out & private airport transfer."] });
  return days;
}

function makeDubaiMode(isFamily: boolean): PackageMode {
  const prices = isFamily ? [22999, 27999, 30999] : [24999, 29999, 34999];
  const cfg = [
    { n: 3, upgrade: "Burj Khalifa + Dhow Cruise + Desert Safari", summary: "Iconic 4-day Dubai highlights with Dhow Creek Cruise dinner, half-day city tour, Burj Khalifa 124th Floor, and Desert Safari BBQ." },
    { n: 4, upgrade: "+ Full-Day Abu Dhabi & Sheikh Zayed Mosque", summary: "Complete 5-day UAE trip adding a full-day Abu Dhabi tour with Sheikh Zayed Grand Mosque, Emirates Palace, and Corniche." },
    { n: 5, upgrade: "+ Dubai Frame Ticket & Old Dubai Gold Souk", summary: "Extended 6-day Dubai & Abu Dhabi holiday adding Dubai Frame admission and Old Dubai Gold Souk / Meena Bazaar." },
  ];
  return {
    id: isFamily ? "dubai-family" : "dubai-couple",
    label: isFamily ? "Family Package (Min 4 Pax)" : "Couple Package (2 Adults)",
    shortLabel: isFamily ? "Family (4+ Pax)" : "Couple Special",
    vehicleKind: isFamily ? "family" : "couple",
    transportLabel: "Private airport transfers + SIC city & safari tours",
    pickupDrop: "Dubai International Airport (DXB)",
    subtitle: isFamily
      ? "Value-priced Dubai & Abu Dhabi family package (2 double rooms or family room, min 4 pax)."
      : "Romantic Dubai getaway with Burj Khalifa, Dhow Creek Cruise dinner, Desert Safari & Abu Dhabi.",
    idealFor: isFamily ? "Families & friend groups (Min 4 Pax)" : "Couples & honeymooners (1 Double Room)",
    travellerPreset: isFamily ? { type: "Family", adults: 4, children: 0 } : { type: "Couples", adults: 2, children: 0 },
    terms: DUBAI_TERMS,
    plans: cfg.map((c, idx) => ({
      nights: c.n,
      days: c.n + 1,
      durationLabel: `${c.n} Nights / ${c.n + 1} Days`,
      pricePerPerson: prices[idx],
      minPax: isFamily ? 4 : 2,
      priceBasis: `${isFamily ? "Family (Min 4 Pax)" : "Couple (2 Adults)"} · Per Person · 3-Star Hotel (Flights & Visa Excluded)`,
      stayBreakdown: `${c.n}N Dubai (3-Star Bur Dubai / Deira)`,
      mealsSummary: `Daily breakfast + Dhow Cruise Dinner + Desert BBQ Dinner`,
      upgradeBadge: c.upgrade,
      highlights: [
        "Burj Khalifa 124th Floor ticket included",
        "Dhow Creek Cruise + Desert Safari BBQ dinners",
        ...(c.n >= 4 ? ["Abu Dhabi & Sheikh Zayed Grand Mosque"] : ["Dubai half-day city tour"]),
        ...(c.n >= 5 ? ["Dubai Frame ticket + SIM & Insurance"] : ["Complimentary SIM & basic travel insurance"]),
      ],
      summary: c.summary,
      itinerary: dubaiDays(c.n),
      inclusions: [
        `${c.n} Nights accommodation in 3-Star hotel (Bur Dubai / Deira) with daily breakfast.`,
        "Return private airport transfers & SIC sightseeing transfers.",
        "Dubai half-day city tour & Burj Khalifa 124th Floor entry ticket (Non-Prime).",
        "Dhow Creek Cruise with buffet dinner & Standard Desert Safari with BBQ dinner.",
        ...(c.n >= 4 ? ["Abu Dhabi full-day city tour (Sheikh Zayed Grand Mosque, Emirates Palace, Corniche)."] : []),
        ...(c.n >= 5 ? ["Dubai Frame entry ticket."] : []),
        "One complimentary SIM per package & basic travel insurance (subject to eligibility).",
      ],
      exclusions: [
        "International flight tickets & UAE tourist visa charges.",
        "Tourism Dirham hotel tax (payable directly at check-in).",
        "Lunch & additional dinners beyond Cruise & Desert Safari.",
        "Ferrari World / Warner Bros / theme parks, prime Burj Khalifa slots & private sightseeing upgrades.",
        "Personal expenses, shopping & GST / TCS (if applicable).",
      ],
    })),
  };
}

export const DUBAI_MODES: PackageMode[] = [
  makeDubaiMode(false),
  makeDubaiMode(true),
];

/* ═══════════════════════════════════════════════════════════════════════════
   3. MALDIVES — COUPLE SPLIT STAY (RESORT + WATER VILLA · 3N/4D & 4N/5D)
   ═══════════════════════════════════════════════════════════════════════════ */

export const MALDIVES_PRICE_NOTES: string[] = [
  "3N/4D (2N Resort + 1N Water Villa): ₹64,999/person (₹1,29,998 per couple).",
  "4N/5D (2N Resort + 2N Water Villa): ₹79,999/person (₹1,59,998 per couple).",
  "Includes daily breakfast AND daily dinner, return Malé airport speedboat transfers, and Green Tax allowance.",
  "Both packages are fully customisable — Water Villa nights can be increased or reduced, and seaplane transfers quoted separately.",
  "Return international flights, lunch, alcoholic beverages, spa & optional water sports are excluded.",
];

export const MALDIVES_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  { title: "Dolphin Sunset Cruise & Snorkel Safari", note: "Spotting spinner dolphins and reef turtles from your resort island (payable at resort)." },
  { title: "Private Beachfront Dinner & Couple Spa", note: "Arrange a lantern-lit beach dinner, floating breakfast, or overwater couples' massage on request." },
];

const MALDIVES_TERMS: string[] = [
  "Both split-stay packages are tailored for couples (2 adults) and can be customised.",
  "Resort and Water Villa allocation is subject to resort availability at confirmation.",
  "Return Malé airport speedboat transfers & Green Tax allowance are included; seaplane transfers are quoted separately if chosen.",
  "Return international flight tickets, travel insurance, lunch, alcoholic drinks & GST/TCS (if applicable) are excluded.",
  "Passport must be valid for 6+ months from arrival date.",
];

export const MALDIVES_MODES: PackageMode[] = [
  {
    id: "maldives-couple-split",
    label: "Couple Split Stay – Resort + Water Villa",
    shortLabel: "Resort + Water Villa",
    vehicleKind: "couple",
    transportLabel: "Return Malé airport speedboat + inter-villa transfer",
    pickupDrop: "Velana International Airport, Malé (MLE)",
    subtitle: "Best of both Maldivian worlds — start on a sandy island resort and upgrade straight into an overwater villa with private lagoon deck.",
    idealFor: "Honeymooners & couples wanting a Water Villa without 5-night full-villa cost",
    travellerPreset: { type: "Couples", adults: 2, children: 0 },
    terms: MALDIVES_TERMS,
    plans: [
      {
        nights: 3, days: 4, durationLabel: "3 Nights / 4 Days", pricePerPerson: 64999, minPax: 2,
        priceBasis: "Per Person · ₹1,29,998 Per Couple · Half Board + Speedboat (Flights Excluded)",
        stayBreakdown: "2N Resort + 1N Water Villa",
        mealsSummary: "Daily Breakfast + Daily Dinner (Half Board)",
        upgradeBadge: "2N Beach Resort + 1N Overwater Villa",
        highlights: ["2N Island Resort + 1N Water Villa", "Daily breakfast & daily dinner included", "Return Malé airport speedboat transfers", "Green Tax & welcome drinks included"],
        summary: "Maldives Split Stay 3N/4D — 2 nights in a beachfront island resort followed by 1 unforgettable night in an overwater villa with breakfast, dinner, and speedboat transfers included.",
        itinerary: [
          { day: 1, title: "Arrival in Malé & Speedboat to Resort", badge: "Speedboat Transfer", stops: ["Malé Airport (MLE)", "Island Resort"], overnight: "Island Resort", bullets: ["Arrive at Velana International Airport, Malé, meet resort representative & speedboat transfer.", "Welcome drink, check-in, sunset beach leisure & dinner at the resort."] },
          { day: 2, title: "Island Resort Leisure & Lagoon", stops: ["Beach & Lagoon", "House Reef"], overnight: "Island Resort", bullets: ["Breakfast at resort; enjoy beach, pool & resort facilities or optional water sports.", "Dinner and overnight stay at the resort."] },
          { day: 3, title: "Upgrade to Overwater Villa", badge: "Water Villa Experience", stops: ["Overwater Villa Deck"], overnight: "Water Villa", bullets: ["Breakfast, check-out from resort room & seamless transfer to your Water Villa.", "Relax on your private overwater deck above the turquoise lagoon. Dinner & overnight in Water Villa."] },
          { day: 4, title: "Departure to Malé Airport", stops: ["Malé Airport (MLE)"], overnight: "Departure", bullets: ["Breakfast at Water Villa, check-out & speedboat transfer to Malé Airport."] },
        ],
        inclusions: ["2 Nights Island Resort Stay + 1 Night Water Villa Stay.", "Daily breakfast & daily dinner.", "Return airport speedboat transfers & resort-to-water-villa transfer.", "Welcome drinks, resort facilities access, airport meet & greet & Green Tax allowance."],
        exclusions: ["Return international flight tickets & travel insurance.", "Lunch, alcoholic/premium beverages & personal expenses.", "Scuba diving, water sports, dolphin cruise, spa & GST/TCS (if applicable)."],
      },
      {
        nights: 4, days: 5, durationLabel: "4 Nights / 5 Days", pricePerPerson: 79999, minPax: 2,
        priceBasis: "Per Person · ₹1,59,998 Per Couple · Half Board + Speedboat (Flights Excluded)",
        stayBreakdown: "2N Resort + 2N Water Villa",
        mealsSummary: "Daily Breakfast + Daily Dinner (Half Board)",
        upgradeBadge: "+ 2 Full Nights in Your Overwater Villa",
        highlights: ["2N Island Resort + 2N Water Villa", "Full unhurried Water Villa lagoon day", "Daily breakfast & daily dinner included", "Return speedboat transfers & Green Tax"],
        summary: "Maldives Split Stay 4N/5D — doubles your overwater experience with 2 full nights in a Water Villa plus 2 nights at the beach resort, Half Board dining & return speedboats.",
        itinerary: [
          { day: 1, title: "Arrival in Malé & Speedboat to Resort", badge: "Speedboat Transfer", stops: ["Malé Airport (MLE)", "Island Resort"], overnight: "Island Resort", bullets: ["Arrive at Malé Airport, meet & greet, speedboat transfer, welcome drink, sunset beach & dinner."] },
          { day: 2, title: "Island Resort Leisure", stops: ["Beach & Lagoon"], overnight: "Island Resort", bullets: ["Breakfast, beach & pool relaxation, resort facilities & optional water sports. Dinner at resort."] },
          { day: 3, title: "Resort to Water Villa", badge: "Overwater Check-In", stops: ["Overwater Villa Deck"], overnight: "Water Villa", bullets: ["Breakfast, transfer to Water Villa, sunset views from your private deck & dinner."] },
          { day: 4, title: "Full Water Villa Lagoon Day", badge: "Private Deck & Lagoon", stops: ["Lagoon & Reef"], overnight: "Water Villa", bullets: ["Breakfast at Water Villa; swim straight from your deck, optional couple spa or private romantic dinner.", "Dinner and second overnight stay in your Water Villa."] },
          { day: 5, title: "Departure", stops: ["Malé Airport (MLE)"], overnight: "Departure", bullets: ["Breakfast, check-out & speedboat transfer to Malé International Airport."] },
        ],
        inclusions: ["2 Nights Island Resort Stay + 2 Nights Water Villa Stay.", "Daily breakfast & daily dinner.", "Return airport speedboat transfers & resort-to-water-villa transfer.", "Welcome drinks, resort facilities access, airport meet & greet & Green Tax allowance."],
        exclusions: ["Return international flight tickets & travel insurance.", "Lunch, alcoholic/premium beverages & personal expenses.", "Scuba diving, dolphin cruise, couple spa, private dining & GST/TCS (if applicable)."],
      },
    ],
  },
];

/* ═══════════════════════════════════════════════════════════════════════════
   4. PHU QUOC ISLAND, VIETNAM — NORTH + SOUTH SPLIT (COUPLE & FAMILY)
   ═══════════════════════════════════════════════════════════════════════════ */

export const PHU_QUOC_PRICE_NOTES: string[] = [
  "Couple 3N/4D: ₹37,685/person (₹75,370 for 2 Adults) · Couple 4N/5D: ₹42,500/person (₹85,000 for 2 Adults).",
  "Family (Min 4 Adults · 2 Rooms) 3N/4D: ₹36,500/person · 4N/5D: ₹41,000/person.",
  "All plans feature a North Phu Quoc + South Phu Quoc hotel split with VinWonders, Vinpearl Safari, Hon Thom Round-trip Cable Car, complimentary SIM & travel insurance included!",
  "International flight tickets, Vietnam visa charges (if applicable — Phu Quoc offers 30-day visa exemption for direct international arrivals), lunch & dinner are excluded.",
];

export const PHU_QUOC_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  { title: "Kiss of the Sea Show & Sunset Town", note: "Spectacular multimedia water & fireworks show near Hon Thom Cable Car station in South Phu Quoc." },
  { title: "3-Island Snorkelling & Night Squid Fishing", note: "Optional speedboat island hopping across Fingernail, Gam Ghi & May Rut islands." },
];

const PHU_QUOC_TERMS: string[] = [
  "Includes North Phu Quoc + South Phu Quoc standard-category accommodation with daily breakfast and private transfers.",
  "VinWonders, Vinpearl Safari, Southern Island Tour, Ho Quoc Pagoda, Hon Thom Round-trip Cable Car, 1 complimentary SIM per package & travel insurance are included.",
  "International flight tickets, visa charges (where applicable), lunch, dinner, tips & optional water sports are excluded.",
  "Phu Quoc Island offers a 30-day visa exemption for travellers flying directly into PQC without entering mainland Vietnam; our desk verifies current entry rules before booking.",
];

function phuQuocDays(nights: number) {
  const days = [
    { day: 1, title: "Arrival at Phu Quoc & North Island Check-In", stops: ["Phu Quoc Airport (PQC)", "North Phu Quoc"], overnight: "North Phu Quoc", bullets: ["Arrive at Phu Quoc International Airport, meet & greet & private transfer to North Phu Quoc.", "Hotel check-in and leisure time."] },
    { day: 2, title: "VinWonders & Vinpearl Safari", badge: "Theme Park + Safari", stops: ["VinWonders Phu Quoc", "Vinpearl Safari"], overnight: "North Phu Quoc", bullets: ["Breakfast at hotel.", "Visit VinWonders Phu Quoc theme park & entertainment zones (ticket included).", "Explore Vinpearl Safari wildlife conservation park (ticket included). Overnight in North Phu Quoc."] },
  ];
  if (nights === 4) {
    days.push({ day: 3, title: "Grand World Phu Quoc", badge: "Venice Canals", stops: ["Grand World Phu Quoc"], overnight: "North Phu Quoc", bullets: ["Breakfast at hotel.", "Visit Grand World Phu Quoc — stroll European-style streets, Venice-inspired canals, shopping & photography."] });
  }
  days.push({
    day: nights,
    title: "Southern Island Tour & Hon Thom Cable Car",
    badge: "World's Longest Sea Cable Car",
    stops: ["Pearl Cultural Area", "Ho Quoc Pagoda", "Hon Thom Cable Car", "South Phu Quoc"],
    overnight: "South Phu Quoc",
    bullets: ["Breakfast, check-out from North Phu Quoc & private transfer south.", "Visit Pearl Cultural Area and oceanfront Ho Quoc Pagoda.", "Ride the iconic Hon Thom Round-trip Cable Car across turquoise islands (ticket included). Check-in at South Phu Quoc."],
  });
  days.push({
    day: nights + 1,
    title: "Departure from Phu Quoc",
    stops: ["Phu Quoc Airport (PQC)"],
    overnight: "Departure",
    bullets: ["Breakfast, check-out & private transfer to Phu Quoc International Airport."],
  });
  return days;
}

function makePhuQuocMode(isFamily: boolean): PackageMode {
  const prices = isFamily ? [36500, 41000] : [37685, 42500];
  return {
    id: isFamily ? "phu-quoc-family" : "phu-quoc-couple",
    label: isFamily ? "Family Package (Min 4 Adults · 2 Rooms)" : "Couple Package (2 Adults)",
    shortLabel: isFamily ? "Family (4 Adults)" : "Couple (2 Adults)",
    vehicleKind: isFamily ? "family" : "couple",
    transportLabel: "Private airport & North-to-South island transfers",
    pickupDrop: "Phu Quoc International Airport (PQC), Vietnam",
    subtitle: isFamily
      ? "North + South Phu Quoc split stay with 2 rooms, VinWonders, Vinpearl Safari, Hon Thom Cable Car, SIM & travel insurance."
      : "Island-wide North + South split stay featuring VinWonders, Vinpearl Safari, Ho Quoc Pagoda & Hon Thom Sea Cable Car.",
    idealFor: isFamily ? "Families (Min 4 Adults · 2 Rooms)" : "Couples & honeymooners (2 Adults)",
    travellerPreset: isFamily ? { type: "Family", adults: 4, children: 0 } : { type: "Couples", adults: 2, children: 0 },
    terms: PHU_QUOC_TERMS,
    plans: [3, 4].map((n, idx) => ({
      nights: n,
      days: n + 1,
      durationLabel: `${n} Nights / ${n + 1} Days`,
      pricePerPerson: prices[idx],
      minPax: isFamily ? 4 : 2,
      priceBasis: `${isFamily ? "Family (Min 4 Adults · 2 Rooms)" : "Couple (2 Adults)"} · Per Person · Flights Excluded`,
      stayBreakdown: n === 3 ? "2N North Phu Quoc + 1N South Phu Quoc" : "3N North Phu Quoc + 1N South Phu Quoc",
      mealsSummary: `Daily hotel breakfast (${n} breakfasts)`,
      upgradeBadge: n === 3 ? "VinWonders + Safari + Hon Thom Cable Car" : "+ Grand World Venice Canals Day",
      highlights: [
        "VinWonders & Vinpearl Safari tickets included",
        "Hon Thom Round-trip Cable Car included",
        ...(n === 4 ? ["Grand World Phu Quoc canals"] : ["Pearl Farm & Ho Quoc Pagoda"]),
        "Complimentary SIM + Travel Insurance included",
      ],
      summary: n === 3
        ? "Signature 4-day North + South Phu Quoc split covering VinWonders, Vinpearl Safari, Pearl Cultural Area, Ho Quoc Pagoda, and the Hon Thom Sea Cable Car."
        : "Unhurried 5-day Phu Quoc holiday adding Grand World's Venice-inspired canals alongside VinWonders, Safari, and the Hon Thom Cable Car.",
      itinerary: phuQuocDays(n),
      inclusions: [
        `${n} Nights standard-category accommodation (${isFamily ? "2 rooms for 4 adults" : "North + South Phu Quoc split"}) with daily breakfast.`,
        "Private airport pickup/drop & private North-to-South hotel transfer.",
        "VinWonders Phu Quoc & Vinpearl Safari entrance tickets.",
        ...(n === 4 ? ["Grand World Phu Quoc sightseeing visit."] : []),
        "Southern Island Tour: Pearl Cultural Area, Ho Quoc Pagoda & Hon Thom Round-trip Cable Car tickets.",
        "One complimentary SIM card per package & travel insurance for all travellers.",
      ],
      exclusions: [
        "International flight tickets & visa charges (if applicable).",
        "Lunch, dinner, personal expenses & shopping.",
        "Optional water sports, driver/guide tips & early check-in / late check-out.",
      ],
    })),
  };
}

export const PHU_QUOC_MODES: PackageMode[] = [
  makePhuQuocMode(false),
  makePhuQuocMode(true),
];

/* ═══════════════════════════════════════════════════════════════════════════
   5. SRI LANKA — PRIVATE CHAUFFEUR TOURS (COUPLE & FAMILY × 3N, 4N, 5N)
   ═══════════════════════════════════════════════════════════════════════════ */

export const SRI_LANKA_PRICE_NOTES: string[] = [
  "All Sri Lanka tours include 3-star hotels, daily breakfast, private AC vehicle, English-speaking chauffeur, fuel, parking & selected entrance tickets.",
  "Couple (2 Adults): 3N ₹31,999 · 4N ₹39,999 · 5N ₹49,999 per person.",
  "Family (Min 4 Adults): 3N ₹27,999 · 4N ₹34,999 · 5N ₹43,999 per adult.",
  "International flight tickets, travel insurance, lunch, dinner, optional scenic train tickets & GST/TCS (if applicable) are excluded.",
];

export const SRI_LANKA_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  { title: "Nuwara Eliya to Ella Scenic Blue Train (5N/6D)", note: "Optional iconic hill-country train ride through tea estates — book early for reserved observation seats." },
  { title: "Bentota Madu River Boat Safari & Turtle Hatchery", note: "Gentle mangrove boat safari and coastal sea-turtle conservation visit near Bentota." },
];

const SRI_LANKA_TERMS: string[] = [
  "3-star hotel stays with daily breakfast and dedicated private AC vehicle + English-speaking chauffeur throughout.",
  "Fuel, parking, driver allowance, and selected entrance tickets are included as confirmed in your quote.",
  "International flights, travel insurance, lunch, dinner, optional train tickets, and GST/TCS are excluded.",
  "Galle Fort, Little Adam's Peak, and Colombo sightseeing on departure day depend on flight timings and weather.",
];

function sriLankaDays(nights: number) {
  if (nights === 3) {
    return [
      { day: 1, title: "Colombo Arrival → Pinnawala → Kandy", badge: "Elephants & Temple", stops: ["Pinnawala Elephant Orphanage", "Kandy Lake", "Temple of the Tooth"], overnight: "Kandy", bullets: ["Arrive at Colombo International Airport, meet & greet, and drive to Kandy.", "En route visit Pinnawala Elephant Orphanage.", "Hotel check-in, Kandy Lake & sacred Temple of the Tooth. Overnight in Kandy."] },
      { day: 2, title: "Kandy → Nuwara Eliya Tea Hills", badge: "Little England", stops: ["Royal Botanical Garden", "Tea Plantations", "Gregory Lake"], overnight: "Nuwara Eliya", bullets: ["Breakfast and visit Royal Botanical Garden (Peradeniya).", "Scenic mountain drive through tea plantations & tea factory visit.", "Visit Gregory Lake & explore Nuwara Eliya town. Overnight in Nuwara Eliya."] },
      { day: 3, title: "Nuwara Eliya → Bentota Beach", badge: "South Coast", stops: ["Bentota Beach"], overnight: "Bentota", bullets: ["Breakfast and scenic descent towards Bentota coast.", "Hotel check-in and relaxed evening beach leisure. Overnight in Bentota."] },
      { day: 4, title: "Galle Fort & Colombo Airport Drop", stops: ["Galle Fort", "Colombo Airport (CMB)"], overnight: "Departure", bullets: ["Breakfast, visit UNESCO Galle Fort (subject to flight timing) & private transfer to Colombo Airport."] },
    ];
  }
  if (nights === 4) {
    return [
      { day: 1, title: "Colombo Arrival → Sigiriya", stops: ["Colombo Airport (CMB)", "Sigiriya"], overnight: "Sigiriya", bullets: ["Arrive at Colombo Airport, meet & greet & private drive to Sigiriya. Check-in & leisure."] },
      { day: 2, title: "Sigiriya Rock → Dambulla → Kandy", badge: "UNESCO Wonders", stops: ["Sigiriya Lion Rock", "Dambulla Cave Temple", "Kandy Lake"], overnight: "Kandy", bullets: ["Climb iconic Sigiriya Lion Rock fortress and explore Dambulla Cave Temple.", "Transfer to Kandy and enjoy evening walk around Kandy Lake."] },
      { day: 3, title: "Kandy → Nuwara Eliya", badge: "Tea Country", stops: ["Temple of the Tooth", "Royal Botanical Garden", "Tea Plantations", "Gregory Lake"], overnight: "Nuwara Eliya", bullets: ["Visit Temple of the Tooth & Royal Botanical Garden.", "Scenic drive through tea plantations, tea factory visit & Gregory Lake."] },
      { day: 4, title: "Nuwara Eliya → Colombo", badge: "Capital Coast", stops: ["Galle Face Green", "Colombo"], overnight: "Colombo", bullets: ["Scenic mountain drive down to Colombo.", "Visit Galle Face Green sunset promenade & shopping. Overnight in Colombo."] },
      { day: 5, title: "Colombo City & Airport Transfer", stops: ["Colombo", "Colombo Airport (CMB)"], overnight: "Departure", bullets: ["Breakfast, Colombo city sightseeing (flight timing permitting) & private airport drop."] },
    ];
  }
  return [
    { day: 1, title: "Colombo Arrival → Sigiriya", stops: ["Colombo Airport (CMB)", "Sigiriya"], overnight: "Sigiriya", bullets: ["Arrive at Colombo Airport, meet & greet & private transfer to Sigiriya."] },
    { day: 2, title: "Sigiriya → Dambulla → Kandy", badge: "Lion Rock + Caves", stops: ["Sigiriya Lion Rock", "Dambulla Cave Temple", "Kandy Lake"], overnight: "Kandy", bullets: ["Visit Sigiriya Lion Rock & Dambulla Cave Temple, then proceed to Kandy Lake."] },
    { day: 3, title: "Kandy → Nuwara Eliya", badge: "Botanical + Tea Hills", stops: ["Temple of the Tooth", "Royal Botanical Garden", "Tea Plantations"], overnight: "Nuwara Eliya", bullets: ["Visit Temple of the Tooth, Royal Botanical Garden, tea plantations & tea factory."] },
    { day: 4, title: "Nuwara Eliya → Ella", badge: "Nine Arch Bridge", stops: ["Gregory Lake", "Nine Arch Bridge", "Little Adam's Peak"], overnight: "Ella", bullets: ["Visit Gregory Lake and proceed to hill village Ella.", "Explore iconic Nine Arch Bridge & Little Adam's Peak (weather & time permitting). Overnight in Ella."] },
    { day: 5, title: "Ella → Bentota Beach", badge: "Hills to Ocean", stops: ["Bentota Beach"], overnight: "Bentota", bullets: ["Scenic drive from the highlands to golden Bentota Beach. Leisure evening by the ocean."] },
    { day: 6, title: "Galle Fort & Airport Departure", stops: ["Galle Fort", "Colombo Airport (CMB)"], overnight: "Departure", bullets: ["Breakfast, visit Galle Fort (time permitting) & transfer to Colombo International Airport."] },
  ];
}

function makeSriLankaMode(isFamily: boolean): PackageMode {
  const prices = isFamily ? [27999, 34999, 43999] : [31999, 39999, 49999];
  const cfg = [
    { n: 3, stay: "1N Kandy + 1N Nuwara Eliya + 1N Bentota", upgrade: "Pinnawala, Kandy, Tea Hills & Bentota", summary: "Crisp 4-day island sampler blending Pinnawala elephants, Kandy's sacred temple, Nuwara Eliya tea hills, and Bentota's golden coast." },
    { n: 4, stay: "1N Sigiriya + 1N Kandy + 1N Nuwara Eliya + 1N Colombo", upgrade: "+ Sigiriya Lion Rock, Dambulla Caves & Colombo", summary: "Cultural Triangle & Hill Country 5-day route featuring UNESCO Sigiriya Lion Rock, Dambulla Cave Temple, Kandy, Nuwara Eliya & Colombo." },
    { n: 5, stay: "1N Sigiriya + 1N Kandy + 1N Nuwara Eliya + 1N Ella + 1N Bentota", upgrade: "+ Ella Nine Arch Bridge & Bentota Coast", summary: "Grand 6-day Sri Lanka circuit connecting Sigiriya, Kandy, Nuwara Eliya, Ella's Nine Arch Bridge & Little Adam's Peak, Bentota Beach & Galle Fort." },
  ];
  return {
    id: isFamily ? "sri-lanka-family" : "sri-lanka-couple",
    label: isFamily ? "Family Private Tour (Min 4 Adults)" : "Couple Private Tour (2 Adults)",
    shortLabel: isFamily ? "Family (4+ Adults)" : "Couple (2 Adults)",
    vehicleKind: isFamily ? "family" : "couple",
    transportLabel: "Private AC vehicle + English-speaking chauffeur",
    pickupDrop: "Bandaranaike International Airport, Colombo (CMB)",
    subtitle: isFamily
      ? "Private AC family vehicle with chauffeur across Sri Lanka's wildlife, UNESCO rocks, tea hills & coast."
      : "Private chauffeur-driven island romance from ancient fortresses to misty tea gardens and beach sunsets.",
    idealFor: isFamily ? "Families (Min 4 Adults)" : "Couples & honeymooners (2 Adults)",
    travellerPreset: isFamily ? { type: "Family", adults: 4, children: 0 } : { type: "Couples", adults: 2, children: 0 },
    terms: SRI_LANKA_TERMS,
    plans: cfg.map((c, idx) => ({
      nights: c.n,
      days: c.n + 1,
      durationLabel: `${c.n} Nights / ${c.n + 1} Days`,
      pricePerPerson: prices[idx],
      minPax: isFamily ? 4 : 2,
      priceBasis: `${isFamily ? "Family (Min 4 Adults)" : "Couple (2 Adults)"} · Per ${isFamily ? "Adult" : "Person"} · Flights Excluded`,
      stayBreakdown: c.stay,
      mealsSummary: `Daily hotel breakfast (${c.n} breakfasts)`,
      upgradeBadge: c.upgrade,
      highlights: [
        "Private AC car + English-speaking chauffeur",
        c.n === 3 ? "Pinnawala Elephant Orphanage & Kandy" : "Sigiriya Lion Rock & Dambulla Caves",
        "Temple of the Tooth & Nuwara Eliya Tea Hills",
        c.n === 5 ? "Ella Nine Arch Bridge & Bentota Beach" : c.n === 4 ? "Colombo & Galle Face Green" : "Bentota Beach & Galle Fort",
      ],
      summary: c.summary,
      itinerary: sriLankaDays(c.n),
      inclusions: [
        `${c.n} nights accommodation in 3-star hotels with daily breakfast.`,
        "Private airport pickup/drop & private AC vehicle throughout with English-speaking chauffeur.",
        "Fuel, parking, driver allowance, sightseeing & selected entrance tickets.",
        "Local travel assistance throughout the trip.",
      ],
      exclusions: [
        "International flight tickets & travel insurance.",
        "Lunch, dinner, personal expenses & shopping.",
        ...(c.n === 5 ? ["Optional hill-country train tickets & adventure activities."] : ["Optional water sports & adventure activities."]),
        "Tips, porterage, early check-in / late checkout & GST / TCS (if applicable).",
      ],
    })),
  };
}

export const SRI_LANKA_MODES: PackageMode[] = [
  makeSriLankaMode(false),
  makeSriLankaMode(true),
];
