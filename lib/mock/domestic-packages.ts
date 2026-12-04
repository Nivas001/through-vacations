import type { PackageDurationDay, PackageMode } from "../types";

/**
 * Verified client package details from Through Vacations Google Drive (Domestic):
 * - Chikkamagaluru Private Car Package – From Mysore (1N/2D, 2N/3D)
 * - Kodaikanal Private Car Package – From Kodaikanal (1N/2D, 2N/3D)
 * - Coorg Private Car Package – From Mysore (Solo, Couple, Family, Group × 1N/2D, 2N/3D)
 */

/* ═══════════════════════════════════════════════════════════════════════════
   1. CHIKKAMAGALURU PRIVATE CAR PACKAGE (FROM MYSORE)
   ═══════════════════════════════════════════════════════════════════════════ */

export const CHIKKAMAGALURU_PRICE_NOTES: string[] = [
  "Rates are applicable for a minimum of 2 adults.",
  "Prices are quoted on a per-person basis.",
  "Accommodation on double-sharing basis.",
  "Final rates depend on hotel category, vehicle type and travel dates.",
  "Jeep charges, entry tickets and optional activities are additional unless specifically included.",
  "Rates are subject to availability at the time of booking.",
];

export const CHIKKAMAGALURU_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Jhari Falls 4×4 Jeep Trail",
    note: "Access to Jhari (Buttermilk) Falls requires a local 4×4 jeep transfer on estate tracks (payable directly, subject to availability & weather).",
  },
  {
    title: "Guided Coffee Estate Walk",
    note: "Private bean-to-cup Arabica estate walk and tasting session can be arranged at additional cost, subject to estate timings.",
  },
];

const CHIKKAMAGALURU_TERMS: string[] = [
  "All transfers and sightseeing will be provided by a private air-conditioned vehicle.",
  "Vehicle type will be provided based on the number of passengers and package selection.",
  "Pickup and drop are applicable within Mysore city / Airport / Railway Station / Bus Stand.",
  "Standard hotel check-in time is 12:00 PM.",
  "Standard hotel check-out time is 11:00 AM.",
  "Early check-in and late check-out are subject to hotel availability and additional charges.",
  "Sightseeing sequence may change depending on weather, traffic and local conditions.",
  "Access to Mullayanagiri, Baba Budangiri and waterfalls may be restricted due to weather or local regulations.",
  "Jeep transfers for Jhari Falls and other restricted routes are not included unless specifically mentioned.",
  "Entry tickets, boating and activity charges are excluded unless specifically mentioned.",
  "Additional sightseeing and vehicle usage beyond the agreed itinerary will be chargeable.",
  "All services are subject to availability at the time of booking.",
  "The itinerary may be modified depending on the guest's arrival and departure schedule.",
];

const CHIKKAMAGALURU_EXCLUSIONS: string[] = [
  "Lunch and dinner.",
  "Entry tickets to tourist attractions.",
  "Jeep charges for Jhari Falls and other restricted routes.",
  "Adventure activities and special experiences.",
  "Coffee plantation tour charges, if applicable.",
  "Personal expenses and shopping.",
  "Tour guide charges, if required.",
  "Additional sightseeing not mentioned in the itinerary.",
  "Additional vehicle usage beyond the agreed itinerary.",
  "Early check-in and late check-out charges.",
  "Anything not specifically mentioned under Package Inclusions.",
];

export const CHIKKAMAGALURU_MODES: PackageMode[] = [
  {
    id: "chikkamagaluru-mysore-car",
    label: "Chikkamagaluru Private Car Package",
    shortLabel: "Mysore Pickup · AC Car",
    vehicleKind: "transfer-car",
    transportLabel: "Private AC car from Mysore",
    pickupDrop: "Mysore Airport / Railway Station / Bus Stand / Hotel",
    subtitle:
      "Explore the beautiful hill station of Chikkamagaluru with scenic mountain views, lush green coffee plantations, waterfalls and peaceful nature attractions.",
    idealFor: "Couples, families & friends starting from Mysore",
    travellerPreset: { type: "Couples", adults: 2, children: 0 },
    terms: CHIKKAMAGALURU_TERMS,
    plans: [
      {
        nights: 1,
        days: 2,
        durationLabel: "1 Night / 2 Days",
        pricePerPerson: 9500,
        minPax: 2,
        priceBasis: "Min 2 Pax · Double Sharing · Mysore Pickup & Drop",
        stayBreakdown: "1 night hotel stay in Chikkamagaluru",
        mealsSummary: "Daily breakfast (1 breakfast)",
        upgradeBadge: "Compact Western Ghats escape",
        highlights: [
          "Private AC car from Mysore",
          "Hirekolale Lake & coffee hills",
          "Mullayanagiri Peak & Baba Budangiri",
          "Manikyadhara & Jhari Falls route",
        ],
        summary:
          "Crisp 2-day highland getaway from Mysore covering Hirekolale Lake, lush coffee estates, Mullayanagiri Peak, Baba Budangiri, and misty Western Ghats waterfalls.",
        itinerary: [
          {
            day: 1,
            title: "Mysore Pickup & Chikkamagaluru Sightseeing",
            badge: "Scenic Ghats Drive",
            stops: ["Hirekolale Lake", "Coffee Plantations", "Mountain Viewpoints"],
            overnight: "Chikkamagaluru",
            bullets: [
              "Pickup from Mysore Airport / Railway Station / Bus Stand / Hotel.",
              "Proceed towards Chikkamagaluru by private air-conditioned vehicle and enjoy scenic views during the journey.",
              "Arrival at Chikkamagaluru.",
              "Visit Hirekolale Lake.",
              "Explore local coffee plantations (subject to availability).",
              "Visit nearby viewpoints and local attractions, subject to time availability.",
              "Hotel check-in at 12:00 PM (subject to arrival and availability).",
              "Leisure time and local exploration. Overnight stay at Chikkamagaluru.",
            ],
          },
          {
            day: 2,
            title: "Mullayanagiri & Mysore Drop",
            badge: "Highest Peak · 1,930 m",
            stops: ["Mullayanagiri Peak", "Baba Budangiri", "Manikyadhara Falls", "Jhari Falls"],
            overnight: "Departure",
            bullets: [
              "Breakfast at the hotel and hotel check-out.",
              "Visit Mullayanagiri Peak (subject to weather and road conditions).",
              "Explore Baba Budangiri.",
              "Visit Manikyadhara Falls (subject to access and local conditions).",
              "Visit Jhari Falls (jeep access at additional cost, subject to availability).",
              "Enjoy scenic mountain viewpoints and nature attractions.",
              "Proceed towards Mysore and drop at Mysore Airport / Railway Station / Bus Stand / Hotel.",
            ],
          },
        ],
        inclusions: [
          "1 Night accommodation in a standard / selected category hotel.",
          "Daily breakfast (1 breakfast).",
          "Private air-conditioned vehicle for the entire trip.",
          "Pickup and drop at Mysore Airport / Railway Station / Bus Stand / Hotel.",
          "Mysore to Chikkamagaluru and Chikkamagaluru to Mysore transfers.",
          "Chikkamagaluru sightseeing as per the itinerary.",
          "Driver allowance, fuel charges, toll and parking charges as per the agreed itinerary.",
          "Basic travel assistance from Through Vacations.",
        ],
        exclusions: CHIKKAMAGALURU_EXCLUSIONS,
      },
      {
        nights: 2,
        days: 3,
        durationLabel: "2 Nights / 3 Days",
        pricePerPerson: 12000,
        minPax: 2,
        priceBasis: "Min 2 Pax · Double Sharing · Mysore Pickup & Drop",
        stayBreakdown: "2 nights hotel stay in Chikkamagaluru",
        mealsSummary: "Daily breakfast (2 breakfasts)",
        upgradeBadge: "+ Full Mullayanagiri day & Coffee Museum",
        highlights: [
          "Dedicated Mullayanagiri & Falls day",
          "Coffee Museum & Estate morning",
          "Private AC car from Mysore",
          "Unhurried 2-night hill stay",
        ],
        summary:
          "Unhurried 3-day coffee-country escape giving Mullayanagiri, Baba Budangiri and waterfalls a full dedicated day, plus a relaxed Coffee Museum & estate morning before returning to Mysore.",
        itinerary: [
          {
            day: 1,
            title: "Mysore Pickup & Chikkamagaluru Local Exploration",
            badge: "Lake & Estates",
            stops: ["Hirekolale Lake", "Coffee Plantations", "Mountain Viewpoints"],
            overnight: "Chikkamagaluru",
            bullets: [
              "Pickup from Mysore Airport / Railway Station / Bus Stand / Hotel.",
              "Proceed towards Chikkamagaluru by private air-conditioned vehicle and enjoy scenic views during the journey.",
              "Arrival at Chikkamagaluru and visit Hirekolale Lake.",
              "Explore local coffee plantations (subject to availability) and nearby viewpoints.",
              "Hotel check-in at 12:00 PM (subject to arrival and availability).",
              "Leisure time and local exploration. Overnight stay at Chikkamagaluru.",
            ],
          },
          {
            day: 2,
            title: "Mullayanagiri & Baba Budangiri Sightseeing",
            badge: "Peaks & Waterfalls",
            stops: ["Mullayanagiri Peak", "Baba Budangiri", "Manikyadhara Falls", "Jhari Falls"],
            overnight: "Chikkamagaluru",
            bullets: [
              "Breakfast at the hotel.",
              "Visit Mullayanagiri Peak.",
              "Explore Baba Budangiri.",
              "Visit Manikyadhara Falls.",
              "Visit Jhari Falls (jeep access at additional cost, subject to availability).",
              "Enjoy scenic mountain viewpoints and nature attractions.",
              "Return to the hotel for overnight stay at Chikkamagaluru.",
            ],
          },
          {
            day: 3,
            title: "Coffee Estate & Mysore Drop",
            badge: "Coffee Trail",
            stops: ["Coffee Museum", "Coffee Estate"],
            overnight: "Departure",
            bullets: [
              "Breakfast at the hotel and hotel check-out at 11:00 AM.",
              "Visit Coffee Museum / Coffee Estate (subject to opening hours and availability).",
              "Explore nearby local attractions, subject to departure schedule.",
              "Proceed towards Mysore and drop at Mysore Airport / Railway Station / Bus Stand / Hotel.",
            ],
          },
        ],
        inclusions: [
          "2 Nights accommodation in a standard / selected category hotel.",
          "Daily breakfast (2 breakfasts).",
          "Private air-conditioned vehicle for the entire trip.",
          "Pickup and drop at Mysore Airport / Railway Station / Bus Stand / Hotel.",
          "Mysore to Chikkamagaluru and Chikkamagaluru to Mysore transfers.",
          "Chikkamagaluru sightseeing as per the itinerary.",
          "Driver allowance, fuel charges, toll and parking charges as per the agreed itinerary.",
          "Basic travel assistance from Through Vacations.",
        ],
        exclusions: CHIKKAMAGALURU_EXCLUSIONS,
      },
    ],
  },
];

/* ═══════════════════════════════════════════════════════════════════════════
   2. KODAIKANAL PRIVATE CAR PACKAGE
   ═══════════════════════════════════════════════════════════════════════════ */

export const KODAIKANAL_PRICE_NOTES: string[] = [
  "Rates are applicable for a minimum of 2 adults (double sharing).",
  "Prices are quoted on a per-person basis.",
  "Rates are indicative and subject to hotel and vehicle availability.",
  "Final pricing depends on travel dates, hotel category and vehicle type.",
  "Advance payment is required to confirm the booking.",
];

export const KODAIKANAL_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Kodaikanal Lake Boating & Cycling",
    note: "Pedal boats, rowboats, and lakeside tandem bicycles can be hired directly at the boat house on Day 1.",
  },
  {
    title: "Berijam Lake Forest Permit",
    note: "Forest attractions such as Berijam Lake require advance permission from the Forest Department and are subject to daily vehicle quotas.",
  },
];

const KODAIKANAL_TERMS: string[] = [
  "Hotel check-in time: 12:00 PM.",
  "Hotel check-out time: 11:00 AM.",
  "Sightseeing will be covered according to the selected package itinerary.",
  "The itinerary may be adjusted depending on weather, traffic and local conditions.",
  "Forest attractions such as Berijam Lake require permission from the Forest Department and are subject to availability.",
  "Entry tickets, boating and optional activities are payable directly by the guests.",
  "Any additional sightseeing or extended vehicle usage will attract extra charges.",
  "Hotel and vehicle confirmation is subject to availability at the time of booking.",
  "Advance payment is required to confirm the booking.",
];

const KODAIKANAL_EXCLUSIONS: string[] = [
  "Lunch and dinner.",
  "Entry tickets to sightseeing attractions.",
  "Boating and other activity charges.",
  "Forest permits or special entry permissions, wherever applicable.",
  "Personal expenses and guide charges.",
  "Any additional sightseeing not mentioned in the itinerary.",
  "Extra vehicle usage beyond the agreed itinerary.",
  "Early check-in and late check-out charges.",
];

export const KODAIKANAL_MODES: PackageMode[] = [
  {
    id: "kodaikanal-private-car",
    label: "Kodaikanal Private Car Package",
    shortLabel: "Kodaikanal Pickup · Car",
    vehicleKind: "car",
    transportLabel: "Private car for sightseeing",
    pickupDrop: "Kodaikanal Bus Stand / Hotel",
    subtitle:
      "Enjoy a refreshing hill-station getaway with comfortable accommodation, private transportation and sightseeing across the misty viewpoints, pine forests, and terraced villages of Kodaikanal.",
    idealFor: "Couples, families & friends arriving into Kodaikanal",
    travellerPreset: { type: "Couples", adults: 2, children: 0 },
    terms: KODAIKANAL_TERMS,
    plans: [
      {
        nights: 1,
        days: 2,
        durationLabel: "1 Night / 2 Days",
        pricePerPerson: 7200,
        minPax: 2,
        priceBasis: "Min 2 Pax · Double Sharing · Kodaikanal Pickup & Drop",
        stayBreakdown: "1 night hotel stay in Kodaikanal",
        mealsSummary: "Daily breakfast at hotel",
        upgradeBadge: "Classic weekend hill loop",
        highlights: [
          "Bryant Park & Coaker's Walk",
          "Kodaikanal Star Lake",
          "Pillar Rocks & Guna Caves",
          "Pine Forest & Moir Point",
        ],
        summary:
          "Classic 2-day Palani Hills escape covering Bryant Park, Coaker's Walk, Kodaikanal Lake, Pillar Rocks, Guna Caves Viewpoint, Pine Forest, and Moir Point.",
        itinerary: [
          {
            day: 1,
            title: "Kodaikanal Local Sightseeing",
            badge: "Lake & Cliff Walk",
            stops: ["Bryant Park", "Coaker's Walk", "Kodaikanal Lake", "Local Shopping"],
            overnight: "Kodaikanal",
            bullets: [
              "Pickup from Kodaikanal Bus Stand / Hotel.",
              "Visit Bryant Park botanical gardens.",
              "Stroll along scenic Coaker's Walk.",
              "Visit Kodaikanal Lake — boating and lakeside cycling available (optional).",
              "Time for local shopping (homemade chocolates, eucalyptus oil & hill crafts).",
              "Hotel check-in and overnight stay at Kodaikanal.",
            ],
          },
          {
            day: 2,
            title: "Kodaikanal Sightseeing & Drop",
            badge: "Valleys & Pine Woods",
            stops: ["Green Valley View", "Golf Links View", "Pillar Rocks", "Guna Caves Viewpoint", "Pine Forest", "Moir Point"],
            overnight: "Departure",
            bullets: [
              "Breakfast at the hotel.",
              "Visit Green Valley View (Suicide Point) and Golf Links View.",
              "Explore the dramatic granite spires of Pillar Rocks.",
              "Visit Guna Caves Viewpoint.",
              "Walk among the tall pines at Pine Forest and stop at Moir Point.",
              "Drop at Kodaikanal Bus Stand / Hotel.",
            ],
          },
        ],
        inclusions: [
          "1 night accommodation in a standard hotel.",
          "Daily breakfast at the hotel.",
          "Private vehicle for sightseeing as per the selected itinerary.",
          "Kodaikanal pickup and drop.",
          "Driver allowance, fuel charges, toll and parking charges as per the agreed itinerary.",
          "Travel assistance from Through Vacations.",
        ],
        exclusions: KODAIKANAL_EXCLUSIONS,
      },
      {
        nights: 2,
        days: 3,
        durationLabel: "2 Nights / 3 Days",
        pricePerPerson: 10050,
        minPax: 2,
        priceBasis: "Min 2 Pax · Double Sharing · Kodaikanal Pickup & Drop",
        stayBreakdown: "2 nights hotel stay in Kodaikanal",
        mealsSummary: "Daily breakfast (2 breakfasts)",
        upgradeBadge: "+ Poombarai Village & Mannavanur Lake",
        highlights: [
          "All Kodaikanal classic viewpoints",
          "Pine Forest, Pillar Rocks & Guna Caves",
          "Poombarai terraced hill village",
          "Mannavanur Lake & Sheep Farm",
        ],
        summary:
          "Our richest Kodaikanal route — pairs the classic lake & pine-forest circuit with a scenic Day 3 excursion into terraced Poombarai Village and the alpine meadows of Mannavanur Lake.",
        itinerary: [
          {
            day: 1,
            title: "Kodaikanal Local Sightseeing",
            badge: "Lake & Cliff Walk",
            stops: ["Bryant Park", "Coaker's Walk", "Kodaikanal Lake", "Local Shopping"],
            overnight: "Kodaikanal",
            bullets: [
              "Pickup from Kodaikanal Bus Stand / Hotel.",
              "Visit Bryant Park and walk along Coaker's Walk.",
              "Explore Kodaikanal Lake with optional boating or cycling.",
              "Local shopping and hotel check-in.",
              "Overnight stay at Kodaikanal.",
            ],
          },
          {
            day: 2,
            title: "Kodaikanal Forest & Nature Sightseeing",
            badge: "Forest Circuit",
            stops: ["Moir Point", "Pine Forest", "Guna Caves Viewpoint", "Pillar Rocks", "Green Valley View"],
            overnight: "Kodaikanal",
            bullets: [
              "Breakfast at the hotel.",
              "Visit Moir Point and stroll through the tall Pine Forest.",
              "Explore Guna Caves Viewpoint and Pillar Rocks.",
              "Take in sweeping valley panoramas at Green Valley View and local nature spots along the route.",
              "Return to the hotel for overnight stay at Kodaikanal.",
            ],
          },
          {
            day: 3,
            title: "Village Sightseeing & Drop",
            badge: "Alpine Meadows",
            stops: ["Poombarai Village", "Poombarai Viewpoint", "Mannavanur Lake"],
            overnight: "Departure",
            bullets: [
              "Breakfast at the hotel.",
              "Scenic mountain drive to terraced Poombarai Village and Poombarai Viewpoint.",
              "Visit Mannavanur Lake / Sheep Farm (subject to route and access).",
              "Return and drop at Kodaikanal Bus Stand / Hotel.",
            ],
          },
        ],
        inclusions: [
          "2 nights accommodation in a standard hotel.",
          "Daily breakfast at the hotel.",
          "Private vehicle for sightseeing as per the selected itinerary.",
          "Kodaikanal pickup and drop.",
          "Driver allowance, fuel charges, toll and parking charges as per the agreed itinerary.",
          "Travel assistance from Through Vacations.",
        ],
        exclusions: KODAIKANAL_EXCLUSIONS,
      },
    ],
  },
];

/* ═══════════════════════════════════════════════════════════════════════════
   3. COORG PRIVATE CAR PACKAGE (FROM MYSORE) — SOLO / COUPLE / FAMILY / GROUP
   ═══════════════════════════════════════════════════════════════════════════ */

export const COORG_PRICE_NOTES: string[] = [
  "Rates are indicative starting prices per person.",
  "Solo package is based on single occupancy (1 adult).",
  "Couple package is based on 2 adults (double sharing).",
  "Family package is based on 2 adults + 2 children sharing available room arrangement.",
  "Group package is applicable for a minimum of 6 adults.",
  "Child pricing may vary depending on age and extra-bed requirements.",
  "Final rates depend on hotel category, vehicle type, travel dates and availability.",
  "Jeep charges, entry tickets and optional activities are additional unless specifically included.",
  "Weekend, holiday and peak-season rates may vary.",
];

export const COORG_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Mandalpatti 4×4 Jeep Safari (2N/3D)",
    note: "Iconic cloud-top jeep ride above the Pushpagiri hills (jeep access at additional cost, subject to availability & weather).",
  },
  {
    title: "Dubare Elephant Camp Activities",
    note: "Morning river-crossing and elephant interaction sessions follow forest department timings (activity tickets payable directly).",
  },
];

const COORG_TERMS: string[] = [
  "All transfers and sightseeing will be provided by a private vehicle.",
  "Vehicle type will be provided based on the number of passengers and package selection.",
  "Pickup and drop are applicable within Mysore city / Airport / Railway Station / Bus Stand.",
  "Standard hotel check-in time is 12:00 PM.",
  "Standard hotel check-out time is 11:00 AM.",
  "Early check-in and late check-out are subject to hotel availability and additional charges.",
  "Sightseeing sequence may change depending on traffic, weather and local conditions.",
  "Access to waterfalls, viewpoints and forest attractions is subject to local permissions and weather conditions.",
  "Jeep transfers for Mandalpatti and other restricted routes are not included unless specifically mentioned.",
  "Entry tickets and activity charges are excluded unless specifically mentioned.",
  "Additional sightseeing and vehicle usage beyond the agreed itinerary will be chargeable.",
  "All services are subject to availability at the time of booking.",
  "The itinerary may be modified depending on the guest's arrival and departure schedule.",
  "Family package pricing is based on 2 adults and 2 children sharing the available room arrangement; child rates vary by age and extra-bed requirements.",
  "Group package pricing is based on a minimum of 6 adults.",
];

const COORG_1N_ITINERARY: PackageDurationDay[] = [
  {
    day: 1,
    title: "Mysore Pickup & Coorg Sightseeing",
    badge: "Kushalnagar & Monasteries",
    stops: ["Dubare Elephant Camp", "Nisargadhama", "Golden Temple (Namdroling)", "Coffee Plantations"],
    overnight: "Coorg",
    bullets: [
      "Pickup from Mysore Airport / Railway Station / Bus Stand / Hotel.",
      "Proceed towards Coorg by private air-conditioned vehicle.",
      "Visit Dubare Elephant Camp (subject to timings and availability).",
      "Explore Cauvery Nisargadhama bamboo island.",
      "Visit Golden Temple – Namdroling Monastery.",
      "Enjoy scenic views of coffee plantations en route to the hotel.",
      "Hotel check-in at 12:00 PM (subject to arrival and availability).",
      "Leisure time and overnight stay at Coorg.",
    ],
  },
  {
    day: 2,
    title: "Madikeri Sightseeing & Mysore Drop",
    badge: "Waterfalls & Heritage",
    stops: ["Abbey Falls", "Raja's Seat", "Madikeri Fort", "Omkareshwara Temple"],
    overnight: "Departure",
    bullets: [
      "Breakfast at the hotel and hotel check-out.",
      "Visit Abbey Falls nestled inside coffee & spice estates.",
      "Explore Raja's Seat valley viewpoint.",
      "Visit Madikeri Fort and Omkareshwara Temple.",
      "Enjoy local shopping (Coorg coffee, honey & spices) and coffee plantation views.",
      "Proceed towards Mysore and drop at Mysore Airport / Railway Station / Bus Stand / Hotel.",
    ],
  },
];

const COORG_2N_ITINERARY: PackageDurationDay[] = [
  {
    day: 1,
    title: "Mysore Pickup & Kushalnagar Sightseeing",
    badge: "River & Golden Temple",
    stops: ["Dubare Elephant Camp", "Nisargadhama", "Golden Temple (Namdroling)", "Coffee Plantations"],
    overnight: "Coorg",
    bullets: [
      "Pickup from Mysore Airport / Railway Station / Bus Stand / Hotel.",
      "Proceed towards Coorg by private air-conditioned vehicle.",
      "Visit Dubare Elephant Camp (subject to timings and availability).",
      "Explore Nisargadhama and visit Golden Temple – Namdroling Monastery.",
      "Enjoy scenic views of coffee plantations and proceed to the hotel.",
      "Hotel check-in at 12:00 PM (subject to arrival and availability). Overnight stay at Coorg.",
    ],
  },
  {
    day: 2,
    title: "Madikeri & Nature Sightseeing",
    badge: "Mandalpatti & Falls",
    stops: ["Abbey Falls", "Raja's Seat", "Madikeri Fort", "Omkareshwara Temple", "Mandalpatti Viewpoint"],
    overnight: "Coorg",
    bullets: [
      "Breakfast at the hotel.",
      "Visit Abbey Falls and explore Raja's Seat.",
      "Visit Madikeri Fort and Omkareshwara Temple.",
      "Visit Mandalpatti Viewpoint (jeep access at additional cost, subject to availability and weather conditions).",
      "Enjoy local shopping and coffee plantation views.",
      "Return to the hotel for overnight stay at Coorg.",
    ],
  },
  {
    day: 3,
    title: "Talacauvery & Mysore Drop",
    badge: "Origin of Kaveri",
    stops: ["Talacauvery", "Bhagamandala"],
    overnight: "Departure",
    bullets: [
      "Breakfast at the hotel and check-out at 11:00 AM.",
      "Proceed towards Talacauvery in the Brahmagiri hills.",
      "Visit Bhagamandala (Triveni Sangam).",
      "Enjoy scenic mountain views and explore nearby attractions, subject to time availability.",
      "Proceed towards Mysore and drop at Mysore Airport / Railway Station / Bus Stand / Hotel.",
    ],
  },
];

const coorgInclusions = (nights: number): string[] => [
  `${nights} ${nights === 1 ? "Night" : "Nights"} accommodation in a standard / selected category hotel.`,
  `Daily breakfast (${nights} ${nights === 1 ? "breakfast" : "breakfasts"}).`,
  "Private air-conditioned vehicle for the entire trip.",
  "Pickup and drop at Mysore Airport / Railway Station / Bus Stand / Hotel.",
  "Mysore to Coorg and Coorg to Mysore transfers.",
  "Coorg sightseeing as per the itinerary.",
  "Driver allowance, fuel charges, toll and parking charges as per the agreed itinerary.",
  "Basic travel assistance from Through Vacations.",
];

const coorgExclusions = (includeMandalpatti: boolean): string[] => [
  "Lunch and dinner.",
  "Entry tickets to tourist attractions.",
  "Dubare Elephant Camp activity charges.",
  ...(includeMandalpatti ? ["Jeep charges for Mandalpatti Viewpoint."] : []),
  "Boating and adventure activity charges.",
  "Special experiences and plantation tour charges, if applicable.",
  "Personal expenses, shopping & tour guide charges (if required).",
  "Additional sightseeing or vehicle usage beyond the agreed itinerary.",
  "Early check-in and late check-out charges.",
  "Anything not specifically mentioned under Package Inclusions.",
];

function makeCoorgPlans(p1: number, p2: number, minPax: number, basis: string) {
  return [
    {
      nights: 1,
      days: 2,
      durationLabel: "1 Night / 2 Days",
      pricePerPerson: p1,
      minPax,
      priceBasis: basis,
      stayBreakdown: "1 night hotel stay in Coorg",
      mealsSummary: "Daily breakfast (1 breakfast)",
      upgradeBadge: "Kushalnagar & Madikeri highlights",
      highlights: [
        "Mysore pickup & drop by AC car",
        "Dubare Camp & Namdroling Golden Temple",
        "Abbey Falls & Raja's Seat",
        "Madikeri Fort & coffee hills",
      ],
      summary:
        "A crisp 2-day Kodagu circuit from Mysore blending Kushalnagar's river & Tibetan monastery sights with Madikeri's waterfalls, fort, and sunset viewpoints.",
      itinerary: COORG_1N_ITINERARY,
      inclusions: coorgInclusions(1),
      exclusions: coorgExclusions(false),
    },
    {
      nights: 2,
      days: 3,
      durationLabel: "2 Nights / 3 Days",
      pricePerPerson: p2,
      minPax,
      priceBasis: basis,
      stayBreakdown: "2 nights hotel stay in Coorg",
      mealsSummary: "Daily breakfast (2 breakfasts)",
      upgradeBadge: "+ Mandalpatti Viewpoint & Talacauvery",
      highlights: [
        "All Kushalnagar & Madikeri sights",
        "Mandalpatti Viewpoint route",
        "Talacauvery & Bhagamandala",
        "Private AC car from Mysore",
      ],
      summary:
        "Complete 3-day Coorg immersion — adds cloud-topped Mandalpatti Viewpoint on Day 2 and the sacred hills of Talacauvery & Bhagamandala on Day 3.",
      itinerary: COORG_2N_ITINERARY,
      inclusions: coorgInclusions(2),
      exclusions: coorgExclusions(true),
    },
  ];
}

export const COORG_MODES: PackageMode[] = [
  {
    id: "coorg-couple",
    label: "Couple Package – 2 Adults",
    shortLabel: "Couple (2 Adults)",
    vehicleKind: "couple",
    transportLabel: "Private AC car from Mysore",
    pickupDrop: "Mysore Airport / Railway Station / Bus Stand / Hotel",
    subtitle: "Private Mysore-to-Coorg coffee-hill getaway priced for 2 adults sharing a double room.",
    idealFor: "Couples & honeymooners seeking misty coffee hills",
    travellerPreset: { type: "Couples", adults: 2, children: 0 },
    terms: COORG_TERMS,
    plans: makeCoorgPlans(8999, 12999, 2, "Couple Package · 2 Adults · Double Sharing"),
  },
  {
    id: "coorg-family",
    label: "Family Package – 2 Adults + 2 Children",
    shortLabel: "Family (2A + 2C)",
    vehicleKind: "family",
    transportLabel: "Private AC car from Mysore",
    pickupDrop: "Mysore Airport / Railway Station / Bus Stand / Hotel",
    subtitle: "Best-value family Coorg plan based on 2 adults and 2 children sharing the room arrangement.",
    idealFor: "Families with kids (2 Adults + 2 Children)",
    travellerPreset: { type: "Family", adults: 2, children: 2 },
    terms: COORG_TERMS,
    plans: makeCoorgPlans(5999, 8499, 4, "Family Package · 2 Adults + 2 Children"),
  },
  {
    id: "coorg-group",
    label: "Group Package – Min 6 Adults",
    shortLabel: "Group (6+ Adults)",
    vehicleKind: "group",
    transportLabel: "Private AC group vehicle from Mysore",
    pickupDrop: "Mysore Airport / Railway Station / Bus Stand / Hotel",
    subtitle: "Shared-cost Coorg road trip tailored for friend squads and extended family groups of 6+ adults.",
    idealFor: "Friends & extended groups (Min 6 Adults)",
    travellerPreset: { type: "Group", adults: 6, children: 0 },
    terms: COORG_TERMS,
    plans: makeCoorgPlans(6999, 9999, 6, "Group Package · Minimum 6 Adults"),
  },
  {
    id: "coorg-solo",
    label: "Solo Traveller – 1 Adult",
    shortLabel: "Solo (1 Adult)",
    vehicleKind: "solo",
    transportLabel: "Private AC car from Mysore",
    pickupDrop: "Mysore Airport / Railway Station / Bus Stand / Hotel",
    subtitle: "Independent private-car Coorg retreat with single-occupancy hotel comfort and dedicated driver.",
    idealFor: "Solo explorers wanting private transfers & single occupancy",
    travellerPreset: { type: "Solo", adults: 1, children: 0 },
    terms: COORG_TERMS,
    plans: makeCoorgPlans(14999, 20999, 1, "Solo Package · 1 Adult · Single Occupancy"),
  },
];
