import { buildFourTierModes } from "./combo-helpers";
import type { PackageMode } from "../types";

/**
 * Verified client package details from Through Vacations Google Drive (Combo Package / International):
 * 1. Bangkok – Pattaya – Phuket (Thailand) — 4N/5D, 5N/6D, 6N/7D
 * 2. Da Nang – Hoi An (Vietnam) — 3N/4D, 4N/5D, 5N/6D
 * 3. Dubai – Abu Dhabi (UAE) — 3N/4D, 4N/5D, 5N/6D
 * 4. Dubai – Sharjah (UAE) — 3N/4D, 4N/5D, 5N/6D
 * 5. Hanoi – Da Nang – Ho Chi Minh (Vietnam) — 5N/6D, 6N/7D, 7N/8D
 * 6. Hanoi – Ha Long Bay (Vietnam) — 3N/4D, 4N/5D, 5N/6D
 * 7. Kuala Lumpur – Langkawi (Malaysia) — 3N/4D, 4N/5D, 5N/6D
 * 8. Singapore – Malaysia (Singapore & Malaysia) — 4N/5D, 5N/6D, 6N/7D
 */

/* ═══════════════════════════════════════════════════════════════════════════
   1. BANGKOK – PATTAYA – PHUKET (THAILAND)
   ═══════════════════════════════════════════════════════════════════════════ */

export const BANGKOK_PATTAYA_PHUKET_PRICE_NOTES: string[] = [
  "Starts in Bangkok (BKK / DMK) and ends in Phuket (HKT) — multi-city open-jaw routing.",
  "International flights and the domestic Bangkok → Phuket flight are excluded and can be arranged separately.",
  "Coral Island (Koh Larn) and Phi Phi Island speedboat tours are subject to weather and sea conditions; national park fees & water sports are extra.",
  "30% advance payment initiates booking; final rate reconfirmed based on travel dates and hotel availability.",
];

export const BANGKOK_PATTAYA_PHUKET_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Alcazar Cabaret & Chao Phraya Dinner Cruise",
    note: "Popular evening add-ons in Pattaya and Bangkok, bookable with your final quote.",
  },
  {
    title: "Domestic Flight (Bangkok → Phuket)",
    note: "We can bundle your domestic Thailand flight with 20 kg baggage alongside the land combo.",
  },
];

export const BANGKOK_PATTAYA_PHUKET_MODES: PackageMode[] = buildFourTierModes({
  idPrefix: "bangkok-pattaya-phuket",
  pickupDrop: "Pickup: Bangkok Airport · Drop: Phuket Airport",
  transportLabel: "Private / Shared Transfers",
  terms: [
    "Package rates are indicative and subject to hotel, transport, and service availability.",
    "A 30% advance payment is required to initiate booking; balance as per agreed schedule.",
    "International flights and Bangkok–Phuket domestic flight are excluded unless bundled in your final quote.",
    "Island tours and Maya Bay access are subject to sea conditions and national park regulations.",
    "Passport validity and Thailand entry/visa requirements must be verified before departure.",
  ],
  durations: [
    {
      nights: 4,
      days: 5,
      durationLabel: "4N / 5D",
      stayBreakdown: "1N Bangkok + 2N Pattaya + 1N Phuket",
      mealsSummary: "Daily breakfast",
      summary: "Thailand's iconic trio in 5 days: Pattaya & Coral Island speedboat, Bangkok city & markets, and Phuket's Patong & Bangla Road.",
      highlights: ["Coral Island Speedboat Tour", "Pattaya Walking Street & Viewpoint", "Bangkok City & Shopping", "Phuket Patong Beach & Bangla Road"],
      prices: { solo: 59999, couple: 36999, family: 29999, group: 26999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival at Bangkok – Pattaya Transfer",
          stops: ["Bangkok Airport", "Pattaya Beach", "Walking Street"],
          overnight: "Pattaya",
          bullets: [
            "Arrive at Bangkok Airport, meet local representative, and transfer to Pattaya.",
            "Hotel check-in, visit Pattaya Beach, explore Walking Street, and overnight stay at Pattaya.",
          ],
        },
        {
          day: 2,
          title: "Pattaya – Coral Island Tour",
          badge: "Speedboat Island",
          stops: ["Coral Island (Koh Larn)", "Pattaya Viewpoint", "Local Markets"],
          overnight: "Pattaya",
          bullets: [
            "Breakfast at the hotel and proceed for Coral Island (Koh Larn) tour by speedboat.",
            "Enjoy beach time (optional water sports at extra cost), return to Pattaya, visit Pattaya Viewpoint and local markets.",
            "Overnight stay at Pattaya.",
          ],
        },
        {
          day: 3,
          title: "Pattaya – Bangkok City Tour",
          stops: ["Gems Gallery", "Bangkok City", "Shopping Areas"],
          overnight: "Bangkok",
          bullets: [
            "Breakfast, check out, and transfer from Pattaya to Bangkok.",
            "Visit Gems Gallery (subject to arrangement), explore Bangkok city and local shopping areas.",
            "Hotel check-in and overnight stay at Bangkok.",
          ],
        },
        {
          day: 4,
          title: "Bangkok – Phuket",
          stops: ["Bangkok Airport", "Phuket Arrival", "Patong Beach", "Bangla Road"],
          overnight: "Phuket",
          bullets: [
            "Breakfast, check out, and transfer to Bangkok Airport for flight to Phuket (flight extra).",
            "Arrive at Phuket Airport, transfer to hotel, visit Patong Beach and Bangla Road. Overnight stay at Phuket.",
          ],
        },
        {
          day: 5,
          title: "Phuket – Departure",
          stops: ["Phuket Airport Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Phuket International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "4 nights accommodation in standard 3-star hotels (1N Bangkok + 2N Pattaya + 1N Phuket).",
        "Daily breakfast at the hotel.",
        "Bangkok Airport pickup, Bangkok–Pattaya–Bangkok transfers, and Bangkok city sightseeing.",
        "Coral Island tour by speedboat.",
        "Phuket Airport pickup, drop, and local transfers as per itinerary.",
      ],
      exclusions: [
        "International flight tickets and domestic flight from Bangkok to Phuket.",
        "Visa charges, travel insurance, lunch, and dinner.",
        "Coral Island water sports, national park fees, and attraction entry tickets.",
        "Personal expenses and additional transfers/sightseeing not mentioned.",
      ],
    },
    {
      nights: 5,
      days: 6,
      durationLabel: "5N / 6D",
      stayBreakdown: "1N Bangkok + 2N Pattaya + 2N Phuket",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Phi Phi Island Speedboat",
      summary: "Adds a second night in Phuket with a full-day Phi Phi Island & Maya Bay speedboat tour alongside Coral Island and Bangkok.",
      highlights: ["Coral Island Speedboat Tour", "Phi Phi Island & Maya Bay Speedboat", "Bangkok City & Shopping", "Patong Beach & Bangla Road"],
      prices: { solo: 72999, couple: 44999, family: 35999, group: 31999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival at Bangkok – Pattaya Transfer",
          stops: ["Bangkok Airport", "Pattaya Beach", "Walking Street"],
          overnight: "Pattaya",
          bullets: [
            "Arrive at Bangkok Airport, meet local representative, and transfer to Pattaya.",
            "Hotel check-in, visit Pattaya Beach and Walking Street. Overnight stay at Pattaya.",
          ],
        },
        {
          day: 2,
          title: "Pattaya – Coral Island Tour",
          stops: ["Coral Island (Koh Larn)", "Pattaya Viewpoint", "Local Markets"],
          overnight: "Pattaya",
          bullets: [
            "Breakfast at the hotel and Coral Island (Koh Larn) speedboat tour.",
            "Return to Pattaya, visit Pattaya Viewpoint and local markets. Overnight stay at Pattaya.",
          ],
        },
        {
          day: 3,
          title: "Pattaya – Bangkok City Tour",
          stops: ["Gems Gallery", "Bangkok City", "Shopping Areas"],
          overnight: "Bangkok",
          bullets: [
            "Breakfast, check out, and transfer to Bangkok.",
            "Visit Gems Gallery, explore Bangkok city and shopping areas, hotel check-in, and overnight stay.",
          ],
        },
        {
          day: 4,
          title: "Bangkok – Phuket",
          stops: ["Bangkok Airport", "Phuket Arrival", "Patong Beach", "Bangla Road"],
          overnight: "Phuket",
          bullets: [
            "Breakfast, check out, and transfer to Bangkok Airport for flight to Phuket (flight extra).",
            "Arrive at Phuket Airport, transfer to hotel, visit Patong Beach and Bangla Road. Overnight stay at Phuket.",
          ],
        },
        {
          day: 5,
          title: "Phuket – Phi Phi Island Tour",
          badge: "Andaman Highlight",
          stops: ["Phi Phi Islands", "Maya Bay", "Swimming & Beaches"],
          overnight: "Phuket",
          bullets: [
            "Breakfast at the hotel and proceed for Phi Phi Island tour by speedboat.",
            "Explore dramatic limestone islands, visit Maya Bay (subject to seasonal access), and enjoy beach & swimming time.",
            "Return to Phuket for overnight stay.",
          ],
        },
        {
          day: 6,
          title: "Phuket – Departure",
          stops: ["Phuket Airport Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Phuket International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "5 nights accommodation in standard 3-star hotels (1N Bangkok + 2N Pattaya + 2N Phuket).",
        "Daily breakfast at the hotel.",
        "Bangkok Airport pickup, Bangkok–Pattaya–Bangkok transfers, and Bangkok city sightseeing.",
        "Coral Island speedboat tour + Phi Phi Island speedboat tour.",
        "Phuket Airport pickup, drop, and local transfers as per itinerary.",
      ],
      exclusions: [
        "International flights and Bangkok–Phuket domestic flight.",
        "Visa charges, travel insurance, lunch, and dinner.",
        "Water sports, Phi Phi Island national park fees, and entry tickets not mentioned.",
        "Personal expenses and additional transfers/sightseeing not mentioned.",
      ],
    },
    {
      nights: 6,
      days: 7,
      durationLabel: "6N / 7D",
      stayBreakdown: "2N Bangkok + 2N Pattaya + 2N Phuket",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Wat Arun, Wat Pho & Asiatique",
      summary: "Complete 2N-each Thailand grand tour adding Wat Arun, Wat Pho, Grand Palace area, and Asiatique The Riverfront in Bangkok.",
      highlights: ["2N Bangkok + 2N Pattaya + 2N Phuket", "Wat Arun, Wat Pho & Asiatique", "Coral Island Speedboat", "Phi Phi Island & Maya Bay"],
      prices: { solo: 84999, couple: 52999, family: 41999, group: 36999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival at Bangkok – City Sightseeing",
          stops: ["Bangkok Airport", "Shopping Areas", "Asiatique The Riverfront"],
          overnight: "Bangkok",
          bullets: [
            "Arrive at Bangkok Airport, transfer to hotel, and check in.",
            "Explore local shopping areas and visit Asiatique The Riverfront (subject to available time). Overnight stay at Bangkok.",
          ],
        },
        {
          day: 2,
          title: "Bangkok – City Tour",
          stops: ["Wat Arun", "Wat Pho", "Grand Palace Area", "Bangkok Markets"],
          overnight: "Bangkok",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Wat Arun, Wat Pho, and the Grand Palace area (entry ticket extra).",
            "Explore local markets and shopping districts. Overnight stay at Bangkok.",
          ],
        },
        {
          day: 3,
          title: "Bangkok – Pattaya Transfer",
          stops: ["Pattaya Viewpoint", "Pattaya Beach", "Walking Street"],
          overnight: "Pattaya",
          bullets: [
            "Breakfast, check out, and proceed to Pattaya.",
            "Visit Pattaya Viewpoint, Pattaya Beach, hotel check-in, and explore Walking Street. Overnight stay at Pattaya.",
          ],
        },
        {
          day: 4,
          title: "Pattaya – Coral Island Tour",
          stops: ["Coral Island (Koh Larn)", "Local Markets"],
          overnight: "Pattaya",
          bullets: [
            "Breakfast at the hotel and Coral Island speedboat tour with beach time.",
            "Return to Pattaya, visit local markets, and overnight stay at Pattaya.",
          ],
        },
        {
          day: 5,
          title: "Pattaya – Phuket",
          stops: ["Bangkok Airport", "Phuket Arrival", "Patong Beach"],
          overnight: "Phuket",
          bullets: [
            "Breakfast, check out, and transfer to Bangkok Airport for flight to Phuket (flight extra).",
            "Arrive at Phuket Airport, transfer to hotel, visit Patong Beach, and overnight stay at Phuket.",
          ],
        },
        {
          day: 6,
          title: "Phuket – Phi Phi Island Tour",
          badge: "Andaman Highlight",
          stops: ["Phi Phi Islands", "Maya Bay", "Island Swimming"],
          overnight: "Phuket",
          bullets: [
            "Breakfast at the hotel and full-day Phi Phi Island speedboat tour including Maya Bay (subject to seasonal access).",
            "Return to Phuket for overnight stay.",
          ],
        },
        {
          day: 7,
          title: "Phuket – Departure",
          stops: ["Phuket Airport Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Phuket International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "6 nights accommodation in standard 3-star hotels (2N Bangkok + 2N Pattaya + 2N Phuket).",
        "Daily breakfast at the hotel.",
        "Bangkok Airport pickup, Bangkok city sightseeing, Bangkok–Pattaya transfer, and Pattaya–Bangkok Airport transfer.",
        "Coral Island speedboat tour + Phi Phi Island speedboat tour.",
        "Phuket Airport pickup, drop, and local transfers as per itinerary.",
      ],
      exclusions: [
        "International flights and Bangkok–Phuket domestic flight.",
        "Visa charges, travel insurance, lunch, and dinner.",
        "Grand Palace/temple entry tickets, water sports, and Phi Phi national park fees.",
        "Personal expenses and additional transfers/sightseeing not mentioned.",
      ],
    },
  ],
});

/* ═══════════════════════════════════════════════════════════════════════════
   2. DA NANG – HOI AN PACKAGE (VIETNAM)
   ═══════════════════════════════════════════════════════════════════════════ */

export const DA_NANG_HOI_AN_PRICE_NOTES: string[] = [
  "Pickup & drop at Da Nang International Airport (DAD) with 3-star standard hotels and Private / SIC transfers.",
  "Ba Na Hills cable car & attraction tickets and Hoi An Ancient Town entrance tickets are quoted separately unless included in your final quote.",
  "International flights and Vietnam e-visa fees are excluded.",
  "30% advance payment confirms booking; final rate depends on travel dates and passenger count.",
];

export const DA_NANG_HOI_AN_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Hoi An Coconut Basket Boat & Cooking Class",
    note: "Spin through Cam Thanh coconut palm waterways and learn Vietnamese street dishes (extra cost).",
  },
  {
    title: "Ba Na Hills Cable Car + Buffet Lunch Pass",
    note: "Pre-bundle the cable car, Golden Bridge, French Village, and Fantasy Park ticket in your final quote.",
  },
];

export const DA_NANG_HOI_AN_MODES: PackageMode[] = buildFourTierModes({
  idPrefix: "da-nang-hoi-an",
  pickupDrop: "Da Nang International Airport (DAD)",
  transportLabel: "Private / SIC Transfers",
  terms: [
    "30% advance payment is required to confirm the booking; remaining balance before travel as scheduled.",
    "Ba Na Hills cable car & attraction tickets and Hoi An entrance tickets are excluded unless specified in final quote.",
    "All bookings are subject to availability; cancellation charges follow hotel and supplier policies.",
    "Passport validity and Vietnam e-visa / entry requirements must be checked before departure.",
  ],
  durations: [
    {
      nights: 3,
      days: 4,
      durationLabel: "3N / 4D",
      stayBreakdown: "2N Da Nang + 1N Hoi An",
      mealsSummary: "Daily breakfast",
      summary: "Central Vietnam's greatest hits: My Khe Beach, Ba Na Hills & Golden Bridge, Marble Mountains, and lantern-lit Hoi An Ancient Town.",
      highlights: ["Ba Na Hills & Golden Bridge", "Marble Mountains & Stone Village", "Hoi An Lantern-Lit Ancient Town", "My Khe Beach"],
      prices: { solo: 39999, couple: 27999, family: 23999, group: 21999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival in Da Nang",
          stops: ["Da Nang Airport", "My Khe Beach"],
          overnight: "Da Nang",
          bullets: [
            "Arrive at Da Nang International Airport, meet and transfer to the hotel.",
            "Check-in, leisure time, explore My Khe Beach, and evening free for local exploration. Overnight in Da Nang.",
          ],
        },
        {
          day: 2,
          title: "Ba Na Hills & Golden Bridge",
          badge: "Iconic Highlight",
          stops: ["Ba Na Hills Cable Car", "Golden Bridge", "French Village"],
          overnight: "Da Nang",
          bullets: [
            "Breakfast at the hotel and full-day Ba Na Hills excursion.",
            "Enjoy the cable car journey, visit the iconic Golden Bridge, and explore French Village.",
            "Return to Da Nang for overnight stay.",
          ],
        },
        {
          day: 3,
          title: "Da Nang to Hoi An",
          stops: ["Marble Mountains", "Non Nuoc Village", "Hoi An Ancient Town", "Japanese Covered Bridge"],
          overnight: "Hoi An",
          bullets: [
            "Breakfast, check out, visit Marble Mountains and Non Nuoc Stone Carving Village.",
            "Transfer to Hoi An, explore Hoi An Ancient Town, Japanese Covered Bridge, and lantern-lit streets.",
            "Overnight stay in Hoi An.",
          ],
        },
        {
          day: 4,
          title: "Departure",
          stops: ["Da Nang Airport Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Da Nang International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "2 nights Da Nang + 1 night Hoi An hotel accommodation (3-star standard).",
        "Daily breakfast.",
        "Airport pickup & drop and Da Nang–Hoi An transfers.",
        "Ba Na Hills excursion, Da Nang local sightseeing, Marble Mountains, and Hoi An Ancient Town sightseeing.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "International flights, Vietnam visa fees, and travel insurance.",
        "Ba Na Hills cable car and attraction tickets unless specifically included.",
        "Lunch and dinner unless specified, personal expenses, tips, and optional entrance fees.",
      ],
    },
    {
      nights: 4,
      days: 5,
      durationLabel: "4N / 5D",
      stayBreakdown: "3N Da Nang + 1N Hoi An",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Dragon Bridge & Han Market",
      summary: "Adds a full Da Nang city tour (Marble Mountains, Dragon Bridge, Love Bridge & Han Market) before heading to Hoi An.",
      highlights: ["Ba Na Hills & Golden Bridge", "Dragon Bridge, Love Bridge & Han Market", "Marble Mountains", "Hoi An Ancient Town"],
      prices: { solo: 47999, couple: 32999, family: 27999, group: 25999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival in Da Nang",
          stops: ["Da Nang Airport", "My Khe Beach"],
          overnight: "Da Nang",
          bullets: [
            "Arrive at Da Nang Airport, hotel transfer, check-in, and explore My Khe Beach. Overnight in Da Nang.",
          ],
        },
        {
          day: 2,
          title: "Ba Na Hills & Golden Bridge",
          badge: "Iconic Highlight",
          stops: ["Ba Na Hills", "Golden Bridge", "French Village"],
          overnight: "Da Nang",
          bullets: [
            "Breakfast and full-day Ba Na Hills excursion with cable car journey, Golden Bridge, and French Village.",
            "Return to Da Nang for overnight stay.",
          ],
        },
        {
          day: 3,
          title: "Da Nang City Tour",
          stops: ["Marble Mountains", "Non Nuoc Village", "Dragon Bridge", "Love Bridge", "Han Market"],
          overnight: "Da Nang",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Marble Mountains, Non Nuoc Stone Carving Village, Dragon Bridge, Love Bridge, and Han Market.",
            "Evening free for shopping and leisure. Overnight in Da Nang.",
          ],
        },
        {
          day: 4,
          title: "Da Nang to Hoi An",
          stops: ["Hoi An Ancient Town", "Japanese Covered Bridge", "Lantern Streets"],
          overnight: "Hoi An",
          bullets: [
            "Breakfast, check out, and transfer to Hoi An.",
            "Explore Hoi An Ancient Town, Japanese Covered Bridge, traditional streets, and evening lanterns. Overnight in Hoi An.",
          ],
        },
        {
          day: 5,
          title: "Departure",
          stops: ["Da Nang Airport Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Da Nang International Airport.",
          ],
        },
      ],
      inclusions: [
        "3 nights Da Nang + 1 night Hoi An hotel accommodation (3-star standard).",
        "Daily breakfast.",
        "Airport pickup & drop and Da Nang–Hoi An transfers.",
        "Ba Na Hills excursion, Da Nang city sightseeing, Marble Mountains, and Hoi An Ancient Town sightseeing.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "International flights, Vietnam visa fees, and travel insurance.",
        "Ba Na Hills cable car and attraction tickets unless specifically included.",
        "Lunch and dinner unless specified, personal expenses, tips, and optional entrance fees.",
      ],
    },
    {
      nights: 5,
      days: 6,
      durationLabel: "5N / 6D",
      stayBreakdown: "3N Da Nang + 2N Hoi An",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Hoi An Leisure & Basket Boat Day",
      summary: "Adds a second night in Hoi An for coconut basket boats, Vietnamese cooking classes, tailor shops, and riverside cafés.",
      highlights: ["3N Da Nang + 2N Hoi An", "Ba Na Hills & Golden Bridge", "Dragon Bridge & Marble Mountains", "Hoi An Leisure & Local Experiences"],
      prices: { solo: 55999, couple: 37999, family: 31999, group: 28999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival in Da Nang",
          stops: ["Da Nang Airport", "My Khe Beach"],
          overnight: "Da Nang",
          bullets: [
            "Arrive at Da Nang Airport, transfer to hotel, check-in, and explore My Khe Beach. Overnight in Da Nang.",
          ],
        },
        {
          day: 2,
          title: "Ba Na Hills & Golden Bridge",
          stops: ["Ba Na Hills", "Golden Bridge", "French Village"],
          overnight: "Da Nang",
          bullets: [
            "Breakfast and full-day Ba Na Hills excursion with cable car, Golden Bridge, and French Village.",
            "Return to Da Nang for overnight stay.",
          ],
        },
        {
          day: 3,
          title: "Da Nang City Tour",
          stops: ["Marble Mountains", "Non Nuoc Village", "Dragon Bridge", "Love Bridge", "Han Market"],
          overnight: "Da Nang",
          bullets: [
            "Breakfast, visit Marble Mountains, Non Nuoc Village, Dragon Bridge, Love Bridge, and Han Market.",
            "Overnight in Da Nang.",
          ],
        },
        {
          day: 4,
          title: "Da Nang to Hoi An",
          stops: ["Hoi An Ancient Town", "Japanese Covered Bridge", "Lantern Streets"],
          overnight: "Hoi An",
          bullets: [
            "Breakfast, check out, and transfer to Hoi An.",
            "Explore Hoi An Ancient Town, Japanese Covered Bridge, and evening lantern-lit streets. Overnight in Hoi An.",
          ],
        },
        {
          day: 5,
          title: "Hoi An Leisure & Local Experiences",
          stops: ["Hoi An Riverside", "Optional Basket Boat", "Local Shopping"],
          overnight: "Hoi An",
          bullets: [
            "Breakfast at the hotel and free day to explore Hoi An.",
            "Optional basket boat rides or Vietnamese cooking class can be arranged at additional cost.",
            "Evening free for shopping and local exploration. Overnight in Hoi An.",
          ],
        },
        {
          day: 6,
          title: "Departure",
          stops: ["Da Nang Airport Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Da Nang International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "3 nights Da Nang + 2 nights Hoi An hotel accommodation (3-star standard).",
        "Daily breakfast.",
        "Airport pickup & drop and Da Nang–Hoi An transfers.",
        "Ba Na Hills excursion, Da Nang city sightseeing, Marble Mountains, and Hoi An Ancient Town sightseeing.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "International flights, Vietnam visa fees, and travel insurance.",
        "Ba Na Hills cable car and attraction tickets unless specifically included.",
        "Basket boat rides, optional activities, lunch/dinner unless specified, personal expenses, and tips.",
      ],
    },
  ],
});

/* ═══════════════════════════════════════════════════════════════════════════
   3. DUBAI – ABU DHABI PACKAGE (UAE)
   ═══════════════════════════════════════════════════════════════════════════ */

export const DUBAI_ABU_DHABI_PRICE_NOTES: string[] = [
  "Pickup & drop at Dubai International Airport (DXB) with Dubai–Abu Dhabi–Dubai road transfers (~140 km).",
  "4N/5D and 5N/6D include Desert Safari with BBQ dinner; 5N/6D adds Louvre Abu Dhabi, Yas Island & Ferrari World photo point.",
  "Burj Khalifa, Louvre Abu Dhabi, Qasr Al Watan, Ferrari World, and UAE tourist visa fees are excluded unless bundled in your quote.",
  "Sheikh Zayed Grand Mosque requires modest attire; 30% advance confirms booking.",
];

export const DUBAI_ABU_DHABI_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Burj Khalifa At The Top & Ferrari World Tickets",
    note: "Pre-book prime-slot Burj Khalifa, Museum of the Future, or Yas Island theme park passes.",
  },
  {
    title: "UAE Tourist Visa & Dhow Marina Cruise",
    note: "30-day UAE e-visa assistance and Marina dinner cruise can be bundled in your final quote.",
  },
];

export const DUBAI_ABU_DHABI_MODES: PackageMode[] = buildFourTierModes({
  idPrefix: "dubai-abu-dhabi",
  pickupDrop: "Dubai International Airport (DXB)",
  transportLabel: "Private / SIC Road Transfers",
  terms: [
    "30% advance payment confirms booking; remaining balance before travel as per booking schedule.",
    "Dubai–Abu Dhabi intercity transfers (~140 km) are arranged by road.",
    "Sheikh Zayed Grand Mosque requires modest clothing; access follows mosque guidelines.",
    "Burj Khalifa, Louvre Abu Dhabi, Qasr Al Watan, and theme park tickets are extra unless included in final quote.",
    "Passport validity and UAE tourist visa requirements must be verified before departure.",
  ],
  durations: [
    {
      nights: 3,
      days: 4,
      durationLabel: "3N / 4D",
      stayBreakdown: "2N Dubai + 1N Abu Dhabi",
      mealsSummary: "Daily breakfast",
      summary: "Twin-emirate highlight covering Dubai Marina, Palm Jumeirah, Dubai Mall & Fountain, Sheikh Zayed Grand Mosque, Corniche, and Qasr Al Watan.",
      highlights: ["Dubai Marina & Palm Jumeirah", "Dubai Mall & Burj Khalifa Area", "Sheikh Zayed Grand Mosque", "Abu Dhabi Corniche & Qasr Al Watan"],
      prices: { solo: 49999, couple: 32999, family: 27999, group: 24999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival in Dubai",
          stops: ["Dubai Airport (DXB)", "Dubai Marina", "JBR Beach"],
          overnight: "Dubai",
          bullets: [
            "Arrive at Dubai International Airport, meet and transfer to the hotel.",
            "Check-in, leisure time, and visit Dubai Marina and JBR Beach. Overnight in Dubai.",
          ],
        },
        {
          day: 2,
          title: "Dubai City Tour",
          stops: ["Palm Jumeirah", "Burj Al Arab Photo Point", "Jumeirah Mosque", "Dubai Mall", "Dubai Fountain"],
          overnight: "Dubai",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Palm Jumeirah & Atlantis area, Burj Al Arab photo point, and Jumeirah Mosque (outside view).",
            "Explore Dubai Mall & Burj Khalifa area and enjoy the Dubai Fountain show. Overnight in Dubai.",
          ],
        },
        {
          day: 3,
          title: "Dubai to Abu Dhabi",
          badge: "Grand Mosque",
          stops: ["Sheikh Zayed Grand Mosque", "Abu Dhabi Corniche", "Qasr Al Watan"],
          overnight: "Abu Dhabi",
          bullets: [
            "Breakfast, check out, and road transfer to Abu Dhabi.",
            "Visit Sheikh Zayed Grand Mosque, Abu Dhabi Corniche, and Qasr Al Watan (subject to opening schedule).",
            "Hotel check-in and overnight stay in Abu Dhabi.",
          ],
        },
        {
          day: 4,
          title: "Departure",
          stops: ["Dubai Airport (DXB) Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Dubai International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "2 nights Dubai + 1 night Abu Dhabi hotel accommodation (3-star standard).",
        "Daily breakfast.",
        "DXB Airport pickup & drop and Dubai–Abu Dhabi–Dubai transfers.",
        "Dubai city sightseeing and Abu Dhabi city sightseeing.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "International flights, UAE tourist visa fees, and travel insurance.",
        "Burj Khalifa tickets, Qasr Al Watan entry tickets, and desert safari.",
        "Lunch and dinner unless specified, personal expenses, tips, and optional entrance fees.",
      ],
    },
    {
      nights: 4,
      days: 5,
      durationLabel: "4N / 5D",
      stayBreakdown: "3N Dubai + 1N Abu Dhabi",
      mealsSummary: "Daily breakfast + Desert Safari BBQ Dinner",
      upgradeBadge: "+ Desert Safari & BBQ Dinner",
      summary: "Adds a thrilling Dubai Desert Safari with dune bashing, sunset photos, live entertainment & BBQ dinner before Abu Dhabi.",
      highlights: ["Dubai City & Fountain Show", "Desert Safari with BBQ Dinner", "Sheikh Zayed Grand Mosque", "Abu Dhabi Corniche & Qasr Al Watan"],
      prices: { solo: 59999, couple: 38999, family: 32999, group: 29999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival in Dubai",
          stops: ["Dubai Airport (DXB)", "Dubai Marina", "JBR Beach"],
          overnight: "Dubai",
          bullets: [
            "Arrive at Dubai Airport, hotel transfer, check-in, and explore Dubai Marina and JBR Beach. Overnight in Dubai.",
          ],
        },
        {
          day: 2,
          title: "Dubai City Tour",
          stops: ["Palm Jumeirah", "Burj Al Arab", "Jumeirah Mosque", "Dubai Mall", "Dubai Fountain"],
          overnight: "Dubai",
          bullets: [
            "Breakfast, Palm Jumeirah & Atlantis area, Burj Al Arab photo point, Jumeirah Mosque, Dubai Mall & Fountain show.",
            "Overnight in Dubai.",
          ],
        },
        {
          day: 3,
          title: "Desert Safari Experience",
          badge: "BBQ Dinner Included",
          stops: ["Dune Bashing", "Desert Sunset", "BBQ Dinner Camp"],
          overnight: "Dubai",
          bullets: [
            "Breakfast and morning free for leisure or shopping.",
            "Afternoon pickup for desert safari with dune bashing, sunset photography, and BBQ dinner & entertainment at camp.",
            "Return to hotel for overnight stay in Dubai.",
          ],
        },
        {
          day: 4,
          title: "Dubai to Abu Dhabi",
          stops: ["Sheikh Zayed Grand Mosque", "Abu Dhabi Corniche", "Qasr Al Watan"],
          overnight: "Abu Dhabi",
          bullets: [
            "Breakfast, check out, and transfer to Abu Dhabi.",
            "Visit Sheikh Zayed Grand Mosque, Abu Dhabi Corniche, and Qasr Al Watan. Overnight stay in Abu Dhabi.",
          ],
        },
        {
          day: 5,
          title: "Departure",
          stops: ["Dubai Airport (DXB) Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Dubai International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "3 nights Dubai + 1 night Abu Dhabi hotel accommodation (3-star standard).",
        "Daily breakfast + Desert Safari with BBQ dinner (subject to selected package).",
        "DXB Airport pickup & drop and Dubai–Abu Dhabi–Dubai transfers.",
        "Dubai city sightseeing and Abu Dhabi city sightseeing.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "International flights, UAE tourist visa fees, and travel insurance.",
        "Burj Khalifa, Qasr Al Watan, and optional theme park tickets.",
        "Lunch and dinner except desert safari dinner, personal expenses, and tips.",
      ],
    },
    {
      nights: 5,
      days: 6,
      durationLabel: "5N / 6D",
      stayBreakdown: "3N Dubai + 2N Abu Dhabi",
      mealsSummary: "Daily breakfast + Desert Safari BBQ Dinner",
      upgradeBadge: "+ Louvre Abu Dhabi & Yas Island",
      summary: "Two full nights in Abu Dhabi adding Louvre Abu Dhabi, Yas Island, and Ferrari World photo point alongside Dubai & Desert Safari.",
      highlights: ["3N Dubai + 2N Abu Dhabi", "Desert Safari with BBQ Dinner", "Sheikh Zayed Mosque & Qasr Al Watan", "Louvre Abu Dhabi & Yas Island"],
      prices: { solo: 69999, couple: 44999, family: 37999, group: 33999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival in Dubai",
          stops: ["Dubai Airport (DXB)", "Dubai Marina", "JBR Beach"],
          overnight: "Dubai",
          bullets: [
            "Arrive at Dubai Airport, hotel transfer, check-in, and explore Dubai Marina & JBR Beach. Overnight in Dubai.",
          ],
        },
        {
          day: 2,
          title: "Dubai City Tour",
          stops: ["Palm Jumeirah", "Burj Al Arab", "Jumeirah Mosque", "Dubai Mall", "Dubai Fountain"],
          overnight: "Dubai",
          bullets: [
            "Breakfast, Palm Jumeirah, Burj Al Arab photo point, Jumeirah Mosque, Dubai Mall & Fountain show. Overnight in Dubai.",
          ],
        },
        {
          day: 3,
          title: "Desert Safari Experience",
          badge: "BBQ Dinner Included",
          stops: ["Dune Bashing", "Desert Sunset", "BBQ Dinner Camp"],
          overnight: "Dubai",
          bullets: [
            "Breakfast, morning leisure, afternoon desert safari with dune bashing, sunset photos, and BBQ dinner at camp.",
            "Overnight in Dubai.",
          ],
        },
        {
          day: 4,
          title: "Dubai to Abu Dhabi",
          stops: ["Sheikh Zayed Grand Mosque", "Abu Dhabi Corniche", "Qasr Al Watan"],
          overnight: "Abu Dhabi",
          bullets: [
            "Breakfast, check out, and transfer to Abu Dhabi.",
            "Visit Sheikh Zayed Grand Mosque, Abu Dhabi Corniche, and Qasr Al Watan. Overnight in Abu Dhabi.",
          ],
        },
        {
          day: 5,
          title: "Abu Dhabi City Tour",
          stops: ["Louvre Abu Dhabi", "Yas Island", "Ferrari World Photo Point"],
          overnight: "Abu Dhabi",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Louvre Abu Dhabi, explore Yas Island, and stop at Ferrari World photo point.",
            "Free time for shopping and local exploration. Overnight in Abu Dhabi.",
          ],
        },
        {
          day: 6,
          title: "Departure",
          stops: ["Dubai Airport (DXB) Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Dubai International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "3 nights Dubai + 2 nights Abu Dhabi hotel accommodation (3-star standard).",
        "Daily breakfast + Desert Safari with BBQ dinner (subject to selected package).",
        "DXB Airport pickup & drop and Dubai–Abu Dhabi transfers.",
        "Dubai city sightseeing and Abu Dhabi city sightseeing.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "International flights, UAE tourist visa fees, and travel insurance.",
        "Burj Khalifa, Louvre Abu Dhabi, Ferrari World, theme parks, and Qasr Al Watan tickets.",
        "Lunch and dinner except desert safari dinner, personal expenses, and tips.",
      ],
    },
  ],
});

/* ═══════════════════════════════════════════════════════════════════════════
   4. DUBAI – SHARJAH PACKAGE (UAE)
   ═══════════════════════════════════════════════════════════════════════════ */

export const DUBAI_SHARJAH_PRICE_NOTES: string[] = [
  "Pickup & drop at Dubai International Airport (DXB) with neighbouring Dubai–Sharjah road transfers.",
  "4N/5D and 5N/6D include Desert Safari with BBQ dinner; 5N/6D adds Sharjah Aquarium, Al Qasba, and Blue Souk.",
  "Burj Khalifa, Sharjah museums/aquarium tickets, and UAE tourist visa fees are excluded unless bundled in your quote.",
  "Mosque visits follow dress code and visitor access timings; 30% advance confirms booking.",
];

export const DUBAI_SHARJAH_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Al Noor Island Butterfly House & Sharjah Aquarium",
    note: "Add Sharjah museum, aquarium, or Dubai Burj Khalifa entry tickets to your final quotation.",
  },
  {
    title: "UAE Tourist Visa & Dubai Frame",
    note: "30-day UAE e-visa assistance and Dubai Frame / Marina Cruise add-ons available.",
  },
];

export const DUBAI_SHARJAH_MODES: PackageMode[] = buildFourTierModes({
  idPrefix: "dubai-sharjah",
  pickupDrop: "Dubai International Airport (DXB)",
  transportLabel: "Private / SIC Road Transfers",
  terms: [
    "30% advance payment confirms booking; remaining balance before travel as per booking schedule.",
    "Dubai and Sharjah are neighbouring emirates connected by road; travel time depends on traffic.",
    "Mosque visits are subject to visitor access, dress code, and local guidelines.",
    "Burj Khalifa, museum, aquarium, and theme park tickets are extra unless included in final quote.",
    "Passport validity and UAE tourist visa requirements must be verified before departure.",
  ],
  durations: [
    {
      nights: 3,
      days: 4,
      durationLabel: "3N / 4D",
      stayBreakdown: "2N Dubai + 1N Sharjah",
      mealsSummary: "Daily breakfast",
      summary: "Modern Dubai skyline & fountains paired with Sharjah's Islamic Civilization Museum, Heart of Sharjah, Al Noor Mosque, and Al Majaz Waterfront.",
      highlights: ["Dubai Marina & Palm Jumeirah", "Dubai Mall & Fountain Show", "Heart of Sharjah & Islamic Museum", "Al Noor Mosque & Al Majaz Waterfront"],
      prices: { solo: 44999, couple: 29999, family: 24999, group: 22499 },
      itinerary: [
        {
          day: 1,
          title: "Arrival in Dubai",
          stops: ["Dubai Airport (DXB)", "Dubai Marina", "JBR Beach"],
          overnight: "Dubai",
          bullets: [
            "Arrive at Dubai Airport, transfer to hotel, check-in, and explore Dubai Marina and JBR Beach. Overnight in Dubai.",
          ],
        },
        {
          day: 2,
          title: "Dubai City Tour",
          stops: ["Palm Jumeirah", "Burj Al Arab", "Jumeirah Mosque", "Dubai Mall", "Dubai Fountain"],
          overnight: "Dubai",
          bullets: [
            "Breakfast, Palm Jumeirah & Atlantis area, Burj Al Arab photo point, Jumeirah Mosque, Dubai Mall & Fountain show.",
            "Overnight in Dubai.",
          ],
        },
        {
          day: 3,
          title: "Dubai to Sharjah City Tour",
          badge: "Culture Capital",
          stops: ["Museum of Islamic Civilization", "Heart of Sharjah", "Al Noor Mosque", "Al Majaz Waterfront"],
          overnight: "Sharjah",
          bullets: [
            "Breakfast, check out, and transfer to Sharjah.",
            "Visit Sharjah Museum of Islamic Civilization, Sharjah Heritage Area & Heart of Sharjah, Al Noor Mosque (subject to access), and Al Majaz Waterfront & Corniche.",
            "Hotel check-in and overnight stay in Sharjah.",
          ],
        },
        {
          day: 4,
          title: "Departure",
          stops: ["Dubai Airport (DXB) Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Dubai International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "2 nights Dubai + 1 night Sharjah hotel accommodation (3-star standard).",
        "Daily breakfast.",
        "DXB Airport pickup & drop and Dubai–Sharjah transfers.",
        "Dubai city sightseeing and Sharjah city sightseeing.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "International flights, UAE tourist visa fees, and travel insurance.",
        "Burj Khalifa, museum, attraction tickets, and desert safari.",
        "Lunch and dinner unless specified, personal expenses, tips, and optional fees.",
      ],
    },
    {
      nights: 4,
      days: 5,
      durationLabel: "4N / 5D",
      stayBreakdown: "3N Dubai + 1N Sharjah",
      mealsSummary: "Daily breakfast + Desert Safari BBQ Dinner",
      upgradeBadge: "+ Desert Safari & BBQ Dinner",
      summary: "Adds an afternoon Desert Safari with dune bashing & BBQ dinner in Dubai before exploring cultural Sharjah.",
      highlights: ["Dubai City & Fountain Show", "Desert Safari with BBQ Dinner", "Heart of Sharjah & Islamic Museum", "Al Majaz Waterfront"],
      prices: { solo: 54999, couple: 35999, family: 29999, group: 26999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival in Dubai",
          stops: ["Dubai Airport (DXB)", "Dubai Marina", "JBR Beach"],
          overnight: "Dubai",
          bullets: [
            "Arrive at Dubai Airport, hotel transfer, check-in, and explore Dubai Marina and JBR Beach. Overnight in Dubai.",
          ],
        },
        {
          day: 2,
          title: "Dubai City Tour",
          stops: ["Palm Jumeirah", "Burj Al Arab", "Jumeirah Mosque", "Dubai Mall", "Dubai Fountain"],
          overnight: "Dubai",
          bullets: [
            "Breakfast, Palm Jumeirah, Burj Al Arab photo point, Jumeirah Mosque, Dubai Mall & Fountain show. Overnight in Dubai.",
          ],
        },
        {
          day: 3,
          title: "Desert Safari Experience",
          badge: "BBQ Dinner Included",
          stops: ["Dune Bashing", "Sunset Photography", "BBQ Dinner Camp"],
          overnight: "Dubai",
          bullets: [
            "Breakfast, morning leisure or shopping, afternoon desert safari with dune bashing, sunset photos, and BBQ dinner at camp.",
            "Overnight in Dubai.",
          ],
        },
        {
          day: 4,
          title: "Dubai to Sharjah City Tour",
          stops: ["Museum of Islamic Civilization", "Heart of Sharjah", "Al Noor Mosque", "Al Majaz Waterfront"],
          overnight: "Sharjah",
          bullets: [
            "Breakfast, check out, transfer to Sharjah, visit Islamic Civilization Museum, Heart of Sharjah, Al Noor Mosque, and Al Majaz Waterfront.",
            "Hotel check-in and overnight stay in Sharjah.",
          ],
        },
        {
          day: 5,
          title: "Departure",
          stops: ["Dubai Airport (DXB) Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Dubai International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "3 nights Dubai + 1 night Sharjah hotel accommodation (3-star standard).",
        "Daily breakfast + Desert Safari with BBQ dinner (subject to selected package).",
        "DXB Airport pickup & drop and Dubai–Sharjah transfers.",
        "Dubai city sightseeing and Sharjah city sightseeing.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "International flights, UAE tourist visa fees, and travel insurance.",
        "Burj Khalifa, museum/attraction tickets, and optional theme park tickets.",
        "Lunch and dinner except desert safari dinner, personal expenses, and tips.",
      ],
    },
    {
      nights: 5,
      days: 6,
      durationLabel: "5N / 6D",
      stayBreakdown: "3N Dubai + 2N Sharjah",
      mealsSummary: "Daily breakfast + Desert Safari BBQ Dinner",
      upgradeBadge: "+ Sharjah Aquarium, Al Qasba & Blue Souk",
      summary: "Two nights in Sharjah adding Sharjah Aquarium & Maritime Museum, Al Qasba canal waterfront, and the iconic Central Souq (Blue Souk).",
      highlights: ["3N Dubai + 2N Sharjah", "Desert Safari with BBQ Dinner", "Sharjah Aquarium & Al Qasba", "Central Souq (Blue Souk)"],
      prices: { solo: 64999, couple: 41999, family: 34999, group: 31999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival in Dubai",
          stops: ["Dubai Airport (DXB)", "Dubai Marina", "JBR Beach"],
          overnight: "Dubai",
          bullets: [
            "Arrive at Dubai Airport, hotel transfer, check-in, and explore Dubai Marina & JBR Beach. Overnight in Dubai.",
          ],
        },
        {
          day: 2,
          title: "Dubai City Tour",
          stops: ["Palm Jumeirah", "Burj Al Arab", "Jumeirah Mosque", "Dubai Mall", "Dubai Fountain"],
          overnight: "Dubai",
          bullets: [
            "Breakfast, Palm Jumeirah, Burj Al Arab photo point, Jumeirah Mosque, Dubai Mall & Fountain show. Overnight in Dubai.",
          ],
        },
        {
          day: 3,
          title: "Desert Safari Experience",
          badge: "BBQ Dinner Included",
          stops: ["Dune Bashing", "Desert Sunset", "BBQ Dinner Camp"],
          overnight: "Dubai",
          bullets: [
            "Breakfast, morning shopping/leisure, afternoon desert safari with dune bashing and BBQ dinner at camp. Overnight in Dubai.",
          ],
        },
        {
          day: 4,
          title: "Dubai to Sharjah City Tour",
          stops: ["Museum of Islamic Civilization", "Heart of Sharjah", "Al Noor Mosque", "Al Majaz Waterfront"],
          overnight: "Sharjah",
          bullets: [
            "Breakfast, check out, transfer to Sharjah, visit Islamic Civilization Museum, Heart of Sharjah, Al Noor Mosque, and Al Majaz Waterfront.",
            "Hotel check-in and overnight stay in Sharjah.",
          ],
        },
        {
          day: 5,
          title: "Sharjah Leisure & Local Exploration",
          stops: ["Sharjah Aquarium", "Maritime Museum", "Al Qasba Waterfront", "Central Souq (Blue Souk)"],
          overnight: "Sharjah",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Sharjah Aquarium & Maritime Museum, explore Al Qasba waterfront, and shop at Central Souq (Blue Souk).",
            "Evening free for leisure. Overnight in Sharjah.",
          ],
        },
        {
          day: 6,
          title: "Departure",
          stops: ["Dubai Airport (DXB) Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Dubai International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "3 nights Dubai + 2 nights Sharjah hotel accommodation (3-star standard).",
        "Daily breakfast + Desert Safari with BBQ dinner (subject to selected package).",
        "DXB Airport pickup & drop and Dubai–Sharjah transfers.",
        "Dubai city sightseeing and Sharjah city sightseeing.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "International flights, UAE tourist visa fees, and travel insurance.",
        "Burj Khalifa, Sharjah museum, aquarium, and optional theme park tickets.",
        "Lunch and dinner except desert safari dinner, personal expenses, and tips.",
      ],
    },
  ],
});

/* ═══════════════════════════════════════════════════════════════════════════
   5. HANOI – DA NANG – HO CHI MINH (VIETNAM GRAND COMBO)
   ═══════════════════════════════════════════════════════════════════════════ */

export const VIETNAM_GRAND_PRICE_NOTES: string[] = [
  "North-to-South Vietnam route: arrives at Hanoi (HAN) and departs from Ho Chi Minh City (SGN).",
  "Domestic flights between Hanoi → Da Nang → Ho Chi Minh City are required and quoted separately based on travel dates & baggage.",
  "Ba Na Hills cable car tickets, Ninh Binh boat rides, and Hoi An entrance tickets are excluded unless included in your final quote.",
  "30% advance payment confirms booking; international flights and Vietnam e-visa fees are excluded.",
];

export const VIETNAM_GRAND_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Domestic Vietnam Flights Bundle (HAN → DAD → SGN)",
    note: "We can bundle both internal Vietnam flights with checked baggage directly into your quotation.",
  },
  {
    title: "Cu Chi Tunnels or Mekong Delta Add-On",
    note: "Extend your Ho Chi Minh City stay by 1 night to add Cu Chi Tunnels or Mekong Delta.",
  },
];

export const VIETNAM_GRAND_MODES: PackageMode[] = buildFourTierModes({
  idPrefix: "hanoi-danang-hcmc",
  pickupDrop: "Pickup: Hanoi (HAN) · Drop: Ho Chi Minh City (SGN)",
  transportLabel: "Airport & Sightseeing Transfers",
  terms: [
    "30% advance payment confirms booking; remaining balance before travel as scheduled.",
    "Domestic flights between Hanoi, Da Nang, and Ho Chi Minh City are excluded from indicative land rates and quoted separately.",
    "Ba Na Hills cable car, Ninh Binh boat rides, and Hoi An entrance tickets are excluded unless confirmed in final quote.",
    "Sightseeing order may adjust based on flight schedules, weather, and local conditions.",
    "Passport validity and Vietnam e-visa requirements must be checked before departure.",
  ],
  durations: [
    {
      nights: 5,
      days: 6,
      durationLabel: "5N / 6D",
      stayBreakdown: "2N Hanoi + 2N Da Nang + 1N Ho Chi Minh",
      mealsSummary: "Daily breakfast",
      summary: "All three Vietnam regions in 6 days: Hanoi Old Quarter & landmarks, Da Nang & Ba Na Hills Golden Bridge, and Ho Chi Minh City.",
      highlights: ["Hanoi Old Quarter & Temple of Literature", "Ba Na Hills & Golden Bridge", "My Khe Beach & Dragon Bridge", "Ho Chi Minh Ben Thanh Market"],
      prices: { solo: 69999, couple: 46999, family: 39999, group: 35999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival in Hanoi",
          stops: ["Noi Bai Airport (HAN)", "Hanoi Old Quarter", "Hoan Kiem Lake"],
          overnight: "Hanoi",
          bullets: [
            "Arrive at Noi Bai International Airport, transfer to hotel, check-in, and explore Hanoi Old Quarter & Hoan Kiem Lake.",
            "Overnight stay in Hanoi.",
          ],
        },
        {
          day: 2,
          title: "Hanoi City Tour",
          stops: ["Ho Chi Minh Mausoleum", "One Pillar Pagoda", "Temple of Literature", "Old Quarter"],
          overnight: "Hanoi",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Ho Chi Minh Mausoleum (outside view), One Pillar Pagoda, Temple of Literature, and local markets.",
            "Evening free for shopping. Overnight in Hanoi.",
          ],
        },
        {
          day: 3,
          title: "Hanoi to Da Nang",
          stops: ["Domestic Flight to Da Nang", "My Khe Beach", "Dragon Bridge"],
          overnight: "Da Nang",
          bullets: [
            "Breakfast, check out, transfer to Hanoi Airport for domestic flight to Da Nang (flight extra).",
            "Arrive in Da Nang, hotel transfer, and explore My Khe Beach & Dragon Bridge area. Overnight in Da Nang.",
          ],
        },
        {
          day: 4,
          title: "Ba Na Hills & Golden Bridge",
          badge: "Iconic Highlight",
          stops: ["Ba Na Hills Cable Car", "Golden Bridge", "French Village"],
          overnight: "Da Nang",
          bullets: [
            "Breakfast and full-day Ba Na Hills excursion with cable car, Golden Bridge, and French Village.",
            "Return to Da Nang for overnight stay.",
          ],
        },
        {
          day: 5,
          title: "Da Nang to Ho Chi Minh City",
          stops: ["Domestic Flight to HCMC", "Ben Thanh Market", "City Centre"],
          overnight: "Ho Chi Minh City",
          bullets: [
            "Breakfast, check out, transfer to Da Nang Airport for domestic flight to Ho Chi Minh City (flight extra).",
            "Arrive in HCMC, transfer to hotel, explore Ben Thanh Market and city attractions. Overnight in Ho Chi Minh City.",
          ],
        },
        {
          day: 6,
          title: "Departure",
          stops: ["Tan Son Nhat Airport (SGN) Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Tan Son Nhat International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "5 nights 3-star hotel accommodation (2N Hanoi + 2N Da Nang + 1N Ho Chi Minh City).",
        "Daily breakfast.",
        "Airport pickup & drop, airport transfers, and intercity transfers as per itinerary.",
        "Hanoi, Ba Na Hills, Da Nang, and Ho Chi Minh City sightseeing.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "International flights and domestic flights (Hanoi → Da Nang → Ho Chi Minh City).",
        "Vietnam visa fees and travel insurance.",
        "Ba Na Hills cable car & attraction tickets unless included, lunch/dinner, personal expenses, and tips.",
      ],
    },
    {
      nights: 6,
      days: 7,
      durationLabel: "6N / 7D",
      stayBreakdown: "2N Hanoi + 3N Da Nang + 1N Ho Chi Minh",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Marble Mountains & Hoi An",
      summary: "Adds a third night in Da Nang to cover Marble Mountains, Dragon Bridge, Han Market, and evening lantern-lit Hoi An Ancient Town.",
      highlights: ["Hanoi Heritage Tour", "Ba Na Hills & Golden Bridge", "Marble Mountains & Hoi An Ancient Town", "Ho Chi Minh City"],
      prices: { solo: 79999, couple: 52999, family: 44999, group: 40999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival in Hanoi",
          stops: ["Noi Bai Airport", "Hanoi Old Quarter", "Hoan Kiem Lake"],
          overnight: "Hanoi",
          bullets: [
            "Arrive at Noi Bai Airport, hotel transfer, check-in, and explore Hanoi Old Quarter & Hoan Kiem Lake. Overnight in Hanoi.",
          ],
        },
        {
          day: 2,
          title: "Hanoi City Tour",
          stops: ["Ho Chi Minh Mausoleum", "One Pillar Pagoda", "Temple of Literature"],
          overnight: "Hanoi",
          bullets: [
            "Breakfast, visit Ho Chi Minh Mausoleum (outside view), One Pillar Pagoda, Temple of Literature, and Old Quarter markets. Overnight in Hanoi.",
          ],
        },
        {
          day: 3,
          title: "Hanoi to Da Nang",
          stops: ["Flight to Da Nang", "My Khe Beach"],
          overnight: "Da Nang",
          bullets: [
            "Breakfast, check out, domestic flight to Da Nang (extra), hotel transfer, and explore My Khe Beach. Overnight in Da Nang.",
          ],
        },
        {
          day: 4,
          title: "Ba Na Hills & Golden Bridge",
          stops: ["Ba Na Hills", "Golden Bridge", "French Village"],
          overnight: "Da Nang",
          bullets: [
            "Breakfast and full-day Ba Na Hills excursion with cable car, Golden Bridge, and French Village. Overnight in Da Nang.",
          ],
        },
        {
          day: 5,
          title: "Da Nang City Tour & Hoi An",
          badge: "Lantern Evening",
          stops: ["Marble Mountains", "Non Nuoc Village", "Dragon Bridge", "Hoi An Ancient Town"],
          overnight: "Da Nang",
          bullets: [
            "Breakfast, visit Marble Mountains, Non Nuoc Village, Dragon Bridge, and Han Market.",
            "Proceed to Hoi An Ancient Town for Japanese Covered Bridge and lantern-lit streets. Return to Da Nang for overnight.",
          ],
        },
        {
          day: 6,
          title: "Da Nang to Ho Chi Minh City",
          stops: ["Flight to HCMC", "Ben Thanh Market", "City Centre"],
          overnight: "Ho Chi Minh City",
          bullets: [
            "Breakfast, check out, domestic flight to Ho Chi Minh City (extra), hotel transfer, and visit Ben Thanh Market. Overnight in HCMC.",
          ],
        },
        {
          day: 7,
          title: "Departure",
          stops: ["Tan Son Nhat Airport (SGN) Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Tan Son Nhat International Airport.",
          ],
        },
      ],
      inclusions: [
        "6 nights 3-star hotel accommodation (2N Hanoi + 3N Da Nang + 1N Ho Chi Minh City).",
        "Daily breakfast.",
        "Airport pickup & drop, airport transfers, and intercity transfers.",
        "Hanoi, Ba Na Hills, Da Nang, Hoi An Ancient Town, and Ho Chi Minh City sightseeing.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "International flights and domestic flights (Hanoi → Da Nang → Ho Chi Minh City).",
        "Vietnam visa fees and travel insurance.",
        "Ba Na Hills cable car, Hoi An entrance tickets unless included, lunch/dinner, personal expenses, and tips.",
      ],
    },
    {
      nights: 7,
      days: 8,
      durationLabel: "7N / 8D",
      stayBreakdown: "3N Hanoi + 3N Da Nang + 1N Ho Chi Minh",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Full-Day Ninh Binh Excursion",
      summary: "Ultimate 8-day North-Central-South Vietnam journey adding a full-day Ninh Binh (Trang An / Tam Coc) excursion from Hanoi.",
      highlights: ["Hanoi + Ninh Binh (Trang An / Tam Coc)", "Ba Na Hills & Golden Bridge", "Da Nang & Hoi An Ancient Town", "Ho Chi Minh City"],
      prices: { solo: 89999, couple: 59999, family: 49999, group: 44999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival in Hanoi",
          stops: ["Noi Bai Airport", "Hanoi Old Quarter", "Hoan Kiem Lake"],
          overnight: "Hanoi",
          bullets: [
            "Arrive at Noi Bai Airport, hotel transfer, check-in, and explore Hanoi Old Quarter & Hoan Kiem Lake. Overnight in Hanoi.",
          ],
        },
        {
          day: 2,
          title: "Hanoi City Tour",
          stops: ["Ho Chi Minh Mausoleum", "One Pillar Pagoda", "Temple of Literature"],
          overnight: "Hanoi",
          bullets: [
            "Breakfast, Ho Chi Minh Mausoleum (outside view), One Pillar Pagoda, Temple of Literature, and Old Quarter. Overnight in Hanoi.",
          ],
        },
        {
          day: 3,
          title: "Ninh Binh Excursion",
          badge: "Limestone Valleys",
          stops: ["Trang An / Tam Coc", "Countryside Landscapes"],
          overnight: "Hanoi",
          bullets: [
            "Breakfast and full-day Ninh Binh excursion visiting Trang An or Tam Coc.",
            "Enjoy limestone river valleys and scenic countryside. Return to Hanoi for overnight stay.",
          ],
        },
        {
          day: 4,
          title: "Hanoi to Da Nang",
          stops: ["Flight to Da Nang", "My Khe Beach"],
          overnight: "Da Nang",
          bullets: [
            "Breakfast, check out, domestic flight to Da Nang (extra), hotel transfer, and My Khe Beach. Overnight in Da Nang.",
          ],
        },
        {
          day: 5,
          title: "Ba Na Hills & Golden Bridge",
          stops: ["Ba Na Hills", "Golden Bridge", "French Village"],
          overnight: "Da Nang",
          bullets: [
            "Breakfast and full-day Ba Na Hills excursion with cable car, Golden Bridge, and French Village. Overnight in Da Nang.",
          ],
        },
        {
          day: 6,
          title: "Da Nang City Tour & Hoi An",
          stops: ["Marble Mountains", "Dragon Bridge", "Hoi An Ancient Town"],
          overnight: "Da Nang",
          bullets: [
            "Breakfast, Marble Mountains, Non Nuoc Village, Dragon Bridge, Han Market, and Hoi An Ancient Town lanterns. Overnight in Da Nang.",
          ],
        },
        {
          day: 7,
          title: "Da Nang to Ho Chi Minh City",
          stops: ["Flight to HCMC", "Ben Thanh Market"],
          overnight: "Ho Chi Minh City",
          bullets: [
            "Breakfast, check out, domestic flight to Ho Chi Minh City (extra), hotel transfer, and Ben Thanh Market. Overnight in HCMC.",
          ],
        },
        {
          day: 8,
          title: "Departure",
          stops: ["Tan Son Nhat Airport (SGN) Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Tan Son Nhat International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "7 nights 3-star hotel accommodation (3N Hanoi + 3N Da Nang + 1N Ho Chi Minh City).",
        "Daily breakfast.",
        "Airport pickup & drop, airport transfers, and intercity transfers.",
        "Hanoi, Ninh Binh, Ba Na Hills, Da Nang, Hoi An Ancient Town, and Ho Chi Minh City sightseeing.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "International flights and domestic flights (Hanoi → Da Nang → Ho Chi Minh City).",
        "Vietnam visa fees and travel insurance.",
        "Ba Na Hills cable car, Ninh Binh boat ride, Hoi An entrance tickets unless included, lunch/dinner, personal expenses, and tips.",
      ],
    },
  ],
});

/* ═══════════════════════════════════════════════════════════════════════════
   6. HANOI – HA LONG BAY PACKAGE (VIETNAM)
   ═══════════════════════════════════════════════════════════════════════════ */

export const HANOI_HALONG_PRICE_NOTES: string[] = [
  "Pickup & drop at Noi Bai International Airport, Hanoi (HAN) with 3-star standard hotels and Hanoi–Ha Long Bay–Hanoi transfers.",
  "Ha Long Bay overnight cruise/accommodation category and onboard meal inclusions are confirmed before booking.",
  "4N/5D and 5N/6D add a full-day Ninh Binh (Trang An / Tam Coc) excursion.",
  "International flights and Vietnam e-visa fees are excluded; 30% advance confirms booking.",
];

export const HANOI_HALONG_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "5-Star Luxury Ha Long Bay Overnight Cruise Upgrade",
    note: "Upgrade to a balcony-cabin luxury cruise with kayaking, Sung Sot Cave, and full onboard meals.",
  },
  {
    title: "Hanoi Water Puppet Show & Egg Coffee Walk",
    note: "Classic Hanoi Old Quarter evening experiences easily added to Day 1 or Day 4.",
  },
];

export const HANOI_HALONG_MODES: PackageMode[] = buildFourTierModes({
  idPrefix: "hanoi-halong",
  pickupDrop: "Noi Bai International Airport, Hanoi (HAN)",
  transportLabel: "Private / SIC Transfers & Cruise",
  terms: [
    "30% advance payment confirms booking; remaining balance before travel as scheduled.",
    "Ha Long Bay overnight accommodation, cruise itineraries, and onboard meals depend on the selected cruise category.",
    "Train Street access is subject to local restrictions; Ninh Binh boat charges depend on selected tour.",
    "Passport validity and Vietnam e-visa requirements must be checked before departure.",
  ],
  durations: [
    {
      nights: 3,
      days: 4,
      durationLabel: "3N / 4D",
      stayBreakdown: "2N Hanoi + 1N Ha Long Bay",
      mealsSummary: "Daily breakfast + Cruise meals per plan",
      summary: "Northern Vietnam classic: Hanoi Old Quarter, Hoan Kiem Lake, Train Street, and an overnight Ha Long Bay limestone-karst cruise.",
      highlights: ["Hanoi Old Quarter & Hoan Kiem Lake", "Temple of Literature & Train Street", "Overnight Ha Long Bay Cruise", "Limestone Karst Landscapes"],
      prices: { solo: 39999, couple: 27999, family: 23999, group: 21999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival in Hanoi",
          stops: ["Noi Bai Airport (HAN)", "Hoan Kiem Lake", "Hanoi Old Quarter"],
          overnight: "Hanoi",
          bullets: [
            "Arrive at Noi Bai International Airport, meet and transfer to the hotel.",
            "Check-in, leisure time, and explore Hoan Kiem Lake & Hanoi Old Quarter. Overnight in Hanoi.",
          ],
        },
        {
          day: 2,
          title: "Hanoi City Tour",
          stops: ["Ho Chi Minh Mausoleum", "One Pillar Pagoda", "Temple of Literature", "Train Street"],
          overnight: "Hanoi",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Ho Chi Minh Mausoleum (outside view), One Pillar Pagoda, Temple of Literature, and Train Street (subject to access).",
            "Evening free for shopping. Overnight in Hanoi.",
          ],
        },
        {
          day: 3,
          title: "Hanoi to Ha Long Bay",
          badge: "UNESCO Bay Cruise",
          stops: ["Ha Long Bay Cruise", "Limestone Islands"],
          overnight: "Ha Long Bay",
          bullets: [
            "Breakfast, check out, and transfer to Ha Long Bay.",
            "Enjoy a Ha Long Bay cruise exploring limestone islands and scenic seascapes (lunch onboard per cruise plan).",
            "Overnight stay in Ha Long Bay.",
          ],
        },
        {
          day: 4,
          title: "Departure",
          stops: ["Hanoi Airport (HAN) Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Hanoi Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "2 nights Hanoi hotel + 1 night Ha Long Bay accommodation.",
        "Daily breakfast.",
        "Airport pickup & drop and Hanoi–Ha Long Bay–Hanoi transfers.",
        "Hanoi city sightseeing and Ha Long Bay cruise (subject to selected cruise package).",
        "Basic travel assistance.",
      ],
      exclusions: [
        "International flights, Vietnam visa fees, and travel insurance.",
        "Lunch and dinner unless specified, personal expenses, optional activities, entrance fees, and tips.",
      ],
    },
    {
      nights: 4,
      days: 5,
      durationLabel: "4N / 5D",
      stayBreakdown: "3N Hanoi + 1N Ha Long Bay",
      mealsSummary: "Daily breakfast + Cruise meals per plan",
      upgradeBadge: "+ Ninh Binh (Trang An / Tam Coc)",
      summary: "Adds a full-day Ninh Binh countryside & river-cave excursion (Trang An or Tam Coc) alongside Hanoi and Ha Long Bay.",
      highlights: ["Hanoi Heritage & Train Street", "Full-Day Ninh Binh Excursion", "Overnight Ha Long Bay Cruise", "Private / SIC Transfers"],
      prices: { solo: 47999, couple: 32999, family: 27999, group: 25999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival in Hanoi",
          stops: ["Noi Bai Airport", "Hanoi Old Quarter"],
          overnight: "Hanoi",
          bullets: [
            "Arrive at Noi Bai Airport, transfer to hotel, check-in, and explore Hanoi Old Quarter. Overnight in Hanoi.",
          ],
        },
        {
          day: 2,
          title: "Hanoi City Tour",
          stops: ["Ho Chi Minh Mausoleum", "One Pillar Pagoda", "Temple of Literature", "Hoan Kiem Lake", "Train Street"],
          overnight: "Hanoi",
          bullets: [
            "Breakfast, visit Ho Chi Minh Mausoleum (outside view), One Pillar Pagoda, Temple of Literature, Hoan Kiem Lake, and Train Street.",
            "Evening free for shopping. Overnight in Hanoi.",
          ],
        },
        {
          day: 3,
          title: "Ninh Binh Excursion",
          badge: "Ha Long on Land",
          stops: ["Trang An / Tam Coc", "Ninh Binh Landscapes"],
          overnight: "Hanoi",
          bullets: [
            "Breakfast and full-day excursion to Ninh Binh visiting Trang An or Tam Coc.",
            "Return to Hanoi for overnight stay.",
          ],
        },
        {
          day: 4,
          title: "Hanoi to Ha Long Bay",
          stops: ["Ha Long Bay Cruise", "Limestone Islands"],
          overnight: "Ha Long Bay",
          bullets: [
            "Breakfast, check out, transfer to Ha Long Bay, and enjoy a scenic cruise through the limestone islands.",
            "Overnight stay in Ha Long Bay.",
          ],
        },
        {
          day: 5,
          title: "Departure",
          stops: ["Hanoi Airport (HAN) Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Hanoi Airport.",
          ],
        },
      ],
      inclusions: [
        "3 nights Hanoi hotel + 1 night Ha Long Bay accommodation.",
        "Daily breakfast.",
        "Airport pickup & drop and Hanoi–Ha Long Bay–Hanoi transfers.",
        "Hanoi city tour, Ninh Binh excursion, and Ha Long Bay cruise (subject to selected package).",
        "Basic travel assistance.",
      ],
      exclusions: [
        "International flights, Vietnam visa fees, and travel insurance.",
        "Lunch and dinner unless specified, optional activities, entrance fees, personal expenses, and tips.",
      ],
    },
    {
      nights: 5,
      days: 6,
      durationLabel: "5N / 6D",
      stayBreakdown: "4N Hanoi + 1N Ha Long Bay",
      mealsSummary: "Daily breakfast + Cruise meals per plan",
      upgradeBadge: "+ Hanoi Leisure & Street Food Day",
      summary: "Relaxed 6-day Northern Vietnam itinerary with Hanoi sightseeing, Ninh Binh, a free Hanoi exploration day, and Ha Long Bay.",
      highlights: ["4N Hanoi + 1N Ha Long Bay", "Ninh Binh (Trang An / Tam Coc)", "Free Day in Hanoi Old Quarter", "Ha Long Bay Cruise"],
      prices: { solo: 55999, couple: 37999, family: 31999, group: 28999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival in Hanoi",
          stops: ["Noi Bai Airport", "Hanoi Old Quarter"],
          overnight: "Hanoi",
          bullets: [
            "Arrive at Noi Bai Airport, transfer to hotel, check-in, leisure time, and explore Hanoi Old Quarter. Overnight in Hanoi.",
          ],
        },
        {
          day: 2,
          title: "Hanoi City Tour",
          stops: ["Ho Chi Minh Mausoleum", "One Pillar Pagoda", "Temple of Literature", "Train Street"],
          overnight: "Hanoi",
          bullets: [
            "Breakfast, Ho Chi Minh Mausoleum (outside view), One Pillar Pagoda, Temple of Literature, Hoan Kiem Lake, and Train Street. Overnight in Hanoi.",
          ],
        },
        {
          day: 3,
          title: "Ninh Binh Excursion",
          stops: ["Trang An / Tam Coc", "Scenic Countryside"],
          overnight: "Hanoi",
          bullets: [
            "Breakfast and full-day excursion to Ninh Binh visiting Trang An or Tam Coc. Return to Hanoi for overnight.",
          ],
        },
        {
          day: 4,
          title: "Hanoi Leisure & Local Exploration",
          stops: ["Old Quarter Shopping", "Optional Street Food Tour"],
          overnight: "Hanoi",
          bullets: [
            "Breakfast at the hotel and free day for shopping, cafés, and personal exploration.",
            "Optional local experiences can be arranged at additional cost. Overnight in Hanoi.",
          ],
        },
        {
          day: 5,
          title: "Hanoi to Ha Long Bay",
          stops: ["Ha Long Bay Cruise", "Limestone Islands"],
          overnight: "Ha Long Bay",
          bullets: [
            "Breakfast, check out, transfer to Ha Long Bay, and cruise among the limestone islands. Overnight in Ha Long Bay.",
          ],
        },
        {
          day: 6,
          title: "Departure",
          stops: ["Hanoi Airport (HAN) Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Hanoi Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "4 nights Hanoi hotel + 1 night Ha Long Bay accommodation.",
        "Daily breakfast.",
        "Airport pickup & drop and Hanoi–Ha Long Bay–Hanoi transfers.",
        "Hanoi city tour, Ninh Binh excursion, and Ha Long Bay cruise (subject to selected package).",
        "Basic travel assistance.",
      ],
      exclusions: [
        "International flights, Vietnam visa fees, and travel insurance.",
        "Lunch and dinner unless specified, optional activities, entrance fees, personal expenses, and tips.",
      ],
    },
  ],
});

/* ═══════════════════════════════════════════════════════════════════════════
   7. KUALA LUMPUR – LANGKAWI TOUR PACKAGE (MALAYSIA)
   ═══════════════════════════════════════════════════════════════════════════ */

export const KL_LANGKAWI_PRICE_NOTES: string[] = [
  "Starts in Kuala Lumpur (KUL) and ends in Langkawi (LGK) — city skyline + tropical island combo.",
  "International flights and the domestic Kuala Lumpur → Langkawi flight are excluded and can be arranged separately.",
  "4N/5D and 5N/6D include the Langkawi Island-Hopping Tour; Cable Car & Sky Bridge tickets are extra.",
  "30% advance payment initiates booking; final rate reconfirmed based on dates and availability.",
];

export const KL_LANGKAWI_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Langkawi SkyCab Cable Car & Sky Bridge",
    note: "Soar above Gunung Machinchang rainforest to Malaysia's curved pedestrian Sky Bridge (tickets extra).",
  },
  {
    title: "Mangrove Geopark Boat Safari & Sunset Cruise",
    note: "Explore Kilim Karst Geoforest Park or book a sunset dinner catamaran in Langkawi.",
  },
];

export const KL_LANGKAWI_MODES: PackageMode[] = buildFourTierModes({
  idPrefix: "kl-langkawi",
  pickupDrop: "Pickup: Kuala Lumpur (KUL) · Drop: Langkawi (LGK)",
  transportLabel: "Private / Shared Transfers",
  terms: [
    "Package rates are indicative and subject to hotel, transport, and service availability.",
    "A 30% advance payment is required to initiate booking; balance as per agreed schedule.",
    "International flights and Kuala Lumpur–Langkawi domestic flight are excluded unless bundled.",
    "Langkawi island-hopping, cable car, and Sky Bridge are subject to weather and sea conditions.",
    "Passport validity and Malaysia entry requirements (MDAC) must be verified before departure.",
  ],
  durations: [
    {
      nights: 3,
      days: 4,
      durationLabel: "3N / 4D",
      stayBreakdown: "2N Kuala Lumpur + 1N Langkawi",
      mealsSummary: "Daily breakfast",
      summary: "Petronas Twin Towers, Batu Caves & KL city culture paired with a breezy beachfront escape on Langkawi's Cenang Beach.",
      highlights: ["Petronas Twin Towers & KLCC Park", "Batu Caves & Central Market", "Bukit Bintang & Chinatown", "Langkawi Cenang Beach"],
      prices: { solo: 49999, couple: 31999, family: 25999, group: 22999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival at Kuala Lumpur – City Sightseeing",
          stops: ["KLIA Pickup", "Petronas Twin Towers", "KLCC Park", "Independence Square", "Bukit Bintang"],
          overnight: "Kuala Lumpur",
          bullets: [
            "Arrive at Kuala Lumpur International Airport, meet representative, and transfer to hotel.",
            "Visit Petronas Twin Towers (photo stop), KLCC Park, Independence Square, and Bukit Bintang. Overnight in KL.",
          ],
        },
        {
          day: 2,
          title: "Kuala Lumpur – Batu Caves – City Tour",
          stops: ["Batu Caves", "King's Palace", "National Monument", "Central Market", "Chinatown"],
          overnight: "Kuala Lumpur",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Batu Caves, King's Palace photo point, National Monument, Central Market, and Chinatown.",
            "Enjoy local market shopping and overnight stay at Kuala Lumpur.",
          ],
        },
        {
          day: 3,
          title: "Kuala Lumpur – Langkawi",
          stops: ["Flight to Langkawi", "Cenang Beach"],
          overnight: "Langkawi",
          bullets: [
            "Breakfast, check out, and transfer to KL Airport for flight to Langkawi (flight extra).",
            "Arrive at Langkawi Airport, transfer to hotel, visit Cenang Beach, and enjoy leisure time. Overnight in Langkawi.",
          ],
        },
        {
          day: 4,
          title: "Langkawi – Departure",
          stops: ["Langkawi Airport (LGK) Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Langkawi International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "3 nights accommodation in standard 3-star hotels (2N Kuala Lumpur + 1N Langkawi).",
        "Daily breakfast at the hotel.",
        "KL Airport pickup, KL city sightseeing, Batu Caves visit, and KL Airport transfer.",
        "Langkawi Airport pickup, drop, and local transfers as per itinerary.",
      ],
      exclusions: [
        "International flights and Kuala Lumpur–Langkawi domestic flight.",
        "Visa charges, travel insurance, lunch, and dinner.",
        "Langkawi island-hopping, Cable Car & Sky Bridge tickets, entry fees, and personal expenses.",
      ],
    },
    {
      nights: 4,
      days: 5,
      durationLabel: "4N / 5D",
      stayBreakdown: "2N Kuala Lumpur + 2N Langkawi",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Langkawi Island Hopping",
      summary: "Adds a second night in Langkawi with the classic Island-Hopping boat tour to Dayang Bunting (Pregnant Maiden Lake) & Beras Basah Island.",
      highlights: ["Petronas Towers & Batu Caves", "Cenang Beach", "Dayang Bunting & Pregnant Maiden Lake", "Beras Basah Island Hopping"],
      prices: { solo: 59999, couple: 37999, family: 29999, group: 26999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival at Kuala Lumpur – City Sightseeing",
          stops: ["KLIA Pickup", "Petronas Twin Towers", "KLCC Park", "Independence Square", "Bukit Bintang"],
          overnight: "Kuala Lumpur",
          bullets: [
            "Arrive at KLIA, transfer to hotel, visit Petronas Twin Towers (photo stop), KLCC Park, Independence Square, and Bukit Bintang. Overnight in KL.",
          ],
        },
        {
          day: 2,
          title: "Kuala Lumpur – Batu Caves – City Tour",
          stops: ["Batu Caves", "King's Palace", "National Monument", "Central Market", "Chinatown"],
          overnight: "Kuala Lumpur",
          bullets: [
            "Breakfast, visit Batu Caves, King's Palace, National Monument, Central Market, Chinatown, and shopping. Overnight in KL.",
          ],
        },
        {
          day: 3,
          title: "Kuala Lumpur – Langkawi",
          stops: ["Flight to Langkawi", "Cenang Beach"],
          overnight: "Langkawi",
          bullets: [
            "Breakfast, check out, flight to Langkawi (extra), transfer to hotel, and relax at Cenang Beach. Overnight in Langkawi.",
          ],
        },
        {
          day: 4,
          title: "Langkawi – Island Hopping & Sightseeing",
          badge: "Island Hopping Included",
          stops: ["Dayang Bunting Island", "Pregnant Maiden Lake", "Beras Basah Island"],
          overnight: "Langkawi",
          bullets: [
            "Breakfast at the hotel and proceed for Langkawi island-hopping tour.",
            "Visit Dayang Bunting Island, Pregnant Maiden Lake area, and Beras Basah Island for beach time.",
            "Return to hotel for overnight stay in Langkawi.",
          ],
        },
        {
          day: 5,
          title: "Langkawi – Departure",
          stops: ["Langkawi Airport (LGK) Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Langkawi International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "4 nights accommodation in standard 3-star hotels (2N Kuala Lumpur + 2N Langkawi).",
        "Daily breakfast at the hotel.",
        "KL Airport pickup, KL city sightseeing, Batu Caves visit, and KL Airport transfer.",
        "Langkawi Airport pickup, drop, local transfers, and Langkawi island-hopping tour.",
      ],
      exclusions: [
        "International flights and Kuala Lumpur–Langkawi domestic flight.",
        "Visa charges, travel insurance, lunch, and dinner.",
        "Langkawi Cable Car & Sky Bridge tickets, water sports, entry fees, and personal expenses.",
      ],
    },
    {
      nights: 5,
      days: 6,
      durationLabel: "5N / 6D",
      stayBreakdown: "2N Kuala Lumpur + 3N Langkawi",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Oriental Village, Sky Bridge & Seven Wells",
      summary: "Three relaxed nights in Langkawi adding Oriental Village, Langkawi Cable Car & Sky Bridge, and Seven Wells Waterfall.",
      highlights: ["2N Kuala Lumpur + 3N Langkawi", "Langkawi Island-Hopping Tour", "Oriental Village & Sky Bridge", "Seven Wells Waterfall & Cenang Beach"],
      prices: { solo: 69999, couple: 43999, family: 34999, group: 30999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival at Kuala Lumpur – City Sightseeing",
          stops: ["KLIA Pickup", "Petronas Twin Towers", "KLCC Park", "Bukit Bintang"],
          overnight: "Kuala Lumpur",
          bullets: [
            "Arrive at KLIA, transfer to hotel, visit Petronas Twin Towers (photo stop), KLCC Park, Independence Square, and Bukit Bintang. Overnight in KL.",
          ],
        },
        {
          day: 2,
          title: "Kuala Lumpur – Batu Caves – City Tour",
          stops: ["Batu Caves", "King's Palace", "National Monument", "Central Market", "Chinatown"],
          overnight: "Kuala Lumpur",
          bullets: [
            "Breakfast, visit Batu Caves, King's Palace, National Monument, Central Market, and Chinatown. Overnight in KL.",
          ],
        },
        {
          day: 3,
          title: "Kuala Lumpur – Langkawi",
          stops: ["Flight to Langkawi", "Cenang Beach"],
          overnight: "Langkawi",
          bullets: [
            "Breakfast, check out, flight to Langkawi (extra), hotel transfer, and visit Cenang Beach. Overnight in Langkawi.",
          ],
        },
        {
          day: 4,
          title: "Langkawi – Island Hopping",
          badge: "Island Hopping Included",
          stops: ["Dayang Bunting Island", "Pregnant Maiden Lake", "Beras Basah Island"],
          overnight: "Langkawi",
          bullets: [
            "Breakfast and Langkawi island-hopping tour covering Dayang Bunting Island, Pregnant Maiden Lake, and Beras Basah Island. Overnight in Langkawi.",
          ],
        },
        {
          day: 5,
          title: "Langkawi – Cable Car & Sky Bridge",
          stops: ["Oriental Village", "Langkawi Cable Car", "Sky Bridge", "Seven Wells Waterfall", "Cenang Beach"],
          overnight: "Langkawi",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Oriental Village, enjoy Langkawi Cable Car & Sky Bridge (tickets extra), and visit Seven Wells Waterfall.",
            "Evening leisure at Cenang Beach. Overnight in Langkawi.",
          ],
        },
        {
          day: 6,
          title: "Langkawi – Departure",
          stops: ["Langkawi Airport (LGK) Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer to Langkawi International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "5 nights accommodation in standard 3-star hotels (2N Kuala Lumpur + 3N Langkawi).",
        "Daily breakfast at the hotel.",
        "KL Airport pickup, KL city sightseeing, Batu Caves visit, and KL Airport transfer.",
        "Langkawi Airport pickup, drop, local transfers, and Langkawi island-hopping tour.",
      ],
      exclusions: [
        "International flights and Kuala Lumpur–Langkawi domestic flight.",
        "Visa charges, travel insurance, lunch, and dinner.",
        "Langkawi Cable Car & Sky Bridge tickets, water sports, entry fees, and personal expenses.",
      ],
    },
  ],
});

/* ═══════════════════════════════════════════════════════════════════════════
   8. SINGAPORE – MALAYSIA TOUR PACKAGE (2-COUNTRY COMBO)
   ═══════════════════════════════════════════════════════════════════════════ */

export const SINGAPORE_MALAYSIA_PRICE_NOTES: string[] = [
  "Two-country combo: arrives at Singapore Changi Airport (SIN) and departs from Kuala Lumpur International Airport (KUL).",
  "Singapore to Kuala Lumpur cross-border transfer is arranged by comfortable coach (travellers complete border immigration).",
  "Universal Studios Singapore, Wings of Time, Gardens by the Bay conservatories, Genting Skyway cable car, and Petronas deck tickets are extra.",
  "30% advance payment initiates booking; international flights and visa charges are excluded.",
];

export const SINGAPORE_MALAYSIA_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Universal Studios Singapore & Wings of Time Bundle",
    note: "Add USS day passes, Gardens by the Bay Cloud Forest/Flower Dome, and Night Safari to your quote.",
  },
  {
    title: "Genting SkyWorlds & Petronas Twin Towers Deck",
    note: "Pre-book Genting Skyway cable car and Petronas observation deck slots.",
  },
];

export const SINGAPORE_MALAYSIA_MODES: PackageMode[] = buildFourTierModes({
  idPrefix: "singapore-malaysia",
  pickupDrop: "Pickup: Singapore Changi (SIN) · Drop: Kuala Lumpur (KUL)",
  transportLabel: "Private / Shared Transfers + Cross-Border Coach",
  terms: [
    "Package rates are indicative and subject to hotel, transport, and service availability.",
    "A 30% advance payment is required to initiate booking; balance as per agreed schedule.",
    "Singapore to Kuala Lumpur transfer is planned by coach; travellers complete border immigration formalities.",
    "Major attraction entry tickets (USS, Gardens by the Bay conservatories, Genting cable car) are excluded and can be added.",
    "Passport validity and both Singapore & Malaysia visa/entry requirements must be verified before departure.",
  ],
  durations: [
    {
      nights: 4,
      days: 5,
      durationLabel: "4N / 5D",
      stayBreakdown: "2N Singapore + 2N Kuala Lumpur",
      mealsSummary: "Daily breakfast",
      summary: "Two iconic Southeast Asian hubs in 5 days: Marina Bay, Sentosa Island, cross-border coach to KL, Batu Caves, Genting Highlands, and Petronas Towers.",
      highlights: ["Merlion Park & Marina Bay", "Sentosa Island & Optional USS", "Cross-Border Coach to Kuala Lumpur", "Batu Caves, Genting & Petronas Towers"],
      prices: { solo: 85999, couple: 59999, family: 49999, group: 45999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival at Singapore – City Tour",
          stops: ["Changi Airport (SIN)", "Merlion Park", "Marina Bay", "Gardens by the Bay", "Chinatown"],
          overnight: "Singapore",
          bullets: [
            "Arrive at Singapore Changi Airport, meet representative, and transfer to hotel.",
            "Visit Merlion Park, Marina Bay, Gardens by the Bay outdoor areas, and Chinatown (subject to time). Overnight in Singapore.",
          ],
        },
        {
          day: 2,
          title: "Singapore – Sentosa Island",
          badge: "Island Fun",
          stops: ["Sentosa Island", "Universal Studios (Optional)", "Wings of Time (Optional)"],
          overnight: "Singapore",
          bullets: [
            "Breakfast at the hotel and proceed to Sentosa Island.",
            "Enjoy Sentosa sightseeing, optional Universal Studios Singapore, and optional Wings of Time show (tickets extra).",
            "Return to hotel for overnight stay in Singapore.",
          ],
        },
        {
          day: 3,
          title: "Singapore – Kuala Lumpur",
          stops: ["Cross-Border Coach", "Border Immigration", "Bukit Bintang"],
          overnight: "Kuala Lumpur",
          bullets: [
            "Breakfast, check out, and proceed to Kuala Lumpur by coach completing border immigration.",
            "Arrive in Kuala Lumpur, check in to hotel, and explore Bukit Bintang shopping areas. Overnight in KL.",
          ],
        },
        {
          day: 4,
          title: "Kuala Lumpur – Genting Highlands",
          stops: ["Batu Caves", "Genting Skyway", "Genting Highlands"],
          overnight: "Kuala Lumpur",
          bullets: [
            "Breakfast at the hotel and drive towards Genting Highlands via Batu Caves.",
            "Optional Genting Skyway cable car ride (ticket extra), explore Genting entertainment & shopping areas, and return to KL.",
          ],
        },
        {
          day: 5,
          title: "Kuala Lumpur – Departure",
          stops: ["Petronas Twin Towers", "Independence Square", "King's Palace", "KLIA Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, photo stops at Petronas Twin Towers, Independence Square, and King's Palace.",
            "Transfer to Kuala Lumpur International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "4 nights accommodation in standard 3-star hotels (2N Singapore + 2N Kuala Lumpur).",
        "Daily breakfast at the hotel.",
        "Singapore Airport pickup, Singapore city sightseeing, and Singapore–KL coach transfer.",
        "Kuala Lumpur sightseeing, Genting Highlands excursion, and KL Airport drop.",
      ],
      exclusions: [
        "International flights, visa charges, travel insurance, lunch, and dinner.",
        "Universal Studios Singapore, Sentosa attractions, Wings of Time, Gardens by the Bay conservatories, Genting cable car, and Petronas deck tickets.",
        "Personal expenses and additional transfers/sightseeing not mentioned.",
      ],
    },
    {
      nights: 5,
      days: 6,
      durationLabel: "5N / 6D",
      stayBreakdown: "3N Singapore + 2N Kuala Lumpur",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Full Singapore City Day",
      summary: "Adds a third night in Singapore to explore Chinatown, Little India, Singapore Flyer area, Orchard Road, and Gardens by the Bay.",
      highlights: ["3N Singapore + 2N Kuala Lumpur", "Sentosa Island & Marina Bay", "Orchard Road, Little India & Chinatown", "Batu Caves & Genting Highlands"],
      prices: { solo: 99999, couple: 69999, family: 57999, group: 52999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival at Singapore – City Tour",
          stops: ["Changi Airport (SIN)", "Merlion Park", "Marina Bay", "Gardens by the Bay"],
          overnight: "Singapore",
          bullets: [
            "Arrive at Changi Airport, hotel transfer, visit Merlion Park, Marina Bay, and Gardens by the Bay outdoor areas. Overnight in Singapore.",
          ],
        },
        {
          day: 2,
          title: "Singapore – Sentosa Island",
          stops: ["Sentosa Island", "Universal Studios (Optional)", "Wings of Time (Optional)"],
          overnight: "Singapore",
          bullets: [
            "Breakfast and Sentosa Island sightseeing with optional Universal Studios Singapore and Wings of Time show (tickets extra). Overnight in Singapore.",
          ],
        },
        {
          day: 3,
          title: "Singapore – City Exploration",
          stops: ["Chinatown", "Little India", "Singapore Flyer Area", "Orchard Road", "Gardens by the Bay"],
          overnight: "Singapore",
          bullets: [
            "Breakfast at the hotel.",
            "Explore Chinatown, Little India, Singapore Flyer area, Orchard Road, and optional Gardens by the Bay conservatories (tickets extra).",
            "Overnight stay in Singapore.",
          ],
        },
        {
          day: 4,
          title: "Singapore – Kuala Lumpur",
          stops: ["Cross-Border Coach", "Bukit Bintang"],
          overnight: "Kuala Lumpur",
          bullets: [
            "Breakfast, check out, coach transfer to Kuala Lumpur via border immigration, check in, and explore Bukit Bintang. Overnight in KL.",
          ],
        },
        {
          day: 5,
          title: "Kuala Lumpur – Genting Highlands",
          stops: ["Batu Caves", "Genting Skyway", "Genting Highlands"],
          overnight: "Kuala Lumpur",
          bullets: [
            "Breakfast, visit Batu Caves, proceed to Genting Highlands (cable car extra), enjoy leisure time, and return to KL.",
          ],
        },
        {
          day: 6,
          title: "Kuala Lumpur – Departure",
          stops: ["Petronas Twin Towers", "Independence Square", "King's Palace", "KLIA Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, photo stops at Petronas Twin Towers, Independence Square, King's Palace, and local shopping before KLIA drop.",
          ],
        },
      ],
      inclusions: [
        "5 nights accommodation in standard 3-star hotels (3N Singapore + 2N Kuala Lumpur).",
        "Daily breakfast at the hotel.",
        "Singapore Airport pickup, Singapore city sightseeing, Sentosa Island transfers, and Singapore–KL coach transfer.",
        "Kuala Lumpur city sightseeing, Genting Highlands excursion, and KL Airport drop.",
      ],
      exclusions: [
        "International flights, visa charges, travel insurance, lunch, and dinner.",
        "Universal Studios Singapore, Sentosa attractions, Wings of Time, Gardens by the Bay conservatories, Genting cable car, and Petronas deck tickets.",
        "Personal expenses and additional transfers/sightseeing not mentioned.",
      ],
    },
    {
      nights: 6,
      days: 7,
      durationLabel: "6N / 7D",
      stayBreakdown: "3N Singapore + 2N Kuala Lumpur + 1N Genting Highlands",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Overnight at Genting Highlands",
      summary: "Grand 7-day 2-country combo adding an overnight highland stay right at Genting Highlands plus a dedicated Kuala Lumpur city tour day.",
      highlights: ["3N Singapore + 2N KL + 1N Genting", "Sentosa, Orchard Road & Marina Bay", "Full KL City Tour & National Mosque", "Overnight Genting Highlands Stay"],
      prices: { solo: 115999, couple: 79999, family: 65999, group: 59999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival at Singapore – City Tour",
          stops: ["Changi Airport (SIN)", "Merlion Park", "Marina Bay", "Gardens by the Bay"],
          overnight: "Singapore",
          bullets: [
            "Arrive at Changi Airport, hotel transfer, visit Merlion Park, Marina Bay, and Gardens by the Bay outdoor areas. Overnight in Singapore.",
          ],
        },
        {
          day: 2,
          title: "Singapore – Sentosa Island",
          stops: ["Sentosa Island", "Universal Studios (Optional)", "Wings of Time (Optional)"],
          overnight: "Singapore",
          bullets: [
            "Breakfast and Sentosa Island sightseeing with optional USS and Wings of Time show (tickets extra). Overnight in Singapore.",
          ],
        },
        {
          day: 3,
          title: "Singapore – City Exploration",
          stops: ["Chinatown", "Little India", "Singapore Flyer Area", "Orchard Road", "Gardens by the Bay"],
          overnight: "Singapore",
          bullets: [
            "Breakfast, explore Chinatown, Little India, Singapore Flyer area, Orchard Road, and optional Gardens by the Bay conservatories. Overnight in Singapore.",
          ],
        },
        {
          day: 4,
          title: "Singapore – Kuala Lumpur",
          stops: ["Cross-Border Coach", "Bukit Bintang"],
          overnight: "Kuala Lumpur",
          bullets: [
            "Breakfast, check out, coach transfer to Kuala Lumpur, hotel check-in, and explore Bukit Bintang. Overnight in KL.",
          ],
        },
        {
          day: 5,
          title: "Kuala Lumpur City Tour",
          stops: ["Petronas Twin Towers", "Independence Square", "King's Palace", "National Mosque"],
          overnight: "Kuala Lumpur",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Petronas Twin Towers photo stop, Independence Square, King's Palace, National Mosque (outside view), and shopping areas. Overnight in KL.",
          ],
        },
        {
          day: 6,
          title: "Kuala Lumpur – Batu Caves – Genting Highlands",
          badge: "Mountain Stay",
          stops: ["Batu Caves", "Genting Skyway", "Genting Highlands"],
          overnight: "Genting Highlands",
          bullets: [
            "Breakfast, check out from KL hotel, visit Batu Caves, and proceed to Genting Highlands.",
            "Optional Genting Skyway cable car ride (extra), enjoy Genting shopping & entertainment, and overnight stay at Genting Highlands.",
          ],
        },
        {
          day: 7,
          title: "Genting Highlands – Kuala Lumpur Airport",
          stops: ["KLIA Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast, check out, and transfer from Genting Highlands to Kuala Lumpur International Airport for departure.",
          ],
        },
      ],
      inclusions: [
        "6 nights accommodation in standard 3-star hotels (3N Singapore + 2N Kuala Lumpur + 1N Genting Highlands).",
        "Daily breakfast at the hotel.",
        "Singapore Airport pickup, Singapore city & Sentosa sightseeing, and Singapore–KL coach transfer.",
        "Kuala Lumpur city sightseeing, Batu Caves visit, Genting Highlands stay & excursion, and KL Airport drop.",
      ],
      exclusions: [
        "International flights, visa charges, travel insurance, lunch, and dinner.",
        "Universal Studios Singapore, Sentosa attractions, Wings of Time, Gardens by the Bay conservatories, Genting cable car, and Petronas deck tickets.",
        "Personal expenses and additional transfers/sightseeing not mentioned.",
      ],
    },
  ],
});
