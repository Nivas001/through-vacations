import type { PackageDurationDay, PackageDurationPlan, PackageMode } from "../types";

/**
 * Verified client package details from Through Vacations Google Drive (Domestic):
 * - Alleppey Houseboat Package (Kochi Pickup & Alleppey Pickup × Couple/Family/Group/Solo)
 * - Andaman Package (Standard / Premium / Deluxe / Royal / Honeymoon × 3N/4D – 7N/8D)
 * - Goa Package (Self-Drive Bike & Private AC Car × 2N/3D – 4N/5D)
 * - Lakshadweep Package (Standard Room & Island Resort × 2A – 9–10A, 3N/4D)
 * - Manali Package (AC Volvo & Private AC Car Delhi–Delhi × 3N/4D – 5N/6D)
 * - Munnar Package (Munnar Jeep & Kochi AC Car × 1N/2D – 2N/3D)
 */

/* ═══════════════════════════════════════════════════════════════════════════
   1. ALLEPPEY HOUSEBOAT PACKAGE (1N/2D)
   ═══════════════════════════════════════════════════════════════════════════ */

export const ALLEPPEY_PRICE_NOTES: string[] = [
  "Rates are indicative starting prices based on a private Deluxe houseboat.",
  "Kochi pickup & drop includes private AC transfers between Kochi and Alleppey.",
  "Standard Deluxe houseboat bedroom AC operates from 9:00 PM to 6:00 AM; full-time AC or Premium/Luxury upgrades available at extra cost.",
  "Larger groups (6+ adults) use suitable multi-bedroom private houseboats.",
  "Final rates depend on travel dates, weekends, peak season and availability; GST if applicable is mentioned in the final quote.",
];

export const ALLEPPEY_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Shikara / Narrow-Canal Canoe Ride",
    note: "Glide through narrow palm-lined village canals that large houseboats cannot enter (optional, payable directly).",
  },
  {
    title: "Premium / Luxury Houseboat & Honeymoon Setup",
    note: "Upgrade to full-time AC Premium/Luxury boats, flower-bed decor, or celebration cake on request.",
  },
];

const ALLEPPEY_TERMS: string[] = [
  "The package is based on a private Deluxe houseboat stay, unless otherwise specified.",
  "Standard Deluxe houseboat bedroom AC generally operates from 9:00 PM to 6:00 AM; full-time AC can be requested at additional cost.",
  "Houseboat check-in is generally around 12:00 PM and check-out around 9:00 AM.",
  "Meals are freshly prepared onboard; menus may vary by houseboat operator.",
  "Cruising routes and timings are subject to local regulations, weather and operational conditions.",
  "Additional sightseeing, activities, vehicle usage and special requests are chargeable separately.",
  "Rates may vary during weekends, holidays and peak season.",
];

function makeAlleppeyDays(fromKochi: boolean): PackageDurationDay[] {
  return [
    {
      day: 1,
      title: fromKochi ? "Kochi Pickup & Backwater Cruise" : "Alleppey Pickup & Backwater Cruise",
      badge: "All Meals Onboard",
      stops: fromKochi
        ? ["Kochi Pickup", "Alleppey Boarding Point", "Vembanad Backwaters", "Kuttanad Canals"]
        : ["Alleppey Boarding Point", "Vembanad Backwaters", "Kuttanad Canals"],
      overnight: "Private Houseboat",
      bullets: [
        fromKochi
          ? "Pickup from Kochi Airport / Railway Station / Hotel and drive to Alleppey by private AC vehicle."
          : "Pickup from Alleppey Railway Station / Bus Stand / Hotel and transfer to houseboat boarding point.",
        "Reach boarding point around 11:30 AM – 12:00 PM with a welcome drink on arrival.",
        "Board your private Deluxe houseboat and begin cruising through Alleppey backwaters, canals and village life.",
        "Traditional Kerala lunch served onboard followed by afternoon cruising.",
        "Evening tea & snacks onboard, freshly prepared dinner, and overnight stay on the houseboat.",
      ],
    },
    {
      day: 2,
      title: fromKochi ? "Morning Cruise & Kochi Drop" : "Morning Cruise & Alleppey Drop",
      badge: "Sunrise on the Lake",
      stops: fromKochi ? ["Alleppey Backwaters", "Kochi Drop"] : ["Alleppey Backwaters", "Alleppey Drop"],
      overnight: "Departure",
      bullets: [
        "Freshly cooked breakfast served onboard.",
        "Enjoy a calm morning backwater cruise, subject to boat schedule.",
        "Check out from the houseboat around 9:00 AM.",
        fromKochi
          ? "Private AC transfer back to Kochi Airport / Railway Station / Hotel."
          : "Private local drop at Alleppey Railway Station / Bus Stand / Hotel.",
      ],
    },
  ];
}

function makeAlleppeyMode(fromKochi: boolean): PackageMode {
  const prices = fromKochi
    ? { couple: 10250, family: 7000, group: 5000, solo: 20500 }
    : { couple: 9750, family: 6700, group: 4800, solo: 19500 };

  const inclusions = [
    "1 Night accommodation in a private Deluxe houseboat.",
    "Welcome drink on arrival.",
    "All onboard meals: Day 1 Lunch, Evening Tea & Snacks, Dinner & Day 2 Breakfast.",
    "Backwater cruising as per houseboat schedule with dedicated crew & onboard chef.",
    fromKochi
      ? "Kochi to Alleppey and return transfers by private AC vehicle (driver, fuel, tolls & parking included)."
      : "Alleppey local pickup and drop by private vehicle (driver & fuel included).",
    "Travel assistance from Through Vacations.",
  ];
  const exclusions = [
    "Flight and train tickets.",
    ...(fromKochi ? [] : ["Kochi pickup and drop."]),
    "Meals and special food orders beyond included onboard menu.",
    "Optional canoe / shikara rides, fishing & village experiences.",
    "Honeymoon decorations, cake & special arrangements.",
    "Personal expenses, additional vehicle usage, early check-in / late checkout & GST (if applicable).",
  ];

  const days = makeAlleppeyDays(fromKochi);
  const pickupTag = fromKochi ? "Kochi Pickup & Drop" : "Alleppey Local Pickup";

  const makeTier = (
    tabLabel: string,
    pricePerPerson: number,
    minPax: number,
    priceBasis: string,
    travellerPreset: PackageDurationPlan["travellerPreset"],
    upgradeBadge: string,
  ): PackageDurationPlan => ({
    nights: 1,
    days: 2,
    durationLabel: "1 Night / 2 Days",
    tabLabel,
    pricePerPerson,
    minPax,
    priceBasis: `${priceBasis} · ${pickupTag}`,
    stayBreakdown: "1N Private Deluxe Houseboat",
    mealsSummary: "Welcome drink, Lunch, Tea/Snacks, Dinner & Breakfast",
    upgradeBadge,
    highlights: [
      "Private Deluxe houseboat & dedicated crew",
      "All 4 Kerala meals + welcome drink onboard",
      fromKochi ? "Private AC Kochi ↔ Alleppey transfers" : "Alleppey local pickup & drop",
      "Scenic Vembanad & Kuttanad canal cruise",
    ],
    travellerPreset,
    summary: `All-inclusive 1N/2D private Deluxe houseboat cruise across Alleppey's backwaters with ${fromKochi ? "door-to-door Kochi AC car transfers" : "Alleppey local transfers"} and fresh onboard Kerala meals.`,
    itinerary: days,
    inclusions,
    exclusions,
  });

  return {
    id: fromKochi ? "alleppey-kochi-pickup" : "alleppey-local-pickup",
    label: fromKochi ? "Kochi Pickup & Drop – Houseboat" : "Alleppey Pickup & Drop – Houseboat",
    shortLabel: fromKochi ? "Kochi Pickup" : "Alleppey Pickup",
    vehicleKind: "boat",
    transportLabel: fromKochi ? "Private Deluxe houseboat + Kochi AC car" : "Private Deluxe houseboat + local transfer",
    pickupDrop: fromKochi ? "Kochi Airport / Railway Station / Hotel" : "Alleppey Railway Station / Bus Stand / Hotel",
    subtitle: fromKochi
      ? "Seamless Kochi airport/rail pickup to Alleppey boarding point and back in a private AC car."
      : "Direct boarding from Alleppey station, bus stand, or hotel onto your private Deluxe houseboat.",
    idealFor: fromKochi ? "Travellers flying into Kochi (COK) or Ernakulam" : "Travellers already arriving in Alleppey",
    terms: ALLEPPEY_TERMS,
    plans: [
      makeTier("Couple (2A)", prices.couple, 2, "Couple Package · 2 Adults", { type: "Couples", adults: 2, children: 0 }, "Private 1-bedroom Deluxe houseboat"),
      makeTier("Family (4A)", prices.family, 4, "Family Package · 4 Adults", { type: "Family", adults: 4, children: 0 }, "Private 2-bedroom family houseboat"),
      makeTier("Group (6+)", prices.group, 6, "Group Package · Min 6 Adults", { type: "Group", adults: 6, children: 0 }, "Best per-person rate · Multi-bedroom boat"),
      makeTier("Solo (1A)", prices.solo, 1, "Solo Traveller · 1 Adult", { type: "Solo", adults: 1, children: 0 }, "Entire private houseboat for one"),
    ],
  };
}

export const ALLEPPEY_MODES: PackageMode[] = [
  makeAlleppeyMode(false),
  makeAlleppeyMode(true),
];

/* ═══════════════════════════════════════════════════════════════════════════
   2. ANDAMAN SEASON & HONEYMOON PACKAGES (3N/4D – 7N/8D)
   ═══════════════════════════════════════════════════════════════════════════ */

export const ANDAMAN_PRICE_NOTES: string[] = [
  "Displayed rates are per-person starting prices for 2 Pax (double sharing). 4 Pax and 6 Pax groups save ₹1,000–₹5,000 per person — ask on WhatsApp for your exact group rate!",
  "Standard 3N/4D Port Blair + Havelock day-trip option starts as low as ₹9,999/person for 6 Pax (₹14,999 for 2 Pax).",
  "Inter-island private ferries (Makruzz / Green Ocean / ITT Majestic / Sea Link) depend on schedule and availability.",
  "Complimentary Radhanagar photoshoot, Elephant Beach snorkelling & Corbyn's Cove Jet Ski (Season plans) and Honeymoon decor/cake/candlelight dinner (Honeymoon plans) are reconfirmed in writing in your quote.",
  "Flight tickets, Baratang/Jolly Buoy permit adjustments, and weather/ferry changes are subject to supplier confirmation.",
];

export const ANDAMAN_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  { title: "Scuba Diving (Up to 10% Off)", note: "Boat or shore scuba dive at Havelock / North Bay with instructor & underwater photos (weather-dependent)." },
  { title: "Undersea Sea Walk (Up to 10% Off)", note: "Walk along coral seabeds at Elephant Beach / North Bay with full-face helmet — no swimming required." },
  { title: "Glass Bottom Boat Ride (Up to 5% Off)", note: "Spot tropical reef fish and corals without getting wet — ideal for families & seniors." },
  { title: "Coral Safari Semi-Submarine (Up to 5% Off)", note: "Air-conditioned panoramic underwater cabin cruise at North Bay Island." },
];

const ANDAMAN_TERMS: string[] = [
  "All rates are indicative season-offer starting prices and must be reconfirmed before booking.",
  "Hotel category (Standard / Premium / Deluxe / Royal) and room type match your selected package tier.",
  "Private ferry operators (Makruzz / Green Ocean / ITT Majestic / Sea Link) and timings depend on operational schedules.",
  "Guests must carry valid government-issued photo identification for airport and island ferry check-in.",
  "Baratang Limestone Caves and Jolly Buoy / Red Skin Island require Forest Department permits and are closed on select days.",
  "Sightseeing and complimentary water activities depend on tide, weather, and local marine conditions.",
  "Expenses from flight delays, ferry cancellations, or bad weather are not included unless agreed in writing.",
  "GST and applicable taxes are confirmed in your final quotation.",
];

const ANDAMAN_ITINERARIES: Record<number, { stay: string; days: PackageDurationDay[]; summary: string; upgrade: string }> = {
  3: {
    stay: "2N Port Blair + 1N Havelock",
    upgrade: "Amazing Andaman · Port Blair & Havelock",
    summary: "Compact 4-day Andaman island escape covering Cellular Jail Light & Sound Show, Corbyn's Cove, Radhanagar Beach, Elephant Beach snorkelling, and Chidiyatapu sunset.",
    days: [
      { day: 1, title: "Arrival at Port Blair & Cellular Jail", badge: "Jet Ski + Light Show", stops: ["Cellular Jail", "Corbyn's Cove Beach", "Anthropology Museum", "Chatham"], overnight: "Port Blair", bullets: ["Arrive at Port Blair Airport, meet & greet, and hotel check-in.", "Visit Cellular Jail, Corbyn's Cove Beach (complimentary Jet Ski on season plans), Anthropology Museum & Chatham.", "Evening Cellular Jail Light & Sound Show. Overnight stay at Port Blair."] },
      { day: 2, title: "Port Blair to Havelock Island", badge: "Radhanagar & Snorkel", stops: ["Radhanagar Beach", "Elephant Beach"], overnight: "Havelock", bullets: ["Breakfast and harbour transfer for ferry journey to Havelock Island.", "Visit world-famous Radhanagar Beach (complimentary photoshoot) & Elephant Beach excursion with snorkelling.", "Overnight stay at Havelock."] },
      { day: 3, title: "Havelock to Port Blair & Chidiyatapu", badge: "Sunset Point", stops: ["Chidiyatapu Beach"], overnight: "Port Blair", bullets: ["Breakfast and return ferry transfer to Port Blair (or planned Neil Island day trip on Option 1).", "Visit Chidiyatapu Beach sunset point, subject to schedule.", "Overnight stay at Port Blair."] },
      { day: 4, title: "Departure from Port Blair", stops: ["Port Blair Airport"], overnight: "Departure", bullets: ["Breakfast, hotel checkout, and transfer to Port Blair Airport."] },
    ],
  },
  4: {
    stay: "2N Port Blair + 1N Havelock + 1N Neil",
    upgrade: "+ Overnight Neil Island (Natural Bridge & 3 Beaches)",
    summary: "Memorable Andaman 4N/5D — adds Kalapathar Beach plus an overnight stay on tranquil Neil Island covering Bharatpur, Sitapur Beach, and Natural Bridge.",
    days: [
      { day: 1, title: "Arrival at Port Blair", badge: "Cellular Jail Show", stops: ["Cellular Jail", "Corbyn's Cove Beach", "Anthropology Museum", "Chatham"], overnight: "Port Blair", bullets: ["Arrival at Port Blair Airport, hotel check-in, Cellular Jail, Corbyn's Cove Beach, Anthropology Museum & Light & Sound Show."] },
      { day: 2, title: "Port Blair to Havelock Island", badge: "Radhanagar Sunset", stops: ["Kalapathar Beach", "Radhanagar Beach"], overnight: "Havelock", bullets: ["Breakfast and private ferry to Havelock Island.", "Visit turquoise Kalapathar Beach and Radhanagar Beach (complimentary photoshoot). Overnight in Havelock."] },
      { day: 3, title: "Elephant Beach & Ferry to Neil Island", badge: "Reef Snorkelling", stops: ["Elephant Beach", "Neil Island"], overnight: "Neil Island", bullets: ["Breakfast and Elephant Beach excursion with complimentary snorkelling (subject to schedule).", "Ferry transfer to Neil Island, check-in, and overnight stay."] },
      { day: 4, title: "Neil Island Beaches & Return to Port Blair", badge: "Natural Coral Bridge", stops: ["Bharatpur Beach", "Sitapur Beach", "Natural Bridge"], overnight: "Port Blair", bullets: ["Visit Bharatpur Beach, Sitapur Beach, and Natural Bridge (tide permitting).", "Return ferry to Port Blair and overnight stay."] },
      { day: 5, title: "Departure", stops: ["Port Blair Airport"], overnight: "Departure", bullets: ["Breakfast and transfer to Port Blair Airport."] },
    ],
  },
  5: {
    stay: "2N Port Blair + 2N Havelock + 1N Neil",
    upgrade: "+ 2 Nights in Havelock & Laxmanpur Beach",
    summary: "Incredible Andaman 5N/6D — slows down with 2 full nights on Havelock Island plus Neil Island's trio of beaches and Chidiyatapu sunset.",
    days: [
      { day: 1, title: "Arrival at Port Blair", badge: "Cellular Jail Show", stops: ["Cellular Jail", "Corbyn's Cove Beach", "Anthropology Museum"], overnight: "Port Blair", bullets: ["Airport pickup, hotel check-in, Cellular Jail, Corbyn's Cove Beach, Anthropology Museum, Chatham & Light & Sound Show."] },
      { day: 2, title: "Port Blair to Havelock Island", stops: ["Kalapathar Beach", "Radhanagar Beach"], overnight: "Havelock", bullets: ["Ferry to Havelock Island, visit Kalapathar Beach and Radhanagar Beach. Overnight at Havelock."] },
      { day: 3, title: "Havelock · Elephant Beach", badge: "Complimentary Snorkel", stops: ["Elephant Beach"], overnight: "Havelock", bullets: ["Breakfast, Elephant Beach speedboat excursion with complimentary snorkelling & optional water sports. Overnight at Havelock."] },
      { day: 4, title: "Havelock to Neil Island", badge: "3 Beaches + Bridge", stops: ["Bharatpur Beach", "Laxmanpur Beach", "Sitapur Beach", "Natural Bridge"], overnight: "Neil Island", bullets: ["Ferry to Neil Island; visit Bharatpur, Laxmanpur, Sitapur Beaches & Natural Bridge (tide permitting)."] },
      { day: 5, title: "Return to Port Blair & Chidiyatapu", stops: ["Chidiyatapu Beach"], overnight: "Port Blair", bullets: ["Complete Neil sightseeing, ferry back to Port Blair, and sunset visit to Chidiyatapu Beach."] },
      { day: 6, title: "Departure", stops: ["Port Blair Airport"], overnight: "Departure", bullets: ["Breakfast and transfer to Port Blair Airport."] },
    ],
  },
  6: {
    stay: "3N Port Blair + 2N Havelock + 1N Neil",
    upgrade: "+ Jolly Buoy Marine National Park / Baratang",
    summary: "Exotic Andaman 6N/7D — combines Port Blair, 2N Havelock, 1N Neil, plus Mahatma Gandhi Marine National Park & Jolly Buoy Island (or Baratang Limestone Caves).",
    days: [
      { day: 1, title: "Arrival at Port Blair", stops: ["Cellular Jail", "Corbyn's Cove Beach", "Anthropology Museum"], overnight: "Port Blair", bullets: ["Airport pickup, check-in, Cellular Jail, Corbyn's Cove, Anthropology Museum, Chatham & Light & Sound Show."] },
      { day: 2, title: "Port Blair to Havelock", stops: ["Kalapathar Beach", "Radhanagar Beach"], overnight: "Havelock", bullets: ["Ferry to Havelock Island; Kalapathar & Radhanagar Beach. Overnight at Havelock."] },
      { day: 3, title: "Havelock · Elephant Beach", badge: "Reef Day", stops: ["Elephant Beach"], overnight: "Havelock", bullets: ["Elephant Beach excursion with complimentary snorkelling. Overnight at Havelock."] },
      { day: 4, title: "Havelock to Neil Island", stops: ["Bharatpur Beach", "Laxmanpur Beach", "Sitapur Beach", "Natural Bridge"], overnight: "Neil Island", bullets: ["Ferry to Neil Island; Bharatpur, Laxmanpur, Sitapur Beaches & Natural Bridge."] },
      { day: 5, title: "Neil to Port Blair & Chidiyatapu", stops: ["Chidiyatapu Beach"], overnight: "Port Blair", bullets: ["Ferry back to Port Blair and Chidiyatapu Beach sunset."] },
      { day: 6, title: "Jolly Buoy / Marine National Park", badge: "Coral Sanctuary", stops: ["Mahatma Gandhi Marine Park", "Jolly Buoy Island"], overnight: "Port Blair", bullets: ["Visit Mahatma Gandhi Marine National Park & Jolly Buoy Island (or Baratang Limestone Caves on Option 2, subject to permits)."] },
      { day: 7, title: "Departure", stops: ["Port Blair Airport"], overnight: "Departure", bullets: ["Breakfast and transfer to Port Blair Airport."] },
    ],
  },
  7: {
    stay: "4N Port Blair + 2N Havelock + 1N Neil",
    upgrade: "+ Ross Island, Baratang Caves & Jolly Buoy",
    summary: "Paradise Andaman 7N/8D — the ultimate all-islands expedition uniting Ross & North Bay, Havelock, Neil Island, Baratang Limestone Caves, and Jolly Buoy / Red Skin Island.",
    days: [
      { day: 1, title: "Arrival at Port Blair", stops: ["Cellular Jail", "Corbyn's Cove Beach", "Anthropology Museum"], overnight: "Port Blair", bullets: ["Airport pickup, check-in, Cellular Jail, Corbyn's Cove, Anthropology Museum & Light & Sound Show."] },
      { day: 2, title: "Ross Island & North Bay", badge: "Heritage & Coral Island", stops: ["Ross Island", "North Bay Island"], overnight: "Port Blair", bullets: ["Excursion to colonial Ross Island and North Bay Coral Island with optional water sports."] },
      { day: 3, title: "Port Blair to Havelock", stops: ["Kalapathar Beach", "Radhanagar Beach"], overnight: "Havelock", bullets: ["Ferry to Havelock Island; visit Kalapathar & Radhanagar Beach."] },
      { day: 4, title: "Havelock · Elephant Beach", badge: "Snorkelling Day", stops: ["Elephant Beach"], overnight: "Havelock", bullets: ["Elephant Beach excursion with complimentary snorkelling. Overnight at Havelock."] },
      { day: 5, title: "Havelock to Neil Island", stops: ["Bharatpur Beach", "Laxmanpur Beach", "Natural Bridge"], overnight: "Neil Island", bullets: ["Ferry to Neil Island; visit Bharatpur, Laxmanpur, Sitapur Beaches & Natural Bridge."] },
      { day: 6, title: "Baratang Limestone Caves", badge: "Mangrove Creek", stops: ["Baratang Island", "Limestone Cave"], overnight: "Port Blair", bullets: ["Early morning journey to Baratang Island for Limestone Caves & Mangrove Creek (subject to permits)."] },
      { day: 7, title: "Jolly Buoy / Red Skin Island", badge: "Marine National Park", stops: ["Mahatma Gandhi Marine Park", "Jolly Buoy Island"], overnight: "Port Blair", bullets: ["Full-day Mahatma Gandhi Marine National Park & Jolly Buoy / Red Skin Island excursion."] },
      { day: 8, title: "Departure", stops: ["Port Blair Airport"], overnight: "Departure", bullets: ["Breakfast and transfer to Port Blair Airport."] },
    ],
  },
};

function makeAndamanMode(
  id: string,
  label: string,
  shortLabel: string,
  vehicleKind: PackageMode["vehicleKind"],
  subtitle: string,
  idealFor: string,
  prices: Record<number, { p2: number; p4?: number; p6?: number }>,
  isHoneymoon = false,
): PackageMode {
  const nightsList = [3, 4, 5, 6, 7];
  return {
    id,
    label,
    shortLabel,
    vehicleKind,
    transportLabel: "Private AC car + inter-island ferries (Makruzz / Green Ocean)",
    pickupDrop: "Veer Savarkar Airport, Port Blair (IXZ)",
    subtitle,
    idealFor,
    travellerPreset: isHoneymoon ? { type: "Couples", adults: 2, children: 0 } : { type: "Family", adults: 2, children: 0 },
    terms: ANDAMAN_TERMS,
    plans: nightsList.map((n) => {
      const cfg = ANDAMAN_ITINERARIES[n];
      const rate = prices[n];
      const groupHint = rate.p4 && rate.p6 ? ` · 4 Pax ${formatQuick(rate.p4)} · 6 Pax ${formatQuick(rate.p6)}` : " · Min 2 Adults";
      return {
        nights: n,
        days: n + 1,
        durationLabel: `${n} Nights / ${n + 1} Days`,
        pricePerPerson: rate.p2,
        minPax: 2,
        priceBasis: `${shortLabel} · Per Person (2 Pax${groupHint})`,
        stayBreakdown: cfg.stay,
        mealsSummary: isHoneymoon ? `Daily breakfast + 1 Beach Candlelight Dinner` : `Daily hotel breakfast (${n} breakfasts)`,
        upgradeBadge: cfg.upgrade,
        highlights: isHoneymoon
          ? ["Flower-bed decor & honeymoon cake", "Beachside candlelight dinner", "Havelock photoshoot & private ferries", "Exclusive AC vehicle & driver-cum-guide"]
          : ["Private inter-island ferries included", "Complimentary Radhanagar photoshoot", "Complimentary Elephant Beach snorkel & Jet Ski", "Exclusive AC car + entry & permit tickets"],
        summary: cfg.summary,
        itinerary: cfg.days,
        inclusions: isHoneymoon
          ? [
              `${n} Nights AC hotel & resort accommodation (${cfg.stay}) with daily breakfast.`,
              "Port Blair airport pickup & drop + harbour transfers in exclusive AC vehicle with driver-cum-guide.",
              "Inter-island ferry transfers (Makruzz / Green Ocean / ITT Majestic / Sea Link) & applicable entry/forest permits.",
              "Complimentary non-alcoholic welcome drink & flower-bed decoration at Port Blair hotel.",
              "Honeymoon cake + one romantic candlelight dinner at a beach / seaside restaurant.",
              "One complimentary photoshoot session at Havelock Island & GST as per supplier confirmation.",
            ]
          : [
              `${n} Nights AC hotel & resort accommodation (${cfg.stay}) with daily breakfast.`,
              "Port Blair airport pickup & drop + sightseeing in exclusive AC vehicle with driver-cum-guide.",
              "Inter-island private ferry transfers (Makruzz / Green Ocean / ITT Majestic / Sea Link) & entry/forest permits.",
              "Complimentary welcome drink & Radhanagar Beach photoshoot.",
              "One complimentary snorkelling session at Elephant Beach & Jet Ski ride at Corbyn's Cove (operational conditions apply).",
              "Surprise departure gift & GST as per supplier confirmation.",
            ],
        exclusions: [
          "Flight tickets.",
          "Meals not specifically mentioned.",
          "Optional water sports (scuba diving, sea walk, glass-bottom boat) & camera fees.",
          "Expenses due to bad weather, flight/ferry cancellations, or unforeseen events.",
          "Personal expenses, tips, laundry, and additional vehicle usage.",
        ],
      };
    }),
  };
}

function formatQuick(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

export const ANDAMAN_MODES: PackageMode[] = [
  makeAndamanMode("andaman-standard", "Standard Season Package", "Standard", "car", "Comfortable AC hotels & resorts with private ferries and complimentary water activities.", "Value-focused couples, families & friends (6 Pax from ₹9,999)", {
    3: { p2: 14999, p4: 13999, p6: 9999 },
    4: { p2: 19499, p4: 17499, p6: 17099 },
    5: { p2: 21999, p4: 20999, p6: 19999 },
    6: { p2: 26499, p4: 24499, p6: 23499 },
    7: { p2: 30999, p4: 27999, p6: 26999 },
  }),
  makeAndamanMode("andaman-premium", "Premium Season Package", "Premium", "resort", "Upgraded premium AC hotels & island resorts across Port Blair, Havelock, and Neil.", "Families & couples seeking elevated stays", {
    3: { p2: 17999, p4: 16999, p6: 15999 },
    4: { p2: 22499, p4: 21499, p6: 20499 },
    5: { p2: 26999, p4: 24999, p6: 23999 },
    6: { p2: 31499, p4: 29499, p6: 28499 },
    7: { p2: 36999, p4: 33999, p6: 32999 },
  }),
  makeAndamanMode("andaman-deluxe", "Deluxe Resort Package", "Deluxe", "resort", "Handpicked Deluxe beach resorts & upscale Port Blair hotels.", "Comfort-first island getaways", {
    3: { p2: 20999, p4: 18999, p6: 17999 },
    4: { p2: 25499, p4: 24499, p6: 23499 },
    5: { p2: 30999, p4: 28999, p6: 28599 },
    6: { p2: 35499, p4: 33499, p6: 32499 },
    7: { p2: 41999, p4: 39999, p6: 38999 },
  }),
  makeAndamanMode("andaman-royal", "Royal Luxury Package", "Royal", "resort", "Top-tier Royal resorts across Havelock, Neil & Port Blair with full island assistance.", "Luxury beach holidays", {
    3: { p2: 24999, p4: 22999, p6: 21999 },
    4: { p2: 31499, p4: 29499, p6: 28499 },
    5: { p2: 36999, p4: 34999, p6: 33999 },
    6: { p2: 43499, p4: 41499, p6: 40499 },
    7: { p2: 51999, p4: 48999, p6: 47999 },
  }),
  makeAndamanMode("andaman-honeymoon", "Andaman Honeymoon Special", "Honeymoon", "couple", "Romantic beachside candlelight dinner, flower-bed decor, honeymoon cake & Havelock photoshoot included.", "Just-married couples & anniversaries (Min 2 Adults)", {
    3: { p2: 20500 },
    4: { p2: 21500 },
    5: { p2: 26500 },
    6: { p2: 28500 },
    7: { p2: 34500 },
  }, true),
];

/* ═══════════════════════════════════════════════════════════════════════════
   3. GOA TOUR PACKAGES (BIKE SELF-DRIVE & PRIVATE AC CAR × 2N/3D – 4N/5D)
   ═══════════════════════════════════════════════════════════════════════════ */

export const GOA_PRICE_NOTES: string[] = [
  "Rates are indicative starting prices per person. Solo rates are also available (Bike from ₹12,999 · Car from ₹17,999).",
  "Bike Package requires a valid driving licence; fuel and refundable bike security deposit are payable directly to the rental operator.",
  "Private Car Package includes Goa Airport / Railway Station pickup & drop plus scheduled North & South Goa sightseeing.",
  "Peak-season, Christmas, New Year, and long-weekend rates may vary.",
];

export const GOA_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  { title: "Dudhsagar Waterfalls Jeep Safari & Spice Plantation", note: "Iconic 4N/5D Day 4 excursion — local jeep safari & spice plantation charges payable directly (seasonal)." },
  { title: "Mandovi Sunset River Cruise & Water Sports", note: "Parasailing, banana boat, jet ski at Baga/Calangute & Panjim river cruises available as add-ons." },
];

const GOA_TERMS: string[] = [
  "All packages are subject to hotel and vehicle availability; standard hotel check-in and check-out timings apply.",
  "Sightseeing sequence may change depending on traffic and weather.",
  "Bike rental requires a valid driving licence and compliance with rental-company terms; fuel, deposits, traffic fines & damage charges are borne by the guest.",
  "Water sports, Mandovi River Cruise, and Dudhsagar jeep safari are optional and subject to seasonal availability.",
  "Peak-season, Christmas, New Year, and long-weekend supplements apply.",
];

function goaDays(nights: number, isCar: boolean): PackageDurationDay[] {
  if (nights === 2) {
    return [
      {
        day: 1,
        title: "Arrival & North Goa Beaches",
        badge: isCar ? "Airport Pickup + North Goa" : "Self-Drive Freedom",
        stops: isCar ? ["Fort Aguada", "Sinquerim Beach", "Candolim Beach", "Calangute Beach", "Baga Beach"] : ["Calangute Beach", "Baga Beach", "Candolim Beach"],
        overnight: "Goa",
        bullets: isCar
          ? ["Pickup from Goa Airport / Railway Station / Hotel and proceed to North Goa.", "Visit Fort Aguada, Sinquerim Beach, Candolim Beach, Calangute Beach & Baga Beach.", "Hotel check-in and overnight stay in Goa."]
          : ["Arrival at Goa Airport / Railway Station and collect your self-drive rental bike.", "Visit Calangute Beach, Baga Beach & Candolim Beach.", "Hotel check-in and overnight stay in Goa."],
      },
      {
        day: 2,
        title: "North Goa Forts & Sunset Cafés",
        badge: "Chapora Sunset",
        stops: isCar ? ["Anjuna Beach", "Vagator Beach", "Chapora Fort"] : ["Fort Aguada", "Sinquerim Beach", "Anjuna Beach", "Vagator Beach", "Chapora Fort"],
        overnight: "Goa",
        bullets: isCar
          ? ["Breakfast at hotel.", "Visit Anjuna Beach, Vagator Beach, and Chapora Fort.", "Enjoy local shopping and beachside activities. Overnight stay in Goa."]
          : ["Breakfast at hotel.", "Ride to Fort Aguada, Sinquerim Beach, Anjuna Beach, Vagator Beach & Chapora Fort.", "Enjoy beachside cafés and local shopping. Overnight stay in Goa."],
      },
      {
        day: 3,
        title: "Departure",
        stops: ["Goa Airport / Railway Station"],
        overnight: "Departure",
        bullets: [
          "Breakfast at hotel and check-out.",
          isCar ? "Private transfer to Goa Airport / Railway Station." : "Return rental bike and depart from Goa Airport / Railway Station.",
        ],
      },
    ];
  }
  const base3: PackageDurationDay[] = [
    {
      day: 1,
      title: "Arrival & Beach Leisure",
      stops: ["Goa Beaches"],
      overnight: "Goa",
      bullets: isCar
        ? ["Pickup from Goa Airport / Railway Station, hotel transfer & check-in.", "Relaxed leisure time near the beach. Overnight stay in Goa."]
        : ["Arrival in Goa, collect your self-drive rental bike & hotel check-in.", "Explore nearby beaches at your own pace. Overnight stay in Goa."],
    },
    {
      day: 2,
      title: "North Goa Sightseeing",
      badge: "Beaches & Forts",
      stops: ["Fort Aguada", "Candolim Beach", "Calangute Beach", "Baga Beach", "Anjuna Beach", "Vagator Beach", "Chapora Fort"],
      overnight: "Goa",
      bullets: ["Breakfast at hotel.", "Full North Goa circuit: Fort Aguada, Sinquerim, Candolim, Calangute, Baga, Anjuna, Vagator & Chapora Fort.", "Overnight stay in Goa."],
    },
    {
      day: 3,
      title: "South Goa Heritage & Panjim",
      badge: "UNESCO Churches",
      stops: nights === 4
        ? ["Basilica of Bom Jesus", "Se Cathedral", "Dona Paula Viewpoint", "Miramar Beach", "Colva Beach", "Panjim"]
        : ["Basilica of Bom Jesus", "Se Cathedral", "Dona Paula Viewpoint", "Miramar Beach", "Panjim"],
      overnight: "Goa",
      bullets: [
        "Breakfast at hotel.",
        "Visit Basilica of Bom Jesus, Se Cathedral & Old Goa Churches.",
        nights === 4
          ? "Explore Dona Paula Viewpoint, Miramar Beach, Colva Beach & Panjim local market."
          : "Explore Dona Paula Viewpoint, Miramar Beach & Panjim local market.",
        "Overnight stay in Goa.",
      ],
    },
  ];
  if (nights === 4) {
    base3.push({
      day: 4,
      title: isCar ? "Dudhsagar Waterfalls Excursion" : "Leisure / Optional Dudhsagar Day",
      badge: "Waterfalls & Spices",
      stops: ["Dudhsagar Waterfalls", "Spice Plantation"],
      overnight: "Goa",
      bullets: isCar
        ? ["Breakfast at hotel.", "Proceed for Dudhsagar Waterfalls excursion with scenic views.", "Optional jeep safari and spice plantation visit (additional charges, subject to availability).", "Return to hotel for overnight stay."]
        : ["Breakfast at hotel.", "Free day for beach cafés, water sports, or an optional Dudhsagar Waterfalls excursion.", "Enjoy local shopping and overnight stay in Goa."],
    });
  }
  base3.push({
    day: nights + 1,
    title: "Departure",
    stops: ["Goa Airport / Railway Station"],
    overnight: "Departure",
    bullets: [
      "Breakfast and hotel check-out.",
      isCar ? "Private transfer to Goa Airport / Railway Station." : "Return rental bike and depart from Goa.",
    ],
  });
  return base3;
}

function makeGoaMode(
  id: string,
  label: string,
  shortLabel: string,
  vehicleKind: PackageMode["vehicleKind"],
  isCar: boolean,
  travellerPreset: PackageMode["travellerPreset"],
  rates: [number, number, number],
  basisTag: string,
): PackageMode {
  const inclusions = isCar
    ? [
        "Selected category hotel accommodation with daily breakfast.",
        "Private AC vehicle for Airport / Railway Station pickup & drop and scheduled sightseeing.",
        "North Goa & South Goa sightseeing as per selected duration.",
        "Driver allowance, fuel, toll & parking charges as per agreed itinerary.",
        "Basic travel assistance from Through Vacations.",
      ]
    : [
        "Selected category hotel accommodation with daily breakfast.",
        "Self-drive rental bike for the agreed duration.",
        "Standard helmet provision as per rental policy.",
        "Basic travel assistance from Through Vacations.",
      ];
  const exclusions = isCar
    ? [
        "Flight / train tickets, lunch and dinner.",
        "Entry tickets, water sports, Mandovi River Cruise & Dudhsagar jeep safari.",
        "Personal expenses, shopping, guide charges & extra vehicle usage.",
        "Early check-in / late check-out charges.",
      ]
    : [
        "Flight / train tickets & airport pickup/drop.",
        "Fuel charges, bike security deposit & extra helmet charges (if applicable).",
        "Lunch, dinner, entry tickets, water sports & Dudhsagar excursion.",
        "Personal expenses, traffic fines & vehicle damage charges.",
      ];

  const durations: { n: number; upgrade: string; summary: string }[] = [
    { n: 2, upgrade: "North Goa beaches & forts", summary: "Quick 3-day North Goa escape covering Fort Aguada, Calangute, Baga, Anjuna, Vagator & Chapora Fort." },
    { n: 3, upgrade: "+ South Goa Churches & Panjim", summary: "Balanced 4-day Goa holiday adding Old Goa's UNESCO churches, Dona Paula, Miramar Beach & Panjim markets." },
    { n: 4, upgrade: "+ Dudhsagar Waterfalls & Colva Beach", summary: "Complete 5-day Goa route adding South Goa's Colva Beach plus a full Day 4 Dudhsagar Waterfalls & spice plantation excursion." },
  ];

  return {
    id,
    label,
    shortLabel,
    vehicleKind,
    transportLabel: isCar ? "Private AC car + Airport/Rail transfers" : "Self-drive rental bike + helmet",
    pickupDrop: "Goa Airport (GOI/GOX) / Railway Station / Hotel",
    subtitle: isCar
      ? "Relaxed air-conditioned private car & driver covering North Goa, South Goa, and Dudhsagar."
      : "Total coastal freedom on a self-drive two-wheeler across beaches, forts, and cafés.",
    idealFor: basisTag,
    travellerPreset,
    terms: GOA_TERMS,
    plans: durations.map((d, idx) => ({
      nights: d.n,
      days: d.n + 1,
      durationLabel: `${d.n} Nights / ${d.n + 1} Days`,
      pricePerPerson: rates[idx],
      minPax: travellerPreset?.adults ?? 2,
      priceBasis: `${basisTag} · Per Person`,
      stayBreakdown: `${d.n} nights hotel stay in Goa`,
      mealsSummary: `Daily hotel breakfast (${d.n} breakfasts)`,
      upgradeBadge: d.upgrade,
      highlights: [
        isCar ? "Airport/Rail pickup & private AC car" : "Self-drive rental bike included",
        "North Goa beaches & Fort Aguada / Chapora",
        ...(d.n >= 3 ? ["Old Goa UNESCO churches & Panjim"] : ["Beach cafés & sunset viewpoints"]),
        ...(d.n >= 4 ? ["Day 4 Dudhsagar Waterfalls day"] : []),
      ],
      summary: d.summary,
      itinerary: goaDays(d.n, isCar),
      inclusions,
      exclusions,
    })),
  };
}

export const GOA_MODES: PackageMode[] = [
  makeGoaMode("goa-bike-couple", "Goa Self-Drive Bike – Couple (2 Adults)", "Bike · Couple", "scooter", false, { type: "Couples", adults: 2, children: 0 }, [7999, 10499, 13499], "Couple (2 Adults) · Solo from ₹12,999"),
  makeGoaMode("goa-bike-group", "Goa Self-Drive Bike – Friends / Group", "Bike · Group (6+)", "scooter", false, { type: "Group", adults: 6, children: 0 }, [5999, 7999, 9999], "Group (6+ Adults) · 4 Adults from ₹6,499"),
  makeGoaMode("goa-car-couple", "Goa Private AC Car – Couple (2 Adults)", "AC Car · Couple", "car", true, { type: "Couples", adults: 2, children: 0 }, [10499, 14499, 18999], "Couple (2 Adults) · Solo from ₹17,999"),
  makeGoaMode("goa-car-family", "Goa Private AC Car – Family / Group", "AC Car · Group (6+)", "family", true, { type: "Group", adults: 6, children: 0 }, [7499, 9999, 12999], "Group (6+ Adults) · Family (4A) from ₹7,999"),
];

/* ═══════════════════════════════════════════════════════════════════════════
   4. LAKSHADWEEP TOUR PACKAGE — AGATTI & KALPITTI ISLAND (3N/4D)
   ═══════════════════════════════════════════════════════════════════════════ */

export const LAKSHADWEEP_PRICE_NOTES: string[] = [
  "All prices are per adult for 3 Nights / 4 Days with ALL meals (breakfast, lunch, dinner + morning & evening tea) and entry permits included.",
  "Standard Room Child Rates: 1–2 yrs Complimentary · 3–4 yrs ₹5,400 · 5–6 yrs ₹6,900 · 7–8 yrs ₹9,300 · 9–10 yrs ₹10,300 · 11–12 yrs ₹11,000.",
  "Resort Child Rates: 1–2 yrs Complimentary · 3–4 yrs ₹7,200 · 5–6 yrs ₹9,700 · 7–8 yrs ₹11,100 · 9–10 yrs ₹12,100 · 11–12 yrs ₹12,799.",
  "Flight tickets to Agatti (AGX) and optional scuba diving are excluded.",
];

export const LAKSHADWEEP_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  { title: "Certified Scuba Diving (Day 3)", note: "Explore Agatti's pristine coral reefs with local dive instructors (optional, additional cost)." },
  { title: "Entry Permits & Heritage Fees Included", note: "Through Vacations handles your mandatory Lakshadweep entry permits, heritage fees, and island documentation." },
];

const LAKSHADWEEP_TERMS: string[] = [
  "All rates are per adult for 3 Nights / 4 Days on Agatti Island; flight tickets are not included.",
  "Mandatory Lakshadweep entry permits, heritage fees, and documentation charges are included in the package.",
  "Child pricing follows the exact age slab table confirmed during booking.",
  "Scuba diving is optional and payable separately.",
  "Package confirmation is subject to island room, resort, and boat availability.",
];

const LAKSHADWEEP_DAYS: PackageDurationDay[] = [
  { day: 1, title: "Arrival at Agatti & Island Sightseeing", badge: "Welcome Drink", stops: ["Agatti Airport", "Agatti Island"], overnight: "Agatti Island", bullets: ["Arrive at Agatti Airport and transfer to your accommodation with welcome drink.", "Complete check-in, relax by the lagoon, and enjoy evening Agatti Island sightseeing.", "Overnight stay at Agatti Island."] },
  { day: 2, title: "Snorkelling, Kalpitti Island & Turtle Watching", badge: "Glass-Bottom Boat", stops: ["Agatti Lagoon", "Kalpitti Island"], overnight: "Agatti Island", bullets: ["Breakfast at the accommodation.", "Guided snorkelling session in crystal-clear coral lagoon waters (included).", "Evening glass-bottom boat ride to Kalpitti Island with turtle watching in their natural habitat.", "Return for dinner and overnight stay."] },
  { day: 3, title: "Kayaking, Sunset & Optional Scuba", badge: "Lagoon Kayaking", stops: ["Agatti Beach", "Coral Lagoon"], overnight: "Agatti Island", bullets: ["Breakfast and optional scuba diving experience (additional cost).", "Enjoy included lunch and unhurried island leisure.", "Evening kayaking across calm turquoise waters and a glowing island sunset."] },
  { day: 4, title: "Departure from Agatti", stops: ["Agatti Airport"], overnight: "Departure", bullets: ["Check out from accommodation and transfer to Agatti Airport for your return flight."] },
];

function makeLakshadweepMode(isResort: boolean): PackageMode {
  const tiers: { tab: string; price: number; pax: number; adults: number; type: "Couples" | "Family" | "Group" }[] = isResort
    ? [
        { tab: "2 Adults", price: 23499, pax: 2, adults: 2, type: "Couples" },
        { tab: "3–4 Adults", price: 21499, pax: 4, adults: 4, type: "Family" },
        { tab: "5–6 Adults", price: 18499, pax: 6, adults: 6, type: "Group" },
        { tab: "7–8 Adults", price: 17499, pax: 8, adults: 8, type: "Group" },
        { tab: "9–10 Adults", price: 16999, pax: 10, adults: 10, type: "Group" },
      ]
    : [
        { tab: "2 Adults", price: 15599, pax: 2, adults: 2, type: "Couples" },
        { tab: "4 Adults", price: 13699, pax: 4, adults: 4, type: "Family" },
        { tab: "5–6 Adults", price: 13399, pax: 6, adults: 6, type: "Group" },
        { tab: "7–8 Adults", price: 12699, pax: 8, adults: 8, type: "Group" },
        { tab: "9–10 Adults", price: 12199, pax: 10, adults: 10, type: "Group" },
      ];

  const inclusions = [
    isResort ? "3 nights island resort accommodation on Agatti Island." : "3 nights accommodation in a standard room on Agatti Island.",
    "All meals included (breakfast, lunch, dinner + morning & evening tea) & welcome drink.",
    "Agatti Airport pickup & drop and Agatti Island sightseeing.",
    "Kalpitti Island visit by glass-bottom boat & natural turtle watching.",
    "Snorkelling experience & kayaking experience included.",
    "Entry permits, heritage fees, documentation charges, local island guide & applicable taxes.",
  ];
  const exclusions = [
    "Flight tickets to/from Agatti (AGX).",
    "Optional scuba diving charges.",
    "Any services or activities not specifically listed under inclusions.",
  ];

  return {
    id: isResort ? "lakshadweep-resort" : "lakshadweep-standard",
    label: isResort ? "Lakshadweep Island Resort (3N/4D)" : "Lakshadweep Standard Room (3N/4D)",
    shortLabel: isResort ? "Island Resort" : "Standard Room",
    vehicleKind: isResort ? "resort" : "boat",
    transportLabel: "Agatti Airport transfers + island boat & glass-bottom boat",
    pickupDrop: "Agatti Airport (AGX), Lakshadweep",
    subtitle: isResort
      ? "Beachfront resort comfort with all meals, permits, Kalpitti glass-bottom boat, snorkelling, and kayaking."
      : "All-inclusive value stay with every meal, entry permit, snorkelling, turtle watching, and kayaking bundled.",
    idealFor: isResort ? "Honeymooners & families wanting resort comfort" : "Value-focused couples, families & friend groups",
    terms: LAKSHADWEEP_TERMS,
    plans: tiers.map((t) => ({
      nights: 3,
      days: 4,
      durationLabel: "3 Nights / 4 Days",
      tabLabel: t.tab,
      pricePerPerson: t.price,
      minPax: t.pax,
      priceBasis: `${isResort ? "Island Resort" : "Standard Room"} · ${t.tab} · All Meals & Permits Included`,
      stayBreakdown: isResort ? "3N Agatti Island Resort" : "3N Agatti Standard Room",
      mealsSummary: "All Meals (Breakfast, Lunch, Dinner + Tea)",
      upgradeBadge: t.pax >= 6 ? "Group savings rate · All meals + permits" : "All meals, permits, snorkel & kayak included",
      highlights: [
        "All meals + morning & evening tea",
        "Entry permits & heritage fees included",
        "Snorkelling, kayaking & turtle watching",
        "Glass-bottom boat to Kalpitti Island",
      ],
      travellerPreset: { type: t.type, adults: t.adults, children: 0 },
      summary: `Complete 3N/4D Agatti & Kalpitti Island experience with all meals, mandatory Lakshadweep entry permits, snorkelling, glass-bottom boat ride, turtle watching, and kayaking included.`,
      itinerary: LAKSHADWEEP_DAYS,
      inclusions,
      exclusions,
    })),
  };
}

export const LAKSHADWEEP_MODES: PackageMode[] = [
  makeLakshadweepMode(false),
  makeLakshadweepMode(true),
];

/* ═══════════════════════════════════════════════════════════════════════════
   5. MANALI TOUR PACKAGES — DELHI TO DELHI (AC VOLVO & PRIVATE AC CAR)
   ═══════════════════════════════════════════════════════════════════════════ */

export const MANALI_PRICE_NOTES: string[] = [
  "All Manali packages run Delhi to Delhi with daily hotel breakfast AND daily hotel dinner included.",
  "AC Volvo modes include overnight semi-sleeper AC Volvo bus tickets (Delhi ↔ Manali); Private Car modes include door-to-door Delhi pickup & drop.",
  "Solo rates are also available (Volvo from ₹14,000 · Private Car from ₹32,999); ask on WhatsApp for single-occupancy bookings.",
  "Atal Tunnel & Sissu access depends on snowfall and local road advisories; snow 4×4 / union vehicles and adventure sports are optional extras.",
];

export const MANALI_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  { title: "Solang Valley Snow Sports & Paragliding", note: "Skiing, snow scooter, ropeway & paragliding available on-site depending on weather and snowfall." },
  { title: "Beas River Rafting (Kullu · 4N/5D & 5N/6D)", note: "Seasonal white-water rafting along the Beas River during your Kullu & Naggar Castle excursion." },
];

const MANALI_TERMS: string[] = [
  "All packages are subject to hotel, AC Volvo bus, and vehicle availability.",
  "Volvo packages include overnight bus travel between Delhi and Manali (hotel nights: 2N on 3N/4D, 3N on 4N/5D, 4N on 5N/6D).",
  "Standard hotel check-in time is 12:00 PM and check-out time is 11:00 AM.",
  "Atal Tunnel and Sissu visits are subject to road accessibility, snowfall, and local permissions.",
  "Local union / 4×4 vehicles for snowbound routes and adventure sports are chargeable separately.",
  "Peak-season, snowfall, Christmas, and New Year supplements may apply.",
];

function manaliDays(nights: number, isCar: boolean): PackageDurationDay[] {
  const days: PackageDurationDay[] = isCar
    ? [
        { day: 1, title: "Delhi Pickup & Scenic Drive to Manali", badge: "Private AC Car", stops: ["Delhi Pickup", "Manali"], overnight: "Manali", bullets: ["Pickup from Delhi Airport / Railway Station / Bus Stand / Hotel.", "Scenic mountain drive to Manali by private AC vehicle with refreshment breaks.", "Hotel check-in, dinner, and overnight stay at Manali."] },
        { day: 2, title: "Manali Local Sightseeing", badge: "Temples & Mall Road", stops: ["Hadimba Devi Temple", "Manu Temple", "Club House", "Vashisht Hot Springs", "Van Vihar", "Mall Road"], overnight: "Manali", bullets: ["Breakfast at hotel.", "Visit Hadimba Devi Temple, Manu Temple, Club House, Vashisht Hot Springs, Van Vihar & Mall Road.", "Dinner and overnight stay at Manali."] },
      ]
    : [
        { day: 1, title: "Delhi to Manali Overnight AC Volvo", badge: "Overnight Volvo", stops: ["Delhi Volvo Boarding"], overnight: "Overnight Volvo", bullets: ["Report at the designated Volvo boarding point in Delhi.", "Board the AC Volvo bus for an overnight Himalayan journey to Manali."] },
        { day: 2, title: "Manali Arrival & Local Sightseeing", badge: "Temples & Hot Springs", stops: ["Hadimba Devi Temple", "Manu Temple", "Club House", "Vashisht Hot Springs", "Van Vihar", "Mall Road"], overnight: "Manali", bullets: ["Arrive at Manali Volvo stand, pickup & hotel transfer, freshen up and breakfast.", "Visit Hadimba Devi Temple, Manu Temple, Club House, Vashisht Hot Springs, Van Vihar & Mall Road.", "Dinner and overnight stay at Manali."] },
      ];

  if (nights === 3) {
    days.push({
      day: 3,
      title: "Solang Valley Sightseeing",
      badge: "Snow & Mountain Views",
      stops: ["Solang Valley"],
      overnight: "Manali",
      bullets: ["Breakfast at hotel.", "Proceed to Solang Valley for panoramic snow & mountain views (optional paragliding, skiing & ropeway at extra cost).", "Return for dinner and overnight stay at Manali."],
    });
    days.push({
      day: 4,
      title: isCar ? "Manali to Delhi Drop" : "Shopping & Return Volvo to Delhi",
      stops: ["Mall Road", "Delhi"],
      overnight: isCar ? "Departure" : "Overnight Volvo",
      bullets: isCar
        ? ["Breakfast, hotel check-out, and scenic drive back to Delhi Airport / Railway Station / Hotel."]
        : ["Breakfast, check-out, free time for shopping, and evening AC Volvo bus back to Delhi (arriving next morning)."],
    });
  } else {
    days.push({
      day: 3,
      title: "Solang Valley, Atal Tunnel & Sissu",
      badge: "Atal Tunnel · 3,000 m",
      stops: ["Solang Valley", "Atal Tunnel", "Sissu"],
      overnight: "Manali",
      bullets: ["Breakfast at hotel.", "Visit Solang Valley and drive through the engineering marvel Atal Tunnel to Sissu Valley (subject to weather/road access).", "Optional adventure activities at extra cost. Dinner & overnight stay at Manali."],
    });
    days.push({
      day: 4,
      title: "Kullu Valley & Naggar Castle",
      badge: "Beas River & Heritage",
      stops: ["Kullu Valley", "Naggar Castle", "Beas River"],
      overnight: "Manali",
      bullets: ["Breakfast at hotel.", "Explore Kullu Valley, historic Naggar Castle, and scenic Beas River viewpoints (optional river rafting in season).", "Return to Manali for dinner and overnight stay."],
    });
    if (nights === 5) {
      days.push({
        day: 5,
        title: "Manali Leisure & Café Day",
        badge: "Slow Mountain Day",
        stops: ["Old Manali", "Mall Road"],
        overnight: "Manali",
        bullets: ["Breakfast at hotel.", "Unhurried leisure day for Old Manali cafés, local shopping, or optional excursions.", "Dinner and overnight stay at Manali."],
      });
    }
    days.push({
      day: nights + 1,
      title: isCar ? "Manali to Delhi Drop" : "Return AC Volvo to Delhi",
      stops: ["Delhi"],
      overnight: "Departure",
      bullets: isCar
        ? ["Breakfast, hotel check-out, and private AC drop back in Delhi."]
        : ["Breakfast, check-out, transfer to Manali Volvo stand, and overnight AC Volvo back to Delhi."],
    });
  }
  return days;
}

function makeManaliMode(
  id: string,
  label: string,
  shortLabel: string,
  isCar: boolean,
  travellerPreset: PackageMode["travellerPreset"],
  rates: [number, number, number],
  basisTag: string,
): PackageMode {
  const durations = [
    { n: 3, hotelNights: 2, upgrade: "Manali Local + Solang Valley", summary: "Classic Delhi-to-Delhi Himalayan escape covering Hadimba Temple, Vashisht Hot Springs, Mall Road & Solang Valley with daily breakfast & dinner." },
    { n: 4, hotelNights: 3, upgrade: "+ Atal Tunnel, Sissu, Kullu & Naggar Castle", summary: "Most popular Manali itinerary — adds the iconic Atal Tunnel & Sissu snow valley plus Kullu & Naggar Castle with 3 nights stay and daily meals." },
    { n: 5, hotelNights: 4, upgrade: "+ Extra Manali Leisure & Café Day", summary: "Relaxed 6-day mountain holiday pairing Solang, Atal Tunnel, Sissu, Kullu & Naggar with a dedicated unhurried day in Manali." },
  ];

  return {
    id,
    label,
    shortLabel,
    vehicleKind: isCar ? "transfer-car" : "bus",
    transportLabel: isCar ? "Private AC car Delhi ↔ Manali + sightseeing" : "AC Volvo Delhi ↔ Manali + local sightseeing car",
    pickupDrop: isCar ? "Delhi Airport / Railway Station / Bus Stand / Hotel" : "Delhi Volvo Boarding Point ↔ Manali",
    subtitle: isCar
      ? "Door-to-door private AC car from Delhi with hotel stays, daily breakfast & dinner, and full sightseeing."
      : "Budget-smart overnight AC Volvo bus from Delhi with Manali hotel, daily breakfast & dinner, and local sightseeing.",
    idealFor: basisTag,
    travellerPreset,
    terms: MANALI_TERMS,
    plans: durations.map((d, idx) => ({
      nights: d.n,
      days: d.n + 1,
      durationLabel: `${d.n} Nights / ${d.n + 1} Days`,
      pricePerPerson: rates[idx],
      minPax: travellerPreset?.adults ?? 2,
      priceBasis: `${basisTag} · Per Person (Breakfast + Dinner)`,
      stayBreakdown: isCar ? `${d.hotelNights}N Manali Hotel` : `${d.hotelNights}N Manali Hotel + Overnight AC Volvo`,
      mealsSummary: `${d.hotelNights} Breakfasts + ${d.hotelNights} Dinners`,
      upgradeBadge: d.upgrade,
      highlights: [
        isCar ? "Private AC car Delhi ↔ Manali" : "Return AC Volvo tickets Delhi ↔ Manali",
        `Daily Breakfast + Dinner (${d.hotelNights}B + ${d.hotelNights}D)`,
        d.n >= 4 ? "Solang Valley + Atal Tunnel & Sissu" : "Hadimba Temple, Mall Road & Solang Valley",
        ...(d.n >= 4 ? ["Kullu Valley & Naggar Castle"] : ["Vashisht Hot Springs & Van Vihar"]),
      ],
      summary: d.summary,
      itinerary: manaliDays(d.n, isCar),
      inclusions: [
        `${d.hotelNights} nights hotel accommodation in Manali.`,
        `Daily breakfast (${d.hotelNights}) and daily dinner (${d.hotelNights}).`,
        isCar ? "Private AC vehicle Delhi to Manali & return with Delhi pickup/drop." : "Return AC Volvo bus tickets (Delhi ↔ Manali) + Manali bus stand transfers.",
        "Manali local sightseeing & Solang Valley sightseeing.",
        ...(d.n >= 4 ? ["Atal Tunnel, Sissu (subject to road access), Kullu & Naggar Castle sightseeing."] : []),
        "Driver allowance, fuel, tolls/parking (where applicable) & Through Vacations assistance.",
      ],
      exclusions: [
        ...(isCar ? ["Lunch and meals during road journeys."] : ["Delhi local pickup/drop & meals during Volvo journey."]),
        "Entry tickets, paragliding, skiing, rafting, ropeway & snow scooter charges.",
        "Local 4×4 / union vehicles if required on snowbound routes.",
        "Personal expenses, shopping & sightseeing beyond the agreed itinerary.",
      ],
    })),
  };
}

export const MANALI_MODES: PackageMode[] = [
  makeManaliMode("manali-volvo-couple", "Manali AC Volvo – Couple (2 Adults)", "Volvo · Couple", false, { type: "Couples", adults: 2, children: 0 }, [9000, 11499, 14499], "Couple (2 Adults) · Solo from ₹14,000"),
  makeManaliMode("manali-volvo-group", "Manali AC Volvo – Family / Group", "Volvo · Group (6+)", false, { type: "Group", adults: 6, children: 0 }, [6000, 8999, 10999], "Group (6+ Adults) · 4 Adults from ₹6,500"),
  makeManaliMode("manali-car-couple", "Manali Private Car – Couple (2 Adults)", "AC Car · Couple", true, { type: "Couples", adults: 2, children: 0 }, [19999, 24999, 29999], "Couple (2 Adults) · Solo from ₹32,999"),
  makeManaliMode("manali-car-group", "Manali Private Car – Family / Group", "AC Car · Group (6+)", true, { type: "Group", adults: 6, children: 0 }, [11999, 15499, 18999], "Group (6+ Adults) · 4 Adults from ₹13,999"),
];

/* ═══════════════════════════════════════════════════════════════════════════
   6. MUNNAR TOUR PACKAGES (MUNNAR JEEP & KOCHI AC CAR × 1N/2D – 2N/3D)
   ═══════════════════════════════════════════════════════════════════════════ */

export const MUNNAR_PRICE_NOTES: string[] = [
  "Rates are indicative starting prices per person. Solo occupancy is also available (Munnar Jeep from ₹15,999 · Kochi Car from ₹18,999).",
  "Munnar Jeep Package includes local pickup/drop & jeep sightseeing within Munnar.",
  "Kochi AC Car Package includes Kochi Airport / Rail / Bus pickup & drop plus scenic Cheeyappara & Valara Waterfalls en route.",
  "Eravikulam National Park closes annually during its Nilgiri Tahr calving season (typically Feb–Mar).",
];

export const MUNNAR_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  { title: "Kolukkumalai Sunrise 4×4 Jeep (Optional)", note: "World's highest organic tea plantation sunrise jeep excursion can be added on request." },
  { title: "Mattupetty & Kundala Lake Boating", note: "Pedal and speedboat rides on Munnar's misty mountain reservoirs (payable directly)." },
];

const MUNNAR_TERMS: string[] = [
  "Munnar Jeep Package sightseeing is provided by local jeep; Kochi Package uses a private AC car throughout.",
  "Standard hotel check-in time is 12:00 PM and check-out time is 11:00 AM.",
  "Top Station and Eravikulam National Park visits depend on weather, road conditions, and park opening schedules.",
  "Entry tickets, boating, and optional activities are excluded unless specifically included.",
  "Family pricing is based on 4 adults; Group pricing applies for a minimum of 6 adults.",
];

function munnarDays(nights: number, fromKochi: boolean): PackageDurationDay[] {
  if (!fromKochi) {
    if (nights === 1) {
      return [
        { day: 1, title: "Arrival & Munnar Jeep Sightseeing", badge: "Jeep Safari", stops: ["Photo Point", "Mattupetty Dam", "Echo Point", "Kundala Lake"], overnight: "Munnar", bullets: ["Pickup from Munnar Bus Stand / Hotel and local sightseeing by jeep.", "Visit Photo Point, Mattupetty Dam, Echo Point & Kundala Lake amid rolling tea estates.", "Hotel check-in at 12:00 PM and overnight stay at Munnar."] },
        { day: 2, title: "Top Station & Departure", badge: "Cloud-Top View", stops: ["Top Station", "Tea Plantations"], overnight: "Departure", bullets: ["Breakfast and check-out at 11:00 AM.", "Visit Top Station (subject to weather/road conditions) and nearby tea viewpoints.", "Return to Munnar town and drop at Bus Stand / Hotel."] },
      ];
    }
    return [
      { day: 1, title: "Arrival & Munnar Local Sightseeing", badge: "Lakes & Dams", stops: ["Photo Point", "Mattupetty Dam", "Echo Point", "Kundala Lake"], overnight: "Munnar", bullets: ["Pickup from Munnar Bus Stand / Hotel and jeep sightseeing across Photo Point, Mattupetty Dam, Echo Point & Kundala Lake.", "Hotel check-in and overnight stay at Munnar."] },
      { day: 2, title: "Eravikulam Park & Tea Museum", badge: "Nilgiri Tahr Park", stops: ["Eravikulam National Park", "Tea Museum", "Blossom Hydel Park", "Pothamedu Viewpoint"], overnight: "Munnar", bullets: ["Breakfast at hotel.", "Visit Eravikulam National Park (subject to opening days), Tea Museum, Blossom Hydel Park & Pothamedu Viewpoint.", "Overnight stay at Munnar."] },
      { day: 3, title: "Top Station & Departure", badge: "Valley Panorama", stops: ["Top Station"], overnight: "Departure", bullets: ["Breakfast, check-out at 11:00 AM, visit Top Station & local tea/spice shopping, then drop at Munnar Bus Stand / Hotel."] },
    ];
  }
  if (nights === 1) {
    return [
      { day: 1, title: "Kochi Pickup & Waterfalls Drive to Munnar", badge: "2 Waterfalls En Route", stops: ["Cheeyappara Waterfalls", "Valara Waterfalls", "Tea Plantations"], overnight: "Munnar", bullets: ["Pickup from Kochi Airport / Railway Station / Bus Stand / Hotel by private AC car.", "Stop at Cheeyappara Waterfalls & Valara Waterfalls along the scenic mountain climb.", "Hotel check-in at Munnar, leisure time, and overnight stay."] },
      { day: 2, title: "Munnar Sightseeing & Kochi Drop", badge: "Mattupetty & Echo Point", stops: ["Mattupetty Dam", "Echo Point", "Kundala Lake", "Photo Point"], overnight: "Departure", bullets: ["Breakfast and check-out at 11:00 AM.", "Visit Mattupetty Dam, Echo Point, Kundala Lake & Photo Point.", "Private AC return transfer to Kochi Airport / Railway Station / Bus Stand / Hotel."] },
    ];
  }
  return [
    { day: 1, title: "Kochi Pickup & Scenic Climb to Munnar", badge: "Waterfalls Route", stops: ["Cheeyappara Waterfalls", "Valara Waterfalls"], overnight: "Munnar", bullets: ["Pickup from Kochi Airport / Railway Station / Bus Stand / Hotel by private AC car.", "Visit Cheeyappara & Valara Waterfalls and tea estate viewpoints en route.", "Check-in at Munnar and overnight stay."] },
    { day: 2, title: "Full-Day Munnar & Top Station", badge: "Complete Tea Circuit", stops: ["Mattupetty Dam", "Echo Point", "Kundala Lake", "Photo Point", "Top Station"], overnight: "Munnar", bullets: ["Breakfast at hotel.", "Explore Mattupetty Dam, Echo Point, Kundala Lake, Photo Point & Top Station.", "Return to hotel for overnight stay at Munnar."] },
    { day: 3, title: "Eravikulam, Tea Museum & Kochi Drop", badge: "Park & Tea Heritage", stops: ["Eravikulam National Park", "Tea Museum", "Pothamedu Viewpoint"], overnight: "Departure", bullets: ["Breakfast and check-out at 11:00 AM.", "Visit Eravikulam National Park (subject to schedule), Tea Museum & Pothamedu Viewpoint.", "Proceed back to Kochi Airport / Railway Station / Bus Stand / Hotel."] },
  ];
}

function makeMunnarMode(
  id: string,
  label: string,
  shortLabel: string,
  fromKochi: boolean,
  travellerPreset: PackageMode["travellerPreset"],
  rates: [number, number],
  basisTag: string,
): PackageMode {
  return {
    id,
    label,
    shortLabel,
    vehicleKind: fromKochi ? "transfer-car" : "car",
    transportLabel: fromKochi ? "Private AC car from Kochi" : "Local Munnar sightseeing jeep",
    pickupDrop: fromKochi ? "Kochi Airport / Railway Station / Bus Stand / Hotel" : "Munnar Bus Stand / Hotel",
    subtitle: fromKochi
      ? "Comfortable private AC car from Kochi stopping at Cheeyappara & Valara Waterfalls on the climb up."
      : "Adventure-style local jeep sightseeing across Munnar's lakes, Top Station, and tea hills.",
    idealFor: basisTag,
    travellerPreset,
    terms: MUNNAR_TERMS,
    plans: [1, 2].map((n, idx) => ({
      nights: n,
      days: n + 1,
      durationLabel: `${n} ${n === 1 ? "Night" : "Nights"} / ${n + 1} Days`,
      pricePerPerson: rates[idx],
      minPax: travellerPreset?.adults ?? 2,
      priceBasis: `${basisTag} · Per Person`,
      stayBreakdown: `${n} ${n === 1 ? "night" : "nights"} hotel stay in Munnar`,
      mealsSummary: `Daily breakfast (${n} ${n === 1 ? "breakfast" : "breakfasts"})`,
      upgradeBadge: n === 1 ? "Classic tea gardens & lakes" : "+ Eravikulam National Park, Tea Museum & Top Station",
      highlights: [
        fromKochi ? "Kochi pickup + Cheeyappara & Valara Falls" : "Local Munnar jeep sightseeing included",
        "Mattupetty Dam, Echo Point & Kundala Lake",
        ...(n === 2 ? ["Eravikulam National Park & Tea Museum", "Top Station & Pothamedu Viewpoint"] : ["Photo Point & scenic tea valleys"]),
      ],
      summary: n === 1
        ? `Crisp 2-day Munnar tea-estate getaway ${fromKochi ? "from Kochi via Cheeyappara & Valara Falls" : "by local jeep"} covering Mattupetty Dam, Echo Point, and Kundala Lake.`
        : `Complete 3-day Munnar mountain escape adding Eravikulam National Park, Tea Museum, Pothamedu Viewpoint, and Top Station.`,
      itinerary: munnarDays(n, fromKochi),
      inclusions: [
        `${n} ${n === 1 ? "Night" : "Nights"} accommodation in a standard / selected category hotel with daily breakfast.`,
        fromKochi
          ? "Private AC car for Kochi ↔ Munnar transfers & sightseeing (driver, fuel, tolls & parking included)."
          : "Munnar local pickup/drop & local sightseeing by jeep as per itinerary.",
        "Basic travel assistance from Through Vacations.",
      ],
      exclusions: [
        "Lunch, dinner & entry tickets to tourist attractions.",
        "Boating, plantation tours & optional activities.",
        "Personal expenses, shopping, guide charges & extra vehicle/jeep usage.",
        "Early check-in & late check-out charges.",
      ],
    })),
  };
}

export const MUNNAR_MODES: PackageMode[] = [
  makeMunnarMode("munnar-jeep-couple", "Munnar Jeep – Couple (2 Adults)", "Munnar Jeep · Couple", false, { type: "Couples", adults: 2, children: 0 }, [7999, 10999], "Couple (2 Adults) · Solo from ₹15,999"),
  makeMunnarMode("munnar-jeep-group", "Munnar Jeep – Family / Group", "Munnar Jeep · Group", false, { type: "Group", adults: 6, children: 0 }, [3999, 6999], "Group (6+ Adults) · Family (4A) from ₹5,999"),
  makeMunnarMode("munnar-kochi-couple", "Kochi AC Car – Couple (2 Adults)", "Kochi Car · Couple", true, { type: "Couples", adults: 2, children: 0 }, [8900, 11300], "Couple (2 Adults) · Solo from ₹18,999"),
  makeMunnarMode("munnar-kochi-family", "Kochi AC Car – Family / Group", "Kochi Car · Family/Group", true, { type: "Family", adults: 4, children: 0 }, [5900, 7000], "Family (4A) ₹5,900/₹7,900 · Group (6+) ₹6,200/₹7,000"),
];
