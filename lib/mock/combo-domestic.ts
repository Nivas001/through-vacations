import { buildFourTierModes } from "./combo-helpers";
import type { PackageMode } from "../types";

/**
 * Verified client package details from Through Vacations Google Drive (Combo Package / Domestic):
 * 1. Shillong – Cherrapunji – Dawki (Meghalaya) — 2N/3D, 3N/4D, 4N/5D
 * 2. Kodaikanal – Munnar (Tamil Nadu & Kerala) — 2N/3D, 3N/4D, 4N/5D
 * 3. Munnar – Alleppey (Kerala) — 2N/3D, 3N/4D, 4N/5D
 * 4. Thekkady (Kerala) — 2N/3D, 3N/4D, 4N/5D (single domestic package matching Drive doc)
 * 5. Mysore – Coorg (Karnataka) — 1N/2D, 2N/3D, 3N/4D, 4N/5D
 * 6. Rishikesh – Mussoorie – Dehradun (Uttarakhand) — 2N/3D, 3N/4D, 4N/5D
 */

/* ═══════════════════════════════════════════════════════════════════════════
   1. SHILLONG – CHERRAPUNJI – DAWKI (MEGHALAYA)
   ═══════════════════════════════════════════════════════════════════════════ */

export const SHILLONG_DAWKI_PRICE_NOTES: string[] = [
  "Shillong is the main pickup and drop point; Guwahati Airport transfers can be added at additional cost.",
  "Rates are indicative starting prices per person based on standard hotels and private vehicle transfers.",
  "Dawki Umngot River boat rides, water activities, Living Root Bridge fees, and entry tickets are excluded.",
  "Double Decker Living Root Bridge at Nongriat requires a separate trekking day and is not part of standard itineraries.",
  "30% advance payment confirms booking; final rate is reconfirmed based on travel dates and availability.",
];

export const SHILLONG_DAWKI_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Dawki Umngot River Boating & Kayaking",
    note: "Glide over crystal-clear river waters at Dawki (payable directly, subject to river conditions).",
  },
  {
    title: "Guwahati Airport Transfer Add-On",
    note: "Private cab pickup/drop from Guwahati Airport or Railway Station can be added to any option.",
  },
];

export const SHILLONG_DAWKI_MODES: PackageMode[] = buildFourTierModes({
  idPrefix: "shillong-dawki",
  pickupDrop: "Shillong Airport / Railway Station / Hotel",
  transportLabel: "Private Vehicle",
  terms: [
    "Package rates are indicative and subject to hotel and vehicle availability.",
    "A 30% advance payment is required to confirm the booking; balance as per agreed schedule.",
    "Sightseeing is subject to weather, road conditions, local permissions, and accessibility.",
    "Dawki boat rides are subject to river conditions and local operator availability.",
    "During heavy rainfall, certain waterfalls, caves, and viewpoints may be inaccessible.",
    "Child rates, extra-bed charges, and Guwahati Airport transfers are quoted separately.",
  ],
  durations: [
    {
      nights: 2,
      days: 3,
      durationLabel: "2N / 3D",
      stayBreakdown: "1N Shillong + 1N Cherrapunji",
      mealsSummary: "Daily breakfast",
      summary: "Shillong lakes & falls, Cherrapunji caves & Nohkalikai Falls, plus the crystal-clear Umngot River in Dawki.",
      highlights: ["Umiam Lake & Elephant Falls", "Nohkalikai Falls & Mawsmai Cave", "Umngot River, Dawki"],
      prices: { solo: 34999, couple: 21999, family: 16499, group: 14499 },
      itinerary: [
        {
          day: 1,
          title: "Arrival at Shillong – Local Sightseeing",
          stops: ["Umiam Lake", "Elephant Falls", "Shillong Peak", "Ward's Lake", "Police Bazaar"],
          overnight: "Shillong",
          bullets: [
            "Pickup from Shillong Airport / Railway Station / Hotel.",
            "Visit Umiam Lake and explore Elephant Falls.",
            "Visit Shillong Peak (subject to permission and weather conditions).",
            "Visit Ward's Lake and explore Police Bazaar.",
            "Overnight stay at Shillong.",
          ],
        },
        {
          day: 2,
          title: "Shillong – Cherrapunji – Dawki – Cherrapunji",
          badge: "Waterfalls & River",
          stops: ["Mawkdok Dympep Valley", "Nohkalikai Falls", "Seven Sisters Falls", "Mawsmai Cave", "Umngot River"],
          overnight: "Cherrapunji",
          bullets: [
            "Breakfast at the hotel and proceed towards Cherrapunji.",
            "Visit Mawkdok Dympep Valley View Point and explore Nohkalikai Falls.",
            "Visit Seven Sisters Falls (seasonal visibility), Mawsmai Cave, and Eco Park.",
            "Proceed towards Dawki and visit the crystal-clear Umngot River (optional boat ride at extra cost).",
            "Return to Cherrapunji for overnight stay.",
          ],
        },
        {
          day: 3,
          title: "Cherrapunji – Shillong Departure",
          stops: ["Scenic Viewpoints", "Shillong Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast at the hotel and visit nearby viewpoints subject to available time.",
            "Proceed towards Shillong and drop at Shillong Airport / Railway Station.",
          ],
        },
      ],
      inclusions: [
        "2 nights accommodation in standard hotels (1N Shillong + 1N Cherrapunji).",
        "Daily breakfast at the hotel.",
        "Private vehicle for transfers and sightseeing as per itinerary.",
        "Shillong, Cherrapunji, and Dawki sightseeing.",
        "Pickup and drop at Shillong with driver allowance, fuel, and parking charges.",
      ],
      exclusions: [
        "Flight and train tickets.",
        "Lunch and dinner.",
        "Dawki boat ride and water activities.",
        "Entry fees, activity charges, and guide charges.",
        "Personal expenses and any additional sightseeing not mentioned.",
      ],
    },
    {
      nights: 3,
      days: 4,
      durationLabel: "3N / 4D",
      stayBreakdown: "2N Shillong + 1N Cherrapunji",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Mawlynnong & Root Bridge",
      summary: "Adds Dainthlen Falls, Mawlynnong Cleanest Village, India–Bangladesh border viewpoint, and Riwai Living Root Bridge.",
      highlights: ["Umiam Lake & Police Bazaar", "Cherrapunji Waterfalls & Caves", "Dawki Umngot River", "Mawlynnong & Living Root Bridge"],
      prices: { solo: 42999, couple: 25999, family: 19499, group: 16999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival at Shillong – Local Sightseeing",
          stops: ["Umiam Lake", "Elephant Falls", "Shillong Peak", "Ward's Lake", "Police Bazaar"],
          overnight: "Shillong",
          bullets: [
            "Pickup from Shillong Airport / Railway Station.",
            "Visit Umiam Lake, Elephant Falls, and Shillong Peak (subject to permission and weather).",
            "Visit Ward's Lake and explore Police Bazaar. Overnight stay at Shillong.",
          ],
        },
        {
          day: 2,
          title: "Shillong – Cherrapunji Sightseeing",
          stops: ["Mawkdok Dympep Valley", "Nohkalikai Falls", "Seven Sisters Falls", "Mawsmai Cave", "Dainthlen Falls"],
          overnight: "Cherrapunji",
          bullets: [
            "Breakfast at the hotel and drive to Cherrapunji.",
            "Visit Mawkdok Dympep Valley View Point, Nohkalikai Falls, and Seven Sisters Falls (seasonal).",
            "Explore Mawsmai Cave, Eco Park, and Dainthlen Falls (subject to accessibility).",
            "Overnight stay at Cherrapunji.",
          ],
        },
        {
          day: 3,
          title: "Cherrapunji – Dawki – Mawlynnong – Shillong",
          badge: "Cleanest Village",
          stops: ["Umngot River", "Indo-Bangladesh Border", "Mawlynnong Village", "Riwai Living Root Bridge"],
          overnight: "Shillong",
          bullets: [
            "Breakfast at the hotel and proceed towards Dawki.",
            "Visit the Umngot River (optional boat ride at extra cost) and India–Bangladesh border viewpoint.",
            "Proceed to Mawlynnong Village and explore the Riwai Living Root Bridge (subject to time & access).",
            "Return to Shillong for overnight stay.",
          ],
        },
        {
          day: 4,
          title: "Shillong – Departure",
          stops: ["Local Markets", "Shillong Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast at the hotel and free time for shopping or local exploration.",
            "Drop at Shillong Airport / Railway Station.",
          ],
        },
      ],
      inclusions: [
        "3 nights accommodation in standard hotels (2N Shillong + 1N Cherrapunji).",
        "Daily breakfast at the hotel.",
        "Private vehicle for transfers and sightseeing as per itinerary.",
        "Shillong, Cherrapunji, Dawki, and Mawlynnong sightseeing.",
        "Pickup and drop at Shillong with driver allowance, fuel, and parking charges.",
      ],
      exclusions: [
        "Flight and train tickets.",
        "Lunch and dinner.",
        "Dawki boat ride, water activities, and Living Root Bridge local charges.",
        "Entry fees, activity charges, and guide charges.",
        "Personal expenses and any additional sightseeing not mentioned.",
      ],
    },
    {
      nights: 4,
      days: 5,
      durationLabel: "4N / 5D",
      stayBreakdown: "2N Shillong + 2N Cherrapunji",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Arwah Cave & Thangkharang Park",
      summary: "Two relaxed nights in Cherrapunji to cover Arwah Cave, Nohsngithiang Viewpoint, Thangkharang Park, Dawki, and Mawlynnong.",
      highlights: ["2N Cherrapunji + 2N Shillong", "Arwah Cave & Thangkharang Park", "Dawki Umngot River", "Mawlynnong & Living Root Bridge"],
      prices: { solo: 52999, couple: 31999, family: 23999, group: 20999 },
      itinerary: [
        {
          day: 1,
          title: "Arrival at Shillong – Local Sightseeing",
          stops: ["Umiam Lake", "Elephant Falls", "Shillong Peak", "Ward's Lake", "Police Bazaar"],
          overnight: "Shillong",
          bullets: [
            "Pickup from Shillong Airport / Railway Station.",
            "Visit Umiam Lake, Elephant Falls, and Shillong Peak (subject to permission and weather).",
            "Visit Ward's Lake and explore Police Bazaar. Overnight stay at Shillong.",
          ],
        },
        {
          day: 2,
          title: "Shillong – Cherrapunji Sightseeing",
          stops: ["Mawkdok Dympep Valley", "Nohkalikai Falls", "Seven Sisters Falls", "Mawsmai Cave", "Eco Park"],
          overnight: "Cherrapunji",
          bullets: [
            "Breakfast at the hotel and drive to Cherrapunji.",
            "Visit Mawkdok Dympep Valley View Point, Nohkalikai Falls, and Seven Sisters Falls (seasonal).",
            "Explore Mawsmai Cave and Eco Park. Overnight stay at Cherrapunji.",
          ],
        },
        {
          day: 3,
          title: "Cherrapunji – Local Sightseeing",
          badge: "Deep Exploration",
          stops: ["Dainthlen Falls", "Arwah Cave", "Nohsngithiang Viewpoint", "Thangkharang Park"],
          overnight: "Cherrapunji",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Dainthlen Falls and explore Arwah Cave.",
            "Visit Nohsngithiang Falls viewpoint and Thangkharang Park.",
            "Explore nearby viewpoints depending on weather and accessibility. Overnight stay at Cherrapunji.",
          ],
        },
        {
          day: 4,
          title: "Cherrapunji – Dawki – Mawlynnong – Shillong",
          stops: ["Umngot River", "Indo-Bangladesh Border", "Mawlynnong Village", "Riwai Living Root Bridge"],
          overnight: "Shillong",
          bullets: [
            "Breakfast at the hotel and proceed towards Dawki.",
            "Visit the Umngot River (optional boat ride at extra cost) and India–Bangladesh border viewpoint.",
            "Proceed to Mawlynnong Village and visit Riwai Living Root Bridge.",
            "Return to Shillong for overnight stay.",
          ],
        },
        {
          day: 5,
          title: "Shillong – Departure",
          stops: ["Police Bazaar", "Shillong Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast at the hotel and free time for shopping depending on departure schedule.",
            "Drop at Shillong Airport / Railway Station.",
          ],
        },
      ],
      inclusions: [
        "4 nights accommodation in standard hotels (2N Shillong + 2N Cherrapunji).",
        "Daily breakfast at the hotel.",
        "Private vehicle for transfers and sightseeing as per itinerary.",
        "Shillong, Cherrapunji, Dawki, and Mawlynnong sightseeing.",
        "Pickup and drop at Shillong with driver allowance, fuel, and parking charges.",
      ],
      exclusions: [
        "Flight and train tickets.",
        "Lunch and dinner.",
        "Dawki boat ride, water activities, and Living Root Bridge local charges.",
        "Entry fees, activity charges, and guide charges.",
        "Personal expenses and any additional sightseeing not mentioned.",
      ],
    },
  ],
});

/* ═══════════════════════════════════════════════════════════════════════════
   2. KODAIKANAL – MUNNAR TOUR PACKAGE (THENI PICKUP & DROP)
   ═══════════════════════════════════════════════════════════════════════════ */

export const KODAIKANAL_MUNNAR_PRICE_NOTES: string[] = [
  "Pickup & drop from Theni Bus Stand / Railway Station / Hotel by private vehicle.",
  "Rates are indicative per-person selling prices based on standard accommodation and private transport.",
  "Eravikulam National Park entry tickets, boating, and attraction entry fees are excluded unless mentioned.",
  "Inter-hill travel between Munnar and Kodaikanal follows permitted and operational road routes.",
  "Peak season, weekends, and festival dates may attract additional charges.",
];

export const KODAIKANAL_MUNNAR_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Kodaikanal Lake Boating & Cycling",
    note: "Rowboat, pedal boat, or lakeside cycling around Kodaikanal's star-shaped lake (payable directly).",
  },
  {
    title: "Eravikulam National Park Safari",
    note: "Pre-book park entry tickets early during peak months to spot the Nilgiri Tahr.",
  },
];

export const KODAIKANAL_MUNNAR_MODES: PackageMode[] = buildFourTierModes({
  idPrefix: "kodaikanal-munnar",
  pickupDrop: "Theni Bus Stand / Railway Station / Hotel",
  transportLabel: "Private Vehicle",
  terms: [
    "All prices are per person based on standard accommodation and private transportation.",
    "Final pricing depends on travel dates, hotel category, and number of passengers.",
    "Sightseeing is subject to weather conditions, road conditions, and local restrictions.",
    "Eravikulam National Park is subject to availability and operating schedules.",
    "Travel between Munnar and Kodaikanal is arranged via permitted and operational road routes.",
    "Peak season, weekends, holidays, and festival dates may attract additional charges.",
  ],
  durations: [
    {
      nights: 2,
      days: 3,
      durationLabel: "2N / 3D",
      stayBreakdown: "1N Munnar + 1N Kodaikanal",
      mealsSummary: "Daily breakfast",
      summary: "Crisp twin-hill escape from Theni covering Munnar's tea estates & dams plus Kodaikanal's lake, Coaker's Walk & Pillar Rocks.",
      highlights: ["Mattupetty Dam & Echo Point", "Kundala Lake & Tea Plantations", "Coaker's Walk & Kodaikanal Lake", "Pillar Rocks & Pine Forest"],
      prices: { solo: 24999, couple: 14999, family: 10999, group: 9499 },
      itinerary: [
        {
          day: 1,
          title: "Theni to Munnar",
          stops: ["Theni Pickup", "Scenic Waterfalls", "Mattupetty Dam", "Echo Point"],
          overnight: "Munnar",
          bullets: [
            "Pickup from Theni and proceed towards Munnar along scenic mountain roads.",
            "Visit viewpoints and waterfalls along the route subject to time availability.",
            "Visit Mattupetty Dam and Echo Point.",
            "Check in to the hotel for overnight stay in Munnar.",
          ],
        },
        {
          day: 2,
          title: "Munnar to Kodaikanal",
          stops: ["Tea Plantations", "Kundala Lake", "Kodaikanal Hill Drive"],
          overnight: "Kodaikanal",
          bullets: [
            "Breakfast at the hotel, visit tea plantations and Kundala Lake.",
            "Check out and proceed towards Kodaikanal via the scenic hill road.",
            "Arrive at Kodaikanal, check in to the hotel, and overnight stay.",
          ],
        },
        {
          day: 3,
          title: "Kodaikanal Sightseeing & Theni Drop",
          stops: ["Coaker's Walk", "Bryant Park", "Kodaikanal Lake", "Pillar Rocks", "Pine Forest"],
          overnight: "Departure",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Coaker's Walk, Bryant Park, Kodaikanal Lake, Pillar Rocks, and Pine Forest.",
            "Proceed towards Theni and drop at your preferred point.",
          ],
        },
      ],
      inclusions: [
        "1 night accommodation in Munnar + 1 night accommodation in Kodaikanal.",
        "Daily breakfast.",
        "Private vehicle for Theni pickup, drop, sightseeing, and inter-destination transfers.",
        "Driver allowance, fuel, toll, and parking.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "Lunch and dinner.",
        "Entry tickets, boating charges, and adventure activities.",
        "Guide charges and personal expenses.",
        "Early check-in / late checkout and additional sightseeing not mentioned.",
      ],
    },
    {
      nights: 3,
      days: 4,
      durationLabel: "3N / 4D",
      stayBreakdown: "2N Munnar + 1N Kodaikanal",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Eravikulam & Guna Caves",
      summary: "Full sightseeing day in Munnar (Eravikulam National Park & Tea Museum) plus Kodaikanal's Guna Caves and Moir Point.",
      highlights: ["Eravikulam National Park & Tea Museum", "Mattupetty Dam & Kundala Lake", "Kodaikanal Lake & Coaker's Walk", "Guna Caves & Moir Point"],
      prices: { solo: 31999, couple: 18999, family: 14499, group: 12499 },
      itinerary: [
        {
          day: 1,
          title: "Theni to Munnar",
          stops: ["Theni Pickup", "Mountain Viewpoints", "Munnar Arrival"],
          overnight: "Munnar",
          bullets: [
            "Pickup from Theni and drive to Munnar enjoying mountain views and en-route waterfalls.",
            "Check in to the hotel, evening at leisure, and overnight stay in Munnar.",
          ],
        },
        {
          day: 2,
          title: "Munnar Local Sightseeing",
          badge: "Full Hill Day",
          stops: ["Eravikulam National Park", "Mattupetty Dam", "Echo Point", "Kundala Lake", "Tea Museum"],
          overnight: "Munnar",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Eravikulam National Park (subject to availability), Mattupetty Dam, Echo Point, and Kundala Lake.",
            "Visit Tea Museum (subject to operating schedule) and enjoy tea plantation sightseeing.",
            "Return to the hotel for overnight stay in Munnar.",
          ],
        },
        {
          day: 3,
          title: "Munnar to Kodaikanal",
          stops: ["Scenic Hill Drive", "Kodaikanal Lake", "Bryant Park", "Coaker's Walk"],
          overnight: "Kodaikanal",
          bullets: [
            "Breakfast and check out from Munnar hotel.",
            "Drive through the scenic mountain route to Kodaikanal.",
            "Visit Kodaikanal Lake, Bryant Park, and enjoy an evening stroll at Coaker's Walk.",
            "Check in and overnight stay in Kodaikanal.",
          ],
        },
        {
          day: 4,
          title: "Kodaikanal Sightseeing & Theni Drop",
          stops: ["Pillar Rocks", "Pine Forest", "Guna Caves", "Moir Point", "Theni Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Pillar Rocks, Pine Forest, Guna Caves (subject to access), and Moir Point.",
            "Proceed towards Theni and drop at your point.",
          ],
        },
      ],
      inclusions: [
        "2 nights accommodation in Munnar + 1 night accommodation in Kodaikanal.",
        "Daily breakfast.",
        "Private vehicle for Theni pickup, drop, Munnar–Kodaikanal transfer, and sightseeing.",
        "Driver allowance, fuel, toll, and parking.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "Lunch and dinner, flight and train tickets.",
        "Entry tickets, boating charges, and Eravikulam National Park entry tickets.",
        "Optional activities, adventure charges, guide charges, and personal expenses.",
        "Early check-in / late checkout and additional sightseeing not mentioned.",
      ],
    },
    {
      nights: 4,
      days: 5,
      durationLabel: "4N / 5D",
      stayBreakdown: "2N Munnar + 2N Kodaikanal",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "Relaxed Twin-Hill Pace",
      summary: "Two unhurried nights in Munnar and two in Kodaikanal with dedicated full sightseeing days in both Western Ghats hill stations.",
      highlights: ["2N Munnar + 2N Kodaikanal", "Eravikulam Park & Tea Museum", "Full-Day Kodaikanal Sightseeing", "Guna Caves, Pillar Rocks & Moir Point"],
      prices: { solo: 39999, couple: 23999, family: 18499, group: 15999 },
      itinerary: [
        {
          day: 1,
          title: "Theni to Munnar",
          stops: ["Theni Pickup", "Waterfalls & Viewpoints", "Munnar Arrival"],
          overnight: "Munnar",
          bullets: [
            "Pickup from Theni and proceed towards Munnar with scenic stops along the way.",
            "Check in to the hotel, evening at leisure, and overnight stay in Munnar.",
          ],
        },
        {
          day: 2,
          title: "Munnar Local Sightseeing",
          stops: ["Eravikulam National Park", "Mattupetty Dam", "Echo Point", "Kundala Lake", "Tea Museum"],
          overnight: "Munnar",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Eravikulam National Park, Mattupetty Dam, Echo Point, Kundala Lake, and Tea Museum.",
            "Enjoy tea plantation sightseeing and overnight stay in Munnar.",
          ],
        },
        {
          day: 3,
          title: "Munnar to Kodaikanal",
          stops: ["Western Ghats Drive", "Kodaikanal Arrival"],
          overnight: "Kodaikanal",
          bullets: [
            "Breakfast, check out, and enjoy the scenic mountain journey to Kodaikanal.",
            "Arrive at Kodaikanal, check in to the hotel, and spend the evening at leisure.",
          ],
        },
        {
          day: 4,
          title: "Kodaikanal Local Sightseeing",
          badge: "Full Hill Day",
          stops: ["Coaker's Walk", "Bryant Park", "Kodaikanal Lake", "Pillar Rocks", "Pine Forest", "Guna Caves", "Moir Point"],
          overnight: "Kodaikanal",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Coaker's Walk, Bryant Park, Kodaikanal Lake, Pillar Rocks, and Pine Forest.",
            "Explore Guna Caves (subject to access) and Moir Point. Overnight stay in Kodaikanal.",
          ],
        },
        {
          day: 5,
          title: "Kodaikanal to Theni",
          stops: ["Scenic Return Drive", "Theni Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast and check out from the hotel.",
            "Enjoy the scenic return journey towards Theni and drop at your preferred point.",
          ],
        },
      ],
      inclusions: [
        "2 nights accommodation in Munnar + 2 nights accommodation in Kodaikanal.",
        "Daily breakfast.",
        "Private vehicle for Theni pickup, drop, Munnar–Kodaikanal transfer, and sightseeing.",
        "Driver allowance, fuel, toll, and parking.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "Lunch and dinner, flight and train tickets.",
        "Entry tickets, boating charges, and Eravikulam National Park entry tickets.",
        "Optional activities, adventure charges, guide charges, and personal expenses.",
        "Early check-in / late checkout and additional sightseeing not mentioned.",
      ],
    },
  ],
});

/* ═══════════════════════════════════════════════════════════════════════════
   3. MUNNAR – ALLEPPEY TOUR PACKAGE (KOCHI PICKUP & DROP)
   ═══════════════════════════════════════════════════════════════════════════ */

export const MUNNAR_ALLEPPEY_PRICE_NOTES: string[] = [
  "Pickup & drop from Kochi Airport / Railway Station by private vehicle.",
  "2N/3D includes hotel stays in Munnar & Alleppey; 3N/4D and 4N/5D upgrade Alleppey to an overnight backwater houseboat with onboard meals.",
  "Rates are indicative starting prices per person based on standard accommodation.",
  "Final pricing depends on travel dates, hotel/houseboat category, and group size.",
];

export const MUNNAR_ALLEPPEY_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Alleppey Shikara Canal Ride",
    note: "Narrow-canal village boating in Alleppey available at additional cost.",
  },
  {
    title: "Premium / Luxury Houseboat Upgrade",
    note: "Upgrade to full-time AC Premium houseboats or honeymoon decor on request.",
  },
];

export const MUNNAR_ALLEPPEY_MODES: PackageMode[] = buildFourTierModes({
  idPrefix: "munnar-alleppey",
  pickupDrop: "Kochi Airport / Railway Station",
  transportLabel: "Private AC Vehicle",
  terms: [
    "All prices are indicative starting prices per person based on standard accommodation and private transport.",
    "Final pricing depends on travel dates, hotel category, houseboat category, and number of passengers.",
    "Hotel and houseboat confirmation is subject to availability; cruise & meal timings follow supplier policy.",
    "Sightseeing is subject to weather conditions and local restrictions.",
    "Peak season, weekends, holidays, and festival dates may attract additional charges.",
  ],
  durations: [
    {
      nights: 2,
      days: 3,
      durationLabel: "2N / 3D",
      stayBreakdown: "1N Munnar + 1N Alleppey Hotel",
      mealsSummary: "Daily breakfast",
      summary: "Quick Kerala hills-to-backwaters combo from Kochi with waterfalls, tea gardens, Mattupetty Dam, and Alleppey backwaters.",
      highlights: ["Cheeyappara & Valara Waterfalls", "Mattupetty Dam & Echo Point", "Kundala Lake & Tea Estates", "Alleppey Backwaters"],
      prices: { solo: 18999, couple: 10999, family: 8499, group: 7499 },
      itinerary: [
        {
          day: 1,
          title: "Kochi to Munnar",
          stops: ["Kochi Pickup", "Cheeyappara Waterfalls", "Valara Waterfalls", "Munnar Viewpoints"],
          overnight: "Munnar",
          bullets: [
            "Pickup from Kochi Airport / Railway Station and proceed towards Munnar.",
            "En route visit Cheeyappara Waterfalls, Valara Waterfalls, and scenic viewpoints.",
            "Check in to the hotel for overnight stay in Munnar.",
          ],
        },
        {
          day: 2,
          title: "Munnar to Alleppey",
          stops: ["Mattupetty Dam", "Echo Point", "Kundala Lake", "Tea Plantations", "Alleppey"],
          overnight: "Alleppey",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Mattupetty Dam, Echo Point, Kundala Lake, and tea plantations.",
            "Proceed towards Alleppey, check in to the hotel, and overnight stay.",
          ],
        },
        {
          day: 3,
          title: "Alleppey to Kochi",
          stops: ["Alleppey Backwaters", "Kochi Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast at the hotel and enjoy Alleppey backwater sightseeing (optional shikara boat ride at extra cost).",
            "Proceed to Kochi and drop at Kochi Airport / Railway Station.",
          ],
        },
      ],
      inclusions: [
        "1 night accommodation in Munnar + 1 night accommodation in Alleppey.",
        "Daily breakfast.",
        "Private vehicle for Kochi pickup, drop, transfers, and sightseeing.",
        "Driver allowance, fuel, toll, and parking.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "Flight and train tickets.",
        "Lunch and dinner.",
        "Entry tickets, activity charges, and shikara boat ride.",
        "Personal expenses and early check-in / late checkout charges.",
      ],
    },
    {
      nights: 3,
      days: 4,
      durationLabel: "3N / 4D",
      stayBreakdown: "2N Munnar + 1N Alleppey Houseboat",
      mealsSummary: "Munnar breakfast + All Houseboat meals",
      upgradeBadge: "+ Overnight Houseboat",
      summary: "Adds full-day Munnar sightseeing (Eravikulam Park & Tea Museum) and upgrades Alleppey to an overnight backwater houseboat with meals.",
      highlights: ["Eravikulam Park & Tea Museum", "Overnight Alleppey Houseboat", "Onboard Lunch, Snacks & Dinner", "Kochi Airport/Rail Private Cab"],
      prices: { solo: 25999, couple: 15499, family: 12499, group: 10999 },
      itinerary: [
        {
          day: 1,
          title: "Kochi to Munnar",
          stops: ["Kochi Pickup", "Cheeyappara Waterfalls", "Valara Waterfalls"],
          overnight: "Munnar",
          bullets: [
            "Pickup from Kochi Airport / Railway Station and proceed towards Munnar.",
            "En route visit Cheeyappara Waterfalls, Valara Waterfalls, and scenic viewpoints.",
            "Check in to the hotel for overnight stay in Munnar.",
          ],
        },
        {
          day: 2,
          title: "Munnar Local Sightseeing",
          stops: ["Eravikulam National Park", "Mattupetty Dam", "Echo Point", "Kundala Lake", "Tea Museum"],
          overnight: "Munnar",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Eravikulam National Park (subject to availability), Mattupetty Dam, Echo Point, Kundala Lake, and Tea Museum.",
            "Return to the hotel for overnight stay in Munnar.",
          ],
        },
        {
          day: 3,
          title: "Munnar to Alleppey Houseboat",
          badge: "All Meals Onboard",
          stops: ["Alleppey Boarding", "Backwater Cruise", "Vembanad Canals"],
          overnight: "Alleppey Houseboat",
          bullets: [
            "Breakfast, check out, and drive from Munnar to Alleppey.",
            "Check in to the houseboat and enjoy a backwater cruise through scenic canals.",
            "Lunch, evening snacks, and dinner served onboard. Overnight stay in the houseboat.",
          ],
        },
        {
          day: 4,
          title: "Alleppey to Kochi",
          stops: ["Morning Cruise", "Kochi Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast on the houseboat and check out.",
            "Proceed towards Kochi and drop at Kochi Airport / Railway Station.",
          ],
        },
      ],
      inclusions: [
        "2 nights accommodation in Munnar + 1 night accommodation in an Alleppey houseboat.",
        "Daily breakfast at Munnar hotel + houseboat meals as per supplier plan.",
        "Private vehicle for Kochi pickup, drop, Munnar sightseeing, and Munnar–Alleppey–Kochi transfers.",
        "Driver allowance, fuel, toll, and parking.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "Flight and train tickets.",
        "Lunch and dinner during hotel stay.",
        "Entry tickets, activity charges, and optional boating activities.",
        "Personal expenses and additional vehicle usage.",
      ],
    },
    {
      nights: 4,
      days: 5,
      durationLabel: "4N / 5D",
      stayBreakdown: "3N Munnar + 1N Alleppey Houseboat",
      mealsSummary: "Munnar breakfast + All Houseboat meals",
      upgradeBadge: "+ Top Station & Photo Point",
      summary: "Three relaxed nights in Munnar (adding Top Station, Photo Point & local markets) capped with an overnight Alleppey houseboat cruise.",
      highlights: ["3N Munnar + 1N Houseboat", "Top Station & Photo Point", "Eravikulam Park & Tea Museum", "All Houseboat Meals Included"],
      prices: { solo: 32999, couple: 19499, family: 15499, group: 13499 },
      itinerary: [
        {
          day: 1,
          title: "Kochi to Munnar",
          stops: ["Kochi Pickup", "Cheeyappara Waterfalls", "Valara Waterfalls"],
          overnight: "Munnar",
          bullets: [
            "Pickup from Kochi Airport / Railway Station and proceed towards Munnar.",
            "En route visit Cheeyappara Waterfalls and Valara Waterfalls.",
            "Check in to the hotel for overnight stay in Munnar.",
          ],
        },
        {
          day: 2,
          title: "Munnar Local Sightseeing",
          stops: ["Eravikulam National Park", "Mattupetty Dam", "Echo Point", "Kundala Lake", "Tea Museum"],
          overnight: "Munnar",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Eravikulam National Park, Mattupetty Dam, Echo Point, Kundala Lake, and Tea Museum.",
            "Return to the hotel for overnight stay in Munnar.",
          ],
        },
        {
          day: 3,
          title: "Munnar Exploration",
          stops: ["Top Station", "Tea Plantations", "Photo Point", "Local Markets"],
          overnight: "Munnar",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Top Station, scenic tea plantations, Photo Point, and explore local markets.",
            "Return to the hotel for overnight stay in Munnar.",
          ],
        },
        {
          day: 4,
          title: "Munnar to Alleppey Houseboat",
          badge: "All Meals Onboard",
          stops: ["Alleppey Backwaters", "Houseboat Cruise"],
          overnight: "Alleppey Houseboat",
          bullets: [
            "Breakfast, check out, and proceed towards Alleppey.",
            "Check in to the houseboat and enjoy a relaxing backwater cruise.",
            "Lunch, evening snacks, and dinner onboard. Overnight stay in the houseboat.",
          ],
        },
        {
          day: 5,
          title: "Alleppey to Kochi",
          stops: ["Houseboat Breakfast", "Kochi Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast on the houseboat and check out.",
            "Proceed towards Kochi and drop at Kochi Airport / Railway Station.",
          ],
        },
      ],
      inclusions: [
        "3 nights accommodation in Munnar + 1 night accommodation in an Alleppey houseboat.",
        "Daily breakfast at Munnar hotel + houseboat meals as per supplier plan.",
        "Private vehicle for Kochi pickup, drop, Munnar sightseeing, and Munnar–Alleppey–Kochi transfers.",
        "Driver allowance, fuel, toll, and parking.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "Flight and train tickets.",
        "Lunch and dinner during hotel stay.",
        "Entry tickets, activity charges, and optional boating activities.",
        "Personal expenses and additional vehicle usage.",
      ],
    },
  ],
});

/* ═══════════════════════════════════════════════════════════════════════════
   4. THEKKADY TOUR PACKAGE – KERALA (KOCHI PICKUP & DROP)
   ═══════════════════════════════════════════════════════════════════════════ */

export const THEKKADY_PRICE_NOTES: string[] = [
  "Pickup & drop from Kochi Airport / Railway Station by private vehicle.",
  "Rates are indicative per-person selling prices based on standard accommodation.",
  "Periyar Lake boating, wildlife sanctuary entry, spice plantation tickets, bamboo rafting, and cultural shows are payable directly.",
  "Periyar boating and wildlife activities are subject to availability and forest department regulations.",
];

export const THEKKADY_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Periyar Lake Wildlife Boating",
    note: "Spot wild elephants, sambar deer, and forest birds along Periyar Lake (pre-booking recommended).",
  },
  {
    title: "Bamboo Rafting & Kalaripayattu Show",
    note: "Guided forest nature walks, bamboo rafting, or evening Kathakali / Kalaripayattu cultural performances.",
  },
];

export const THEKKADY_MODES: PackageMode[] = buildFourTierModes({
  idPrefix: "thekkady",
  pickupDrop: "Kochi Airport / Railway Station",
  transportLabel: "Private Vehicle",
  terms: [
    "All prices are per person based on standard accommodation and private transportation.",
    "Periyar boating and wildlife activities are subject to availability and local regulations; wildlife sightings are not guaranteed.",
    "Entry tickets and optional activities are excluded unless specifically mentioned.",
    "Peak season, weekends, holidays, and festival dates may attract additional charges.",
    "Standard hotel check-in and checkout timings apply; final cost confirmed at booking.",
  ],
  durations: [
    {
      nights: 2,
      days: 3,
      durationLabel: "2N / 3D",
      stayBreakdown: "2N Thekkady",
      mealsSummary: "Daily breakfast",
      summary: "Periyar Wildlife Sanctuary, fragrant Kerala spice plantations, and misty Western Ghats drives from Kochi.",
      highlights: ["Periyar Wildlife Sanctuary", "Spice Plantations & Local Markets", "Cheeyappara & Valara Waterfalls", "Private Kochi Transfers"],
      prices: { solo: 23999, couple: 15999, family: 12499, group: 10999 },
      itinerary: [
        {
          day: 1,
          title: "Kochi to Thekkady",
          stops: ["Kochi Pickup", "Cheeyappara Waterfalls", "Valara Waterfalls", "Thekkady"],
          overnight: "Thekkady",
          bullets: [
            "Pickup from Kochi Airport / Railway Station and proceed towards Thekkady.",
            "En route visit Cheeyappara Waterfalls and Valara Waterfalls (subject to route and time).",
            "Arrive at Thekkady, check in to the hotel, evening at leisure, and overnight stay.",
          ],
        },
        {
          day: 2,
          title: "Thekkady Local Sightseeing",
          badge: "Wildlife & Spices",
          stops: ["Periyar Wildlife Sanctuary", "Periyar Lake", "Spice Plantations", "Thekkady Market"],
          overnight: "Thekkady",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Periyar Wildlife Sanctuary and enjoy optional Periyar Lake boating.",
            "Visit spice plantations and explore local markets.",
            "Optional nature walks, elephant experiences, and cultural programmes at additional cost.",
            "Return to the hotel for overnight stay in Thekkady.",
          ],
        },
        {
          day: 3,
          title: "Thekkady to Kochi",
          stops: ["Thekkady Checkout", "Kochi Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast and check out from the hotel.",
            "Proceed towards Kochi and drop at Kochi Airport / Railway Station.",
          ],
        },
      ],
      inclusions: [
        "2 nights accommodation in Thekkady.",
        "Daily breakfast.",
        "Private vehicle for Kochi pickup, drop, and Thekkady local sightseeing.",
        "Driver allowance, fuel, toll, and parking.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "Flight and train tickets.",
        "Lunch and dinner.",
        "Periyar boating tickets, wildlife sanctuary entry, and spice plantation entry fees.",
        "Adventure activities, cultural programmes, and personal expenses.",
      ],
    },
    {
      nights: 3,
      days: 4,
      durationLabel: "3N / 4D",
      stayBreakdown: "3N Thekkady",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Forest Activities & Viewpoints",
      summary: "Extra day in Thekkady for local viewpoints, spice gardens, bamboo rafting, forest walks, and cultural shows.",
      highlights: ["3N Thekkady Stay", "Periyar Wildlife Sanctuary", "Spice Gardens & Local Viewpoints", "Optional Bamboo Rafting & Cultural Shows"],
      prices: { solo: 28999, couple: 18999, family: 14999, group: 12999 },
      itinerary: [
        {
          day: 1,
          title: "Kochi to Thekkady",
          stops: ["Kochi Pickup", "Scenic Waterfalls", "Thekkady Arrival"],
          overnight: "Thekkady",
          bullets: [
            "Pickup from Kochi Airport / Railway Station and proceed towards Thekkady.",
            "En route enjoy scenic waterfalls and viewpoints (subject to route & time).",
            "Check in to the hotel, evening at leisure, and overnight stay.",
          ],
        },
        {
          day: 2,
          title: "Periyar Wildlife Experience",
          stops: ["Periyar Wildlife Sanctuary", "Periyar Lake", "Spice Plantations"],
          overnight: "Thekkady",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Periyar Wildlife Sanctuary, enjoy optional Periyar Lake boating, and explore forest surroundings.",
            "Visit spice plantations and overnight stay in Thekkady.",
          ],
        },
        {
          day: 3,
          title: "Thekkady Activities & Sightseeing",
          stops: ["Local Viewpoints", "Spice Gardens", "Thekkady Local Market"],
          overnight: "Thekkady",
          bullets: [
            "Breakfast at the hotel.",
            "Visit local viewpoints and explore spice gardens and plantation areas.",
            "Optional nature walks, bamboo rafting, or cultural programmes at additional cost.",
            "Explore Thekkady local market and overnight stay in Thekkady.",
          ],
        },
        {
          day: 4,
          title: "Thekkady to Kochi",
          stops: ["Thekkady Checkout", "Kochi Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast and check out from the hotel.",
            "Proceed towards Kochi and drop at Kochi Airport / Railway Station.",
          ],
        },
      ],
      inclusions: [
        "3 nights accommodation in Thekkady.",
        "Daily breakfast.",
        "Private vehicle for Kochi pickup, drop, and Thekkady sightseeing.",
        "Driver allowance, fuel, toll, and parking.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "Flight and train tickets.",
        "Lunch and dinner.",
        "Periyar boating, wildlife sanctuary & spice plantation entry fees.",
        "Bamboo rafting, nature walks, cultural programmes, and personal expenses.",
      ],
    },
    {
      nights: 4,
      days: 5,
      durationLabel: "4N / 5D",
      stayBreakdown: "4N Thekkady",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "Slow Forest Retreat",
      summary: "Unhurried 4-night forest retreat with dedicated days for Periyar sanctuary, permitted forest adventures, martial arts shows, and leisure.",
      highlights: ["4N Thekkady Forest Retreat", "Periyar Sanctuary & Lake", "Forest Trails & Kalaripayattu", "Spice Markets & Viewpoints"],
      prices: { solo: 33999, couple: 21999, family: 17499, group: 14999 },
      itinerary: [
        {
          day: 1,
          title: "Kochi to Thekkady",
          stops: ["Kochi Pickup", "Western Ghats Drive", "Thekkady"],
          overnight: "Thekkady",
          bullets: [
            "Pickup from Kochi Airport / Railway Station and drive to Thekkady.",
            "Check in to the hotel, evening at leisure, and overnight stay.",
          ],
        },
        {
          day: 2,
          title: "Periyar Wildlife Sanctuary",
          stops: ["Periyar Wildlife Sanctuary", "Periyar Lake", "Spice Plantations"],
          overnight: "Thekkady",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Periyar Wildlife Sanctuary, optional Periyar Lake boating, and spice plantations.",
            "Overnight stay in Thekkady.",
          ],
        },
        {
          day: 3,
          title: "Thekkady Adventure & Activities",
          stops: ["Forest Trails", "Optional Bamboo Rafting", "Cultural / Martial Arts Show"],
          overnight: "Thekkady",
          bullets: [
            "Breakfast at the hotel.",
            "Enjoy optional nature walks or bamboo rafting through permitted forest activities.",
            "Evening cultural programme or traditional martial arts performance at additional cost.",
            "Overnight stay in Thekkady.",
          ],
        },
        {
          day: 4,
          title: "Local Exploration & Leisure",
          stops: ["Local Viewpoints", "Spice Gardens", "Thekkady Market"],
          overnight: "Thekkady",
          bullets: [
            "Breakfast at the hotel.",
            "Visit local viewpoints, spice gardens, and shop at Thekkady local market.",
            "Spend the remaining time at leisure. Overnight stay in Thekkady.",
          ],
        },
        {
          day: 5,
          title: "Thekkady to Kochi",
          stops: ["Thekkady Checkout", "Kochi Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast and check out from the hotel.",
            "Proceed towards Kochi and drop at Kochi Airport / Railway Station.",
          ],
        },
      ],
      inclusions: [
        "4 nights accommodation in Thekkady.",
        "Daily breakfast.",
        "Private vehicle for Kochi pickup, drop, and Thekkady sightseeing.",
        "Driver allowance, fuel, toll, and parking.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "Flight and train tickets.",
        "Lunch and dinner.",
        "Periyar boating, wildlife sanctuary & spice plantation entry fees.",
        "Bamboo rafting, nature walks, cultural programmes, and personal expenses.",
      ],
    },
  ],
});

/* ═══════════════════════════════════════════════════════════════════════════
   5. MYSORE – COORG COMBO TOUR PACKAGE (MYSORE PICKUP & DROP)
   ═══════════════════════════════════════════════════════════════════════════ */

export const MYSORE_COORG_PRICE_NOTES: string[] = [
  "Pickup & drop from Mysore Airport / Railway Station / Bus Stand / Hotel by private vehicle.",
  "Four flexible options from a quick 1N/2D weekend getaway up to a full 4N/5D royal + coffee-hills circuit.",
  "Mysore Palace, Mysore Zoo, Dubare Elephant Camp, and Mandalpatti 4×4 jeep charges are payable directly.",
  "Peak season, weekends, and Dasara / festival dates may attract additional charges.",
];

export const MYSORE_COORG_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Mandalpatti 4×4 Jeep Expedition",
    note: "Off-road jeep ride to Coorg's cloud-kissed Mandalpatti viewpoint (payable directly to local jeep union).",
  },
  {
    title: "Dubare Elephant Camp & River Rafting",
    note: "Morning river crossing and elephant interaction sessions (subject to forest department schedule).",
  },
];

export const MYSORE_COORG_MODES: PackageMode[] = buildFourTierModes({
  idPrefix: "mysore-coorg",
  pickupDrop: "Mysore Airport / Railway Station / Bus Stand / Hotel",
  transportLabel: "Private Vehicle",
  terms: [
    "All prices are per person based on standard accommodation and private transportation.",
    "Solo rates are single occupancy; Couple rates are 2 adults sharing 1 room; Family for 4 adults; Group for min. 6 adults.",
    "Sightseeing is subject to weather, local restrictions, and operating schedules; wildlife experiences are not guaranteed.",
    "Mandalpatti sightseeing requires a separate local jeep, payable directly.",
    "Peak season, weekends, holidays, and festival dates may attract additional charges.",
  ],
  durations: [
    {
      nights: 1,
      days: 2,
      durationLabel: "1N / 2D",
      stayBreakdown: "1N Mysore + Coorg En-Route",
      mealsSummary: "Daily breakfast",
      summary: "Fast weekend royal-and-hills combo covering Mysore Palace, Chamundi Hills, Brindavan Gardens, and Bylakuppe Golden Temple.",
      highlights: ["Mysore Palace & Chamundi Hills", "Brindavan Gardens", "Namdroling Golden Temple", "Kaveri Nisargadhama"],
      prices: { solo: 18999, couple: 10999, family: 7999, group: 6999 },
      itinerary: [
        {
          day: 1,
          title: "Mysore Sightseeing",
          stops: ["Mysore Palace", "St. Philomena's Church", "Chamundi Hills", "Mysore Zoo", "Brindavan Gardens"],
          overnight: "Mysore",
          bullets: [
            "Pickup from Mysore Airport / Railway Station / Bus Stand.",
            "Visit Mysore Palace, St. Philomena's Church, and Chamundi Hills & Chamundeshwari Temple.",
            "Visit Mysore Zoo (subject to time) and evening visit to Brindavan Gardens.",
            "Overnight stay in Mysore.",
          ],
        },
        {
          day: 2,
          title: "Mysore to Coorg & Return",
          stops: ["Namdroling Golden Temple", "Kaveri Nisargadhama", "Mysore Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast and check out from the hotel.",
            "Proceed towards Coorg to visit Namdroling Monastery (Golden Temple), Bylakuppe, and Kaveri Nisargadhama.",
            "Proceed back towards Mysore and drop at Mysore Airport / Railway Station / Bus Stand.",
          ],
        },
      ],
      inclusions: [
        "1 night accommodation in Mysore.",
        "Daily breakfast.",
        "Private vehicle for Mysore pickup, drop, Mysore sightseeing, and Coorg en-route sightseeing.",
        "Driver allowance, fuel, toll, and parking charges.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "Lunch and dinner.",
        "Mysore Palace, Mysore Zoo, and activity entry tickets.",
        "Boating, adventure activities, and elephant interaction charges.",
        "Personal expenses and additional sightseeing not mentioned.",
      ],
    },
    {
      nights: 2,
      days: 3,
      durationLabel: "2N / 3D",
      stayBreakdown: "1N Mysore + 1N Coorg",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Madikeri & Abbey Falls",
      summary: "Overnight in both Mysore and Coorg — adding Dubare Elephant Camp, Raja's Seat, Abbey Falls, Madikeri Fort, and coffee plantations.",
      highlights: ["Mysore Palace & Brindavan Gardens", "Golden Temple & Dubare Camp", "Raja's Seat & Abbey Falls", "Coffee Plantation Visit"],
      prices: { solo: 23999, couple: 13999, family: 10499, group: 9499 },
      itinerary: [
        {
          day: 1,
          title: "Mysore Local Sightseeing",
          stops: ["Mysore Palace", "Chamundi Hills", "St. Philomena's Church", "Mysore Zoo", "Brindavan Gardens"],
          overnight: "Mysore",
          bullets: [
            "Pickup from Mysore Airport / Railway Station / Bus Stand.",
            "Visit Mysore Palace, Chamundi Hills, St. Philomena's Church, Mysore Zoo (subject to time), and Brindavan Gardens.",
            "Check in and overnight stay in Mysore.",
          ],
        },
        {
          day: 2,
          title: "Mysore to Coorg",
          stops: ["Namdroling Golden Temple", "Kaveri Nisargadhama", "Dubare Elephant Camp", "Raja's Seat"],
          overnight: "Coorg",
          bullets: [
            "Breakfast, check out, and proceed towards Coorg.",
            "Visit Namdroling Monastery (Golden Temple), Kaveri Nisargadhama, and Dubare Elephant Camp (subject to schedule).",
            "Arrive at Madikeri, visit Raja's Seat, check in, and overnight stay in Coorg.",
          ],
        },
        {
          day: 3,
          title: "Coorg Sightseeing & Mysore Drop",
          stops: ["Abbey Falls", "Omkareshwara Temple", "Madikeri Fort", "Coffee Plantation", "Mysore Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Abbey Falls, Omkareshwara Temple, Madikeri Fort, and enjoy a coffee plantation visit.",
            "Proceed towards Mysore and drop at Mysore Airport / Railway Station / Bus Stand.",
          ],
        },
      ],
      inclusions: [
        "1 night accommodation in Mysore + 1 night accommodation in Coorg.",
        "Daily breakfast.",
        "Private vehicle for Mysore pickup, drop, transfers, and sightseeing.",
        "Driver allowance, fuel, toll, and parking charges.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "Lunch and dinner.",
        "Mysore Palace, Mysore Zoo, Dubare Elephant Camp, and coffee plantation entry/activity charges.",
        "Boating, adventure activities, and personal expenses.",
      ],
    },
    {
      nights: 3,
      days: 4,
      durationLabel: "3N / 4D",
      stayBreakdown: "1N Mysore + 2N Coorg",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Talakaveri & Bhagamandala",
      summary: "Two nights in Coorg to add Raja's Tomb, Talakaveri (birthplace of River Kaveri), and Bhagamandala alongside Mysore's royal sights.",
      highlights: ["1N Mysore + 2N Coorg", "Dubare Camp & Abbey Falls", "Raja's Seat & Raja's Tomb", "Talakaveri & Bhagamandala"],
      prices: { solo: 29999, couple: 17499, family: 13499, group: 11999 },
      itinerary: [
        {
          day: 1,
          title: "Mysore Local Sightseeing",
          stops: ["Mysore Palace", "Chamundi Hills", "St. Philomena's Church", "Mysore Zoo", "Brindavan Gardens"],
          overnight: "Mysore",
          bullets: [
            "Pickup from Mysore and visit Mysore Palace, Chamundi Hills & Chamundeshwari Temple, St. Philomena's Church, Mysore Zoo, and Brindavan Gardens.",
            "Check in and overnight stay in Mysore.",
          ],
        },
        {
          day: 2,
          title: "Mysore to Coorg",
          stops: ["Golden Temple", "Kaveri Nisargadhama", "Dubare Elephant Camp", "Raja's Seat"],
          overnight: "Coorg",
          bullets: [
            "Breakfast, check out, and drive to Coorg via Namdroling Monastery (Golden Temple), Kaveri Nisargadhama, and Dubare Elephant Camp.",
            "Visit Raja's Seat in Madikeri, check in, and overnight stay in Coorg.",
          ],
        },
        {
          day: 3,
          title: "Coorg Local Sightseeing",
          stops: ["Abbey Falls", "Omkareshwara Temple", "Madikeri Fort", "Raja's Tomb", "Coffee Plantation"],
          overnight: "Coorg",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Abbey Falls, Omkareshwara Temple, Madikeri Fort, Raja's Tomb, coffee plantation, and local markets.",
            "Overnight stay in Coorg.",
          ],
        },
        {
          day: 4,
          title: "Coorg Sightseeing & Mysore Drop",
          stops: ["Talakaveri", "Bhagamandala", "Mysore Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast and check out from the hotel.",
            "Visit Talakaveri, Bhagamandala, and scenic viewpoints along the route.",
            "Proceed towards Mysore and drop at Mysore Airport / Railway Station / Bus Stand.",
          ],
        },
      ],
      inclusions: [
        "1 night accommodation in Mysore + 2 nights accommodation in Coorg.",
        "Daily breakfast.",
        "Private vehicle for Mysore pickup, drop, transfers, and sightseeing.",
        "Driver allowance, fuel, toll, and parking charges.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "Lunch and dinner.",
        "Mysore Palace, Mysore Zoo, Dubare Camp, coffee plantation, and Mandalpatti jeep charges.",
        "Boating, adventure activities, and personal expenses.",
      ],
    },
    {
      nights: 4,
      days: 5,
      durationLabel: "4N / 5D",
      stayBreakdown: "2N Mysore + 2N Coorg",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Srirangapatna & Jaganmohan Palace",
      summary: "Complete 2N Mysore + 2N Coorg circuit adding Devaraja Market, Jaganmohan Palace Art Gallery, and historic Srirangapatna.",
      highlights: ["2N Mysore + 2N Coorg", "Srirangapatna & Jaganmohan Palace", "Dubare Camp & Abbey Falls", "Talakaveri & Coffee Plantations"],
      prices: { solo: 36999, couple: 21999, family: 16999, group: 14999 },
      itinerary: [
        {
          day: 1,
          title: "Mysore Arrival & Sightseeing",
          stops: ["Mysore Palace", "St. Philomena's Church", "Devaraja Market"],
          overnight: "Mysore",
          bullets: [
            "Pickup from Mysore Airport / Railway Station / Bus Stand.",
            "Visit Mysore Palace, St. Philomena's Church, and Devaraja Market.",
            "Check in to the hotel, evening at leisure, and overnight stay in Mysore.",
          ],
        },
        {
          day: 2,
          title: "Mysore Local Sightseeing",
          stops: ["Chamundi Hills", "Mysore Zoo", "Jaganmohan Palace", "Srirangapatna", "Brindavan Gardens"],
          overnight: "Mysore",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Chamundi Hills & Chamundeshwari Temple, Mysore Zoo, Jaganmohan Palace Art Gallery, and Srirangapatna.",
            "Evening visit to Brindavan Gardens. Overnight stay in Mysore.",
          ],
        },
        {
          day: 3,
          title: "Mysore to Coorg",
          stops: ["Golden Temple", "Kaveri Nisargadhama", "Dubare Elephant Camp", "Raja's Seat"],
          overnight: "Coorg",
          bullets: [
            "Breakfast, check out, and drive to Coorg via Namdroling Monastery, Kaveri Nisargadhama, and Dubare Elephant Camp.",
            "Visit Raja's Seat in Madikeri, check in, and overnight stay in Coorg.",
          ],
        },
        {
          day: 4,
          title: "Coorg Local Sightseeing",
          stops: ["Abbey Falls", "Omkareshwara Temple", "Madikeri Fort", "Raja's Tomb", "Coffee Plantation"],
          overnight: "Coorg",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Abbey Falls, Omkareshwara Temple, Madikeri Fort, Raja's Tomb, coffee plantation, and local markets.",
            "Overnight stay in Coorg.",
          ],
        },
        {
          day: 5,
          title: "Coorg to Mysore",
          stops: ["Talakaveri", "Bhagamandala", "Mysore Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast and check out from the hotel.",
            "Visit Talakaveri and Bhagamandala (subject to route and time availability).",
            "Proceed towards Mysore and drop at Mysore Airport / Railway Station / Bus Stand.",
          ],
        },
      ],
      inclusions: [
        "2 nights accommodation in Mysore + 2 nights accommodation in Coorg.",
        "Daily breakfast.",
        "Private vehicle for Mysore pickup, drop, transfers, and sightseeing.",
        "Driver allowance, fuel, toll, and parking charges.",
        "Basic travel assistance.",
      ],
      exclusions: [
        "Lunch and dinner.",
        "Mysore Palace, Mysore Zoo, Dubare Camp, coffee plantation, and Mandalpatti jeep charges.",
        "Boating, adventure activities, and personal expenses.",
      ],
    },
  ],
});

/* ═══════════════════════════════════════════════════════════════════════════
   6. RISHIKESH – MUSSOORIE – DEHRADUN (UTTARAKHAND)
   ═══════════════════════════════════════════════════════════════════════════ */

export const RISHIKESH_MUSSOORIE_PRICE_NOTES: string[] = [
  "Dehradun Airport / Railway Station is the main pickup and drop point; Delhi transfers can be added at additional cost.",
  "River rafting, bungee jumping, ziplining, Gun Hill ropeway, and Beatles Ashram entry tickets are payable directly.",
  "Lakshman Jhula access is subject to current local restrictions; rafting is subject to seasonal permissions.",
  "30% advance payment confirms booking; final rate reconfirmed based on dates and availability.",
];

export const RISHIKESH_MUSSOORIE_OPTIONAL_SIGHTSEEING: { title: string; note: string }[] = [
  {
    title: "Ganga River Rafting & Bungee Jumping",
    note: "Book through authorised Rishikesh adventure operators (seasonal, payable directly).",
  },
  {
    title: "Gun Hill Ropeway & Beatles Ashram",
    note: "Cable car to Mussoorie's Gun Hill viewpoint and heritage walk at Chaurasi Kutia (Beatles Ashram).",
  },
];

export const RISHIKESH_MUSSOORIE_MODES: PackageMode[] = buildFourTierModes({
  idPrefix: "rishikesh-mussoorie",
  pickupDrop: "Dehradun Airport / Railway Station",
  transportLabel: "Private Vehicle",
  terms: [
    "Package rates are indicative and subject to hotel and vehicle availability.",
    "A 30% advance payment is required to confirm the booking; balance as per agreed schedule.",
    "River rafting and adventure activities are subject to seasonal permissions, safety regulations, and operator availability.",
    "Ropeway operations, waterfall visits, and Lakshman Jhula access are subject to weather and local status.",
    "Delhi Airport/Railway transfers, child rates, and extra-bed charges are quoted separately.",
  ],
  durations: [
    {
      nights: 2,
      days: 3,
      durationLabel: "2N / 3D",
      stayBreakdown: "1N Rishikesh + 1N Mussoorie",
      mealsSummary: "Daily breakfast",
      summary: "Ganga Aarti & sacred ghats in Rishikesh paired with Kempty Falls, Gun Hill, Mall Road, and Lal Tibba in Mussoorie.",
      highlights: ["Ram Jhula & Ganga Aarti", "Kempty Falls & Mussoorie Lake", "Gun Hill Point & Mall Road", "Camel's Back Road & Lal Tibba"],
      prices: { solo: 34999, couple: 21999, family: 16499, group: 14499 },
      itinerary: [
        {
          day: 1,
          title: "Dehradun – Rishikesh Sightseeing",
          stops: ["Dehradun Pickup", "Ram Jhula", "Parmarth Niketan", "Triveni Ghat", "Ganga Aarti"],
          overnight: "Rishikesh",
          bullets: [
            "Pickup from Dehradun Airport / Railway Station and proceed to Rishikesh.",
            "Visit Ram Jhula, Lakshman Jhula area (subject to current restrictions), Parmarth Niketan, and Triveni Ghat.",
            "Attend evening Ganga Aarti (subject to timing). Overnight stay at Rishikesh.",
          ],
        },
        {
          day: 2,
          title: "Rishikesh – Mussoorie",
          stops: ["Mussoorie Lake", "Kempty Falls", "Gun Hill Point", "Mall Road"],
          overnight: "Mussoorie",
          bullets: [
            "Breakfast at the hotel and drive up to Mussoorie.",
            "Visit Mussoorie Lake, Kempty Falls, Gun Hill Point (ropeway extra), and explore Mall Road.",
            "Overnight stay at Mussoorie.",
          ],
        },
        {
          day: 3,
          title: "Mussoorie – Dehradun Departure",
          stops: ["Camel's Back Road", "Lal Tibba", "Dehradun Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Camel's Back Road and explore Lal Tibba (subject to time and accessibility).",
            "Proceed towards Dehradun and drop at Dehradun Airport / Railway Station.",
          ],
        },
      ],
      inclusions: [
        "2 nights accommodation in standard hotels (1N Rishikesh + 1N Mussoorie).",
        "Daily breakfast at the hotel.",
        "Private vehicle for Dehradun pickup, drop, transfers, and sightseeing.",
        "Driver allowance, fuel, and parking charges.",
      ],
      exclusions: [
        "Flight and train tickets.",
        "Lunch and dinner.",
        "River rafting, adventure activities, ropeway tickets, and entry fees.",
        "Guide charges, personal expenses, and additional sightseeing not mentioned.",
      ],
    },
    {
      nights: 3,
      days: 4,
      durationLabel: "3N / 4D",
      stayBreakdown: "2N Rishikesh + 1N Mussoorie",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "+ Beatles Ashram & Neer Garh",
      summary: "Adds a full Rishikesh adventure & heritage day (Beatles Ashram, Neer Garh Waterfall, optional river rafting) before heading to Mussoorie.",
      highlights: ["2N Rishikesh + 1N Mussoorie", "Beatles Ashram & Neer Garh Falls", "Optional Ganga River Rafting", "Kempty Falls & Mall Road"],
      prices: { solo: 42999, couple: 25999, family: 19499, group: 16999 },
      itinerary: [
        {
          day: 1,
          title: "Dehradun – Rishikesh Arrival",
          stops: ["Dehradun Pickup", "Ram Jhula", "Parmarth Niketan", "Riverside Cafes"],
          overnight: "Rishikesh",
          bullets: [
            "Pickup from Dehradun Airport / Railway Station and proceed to Rishikesh.",
            "Hotel check-in, visit Ram Jhula, Lakshman Jhula area (subject to restrictions), Parmarth Niketan, and riverside cafes.",
            "Overnight stay at Rishikesh.",
          ],
        },
        {
          day: 2,
          title: "Rishikesh Local Sightseeing & Adventure",
          badge: "Adventure Day",
          stops: ["Triveni Ghat", "Beatles Ashram", "Neer Garh Waterfall", "Ganga Aarti"],
          overnight: "Rishikesh",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Triveni Ghat, Beatles Ashram (entry extra), and Neer Garh Waterfall (subject to accessibility).",
            "Optional river rafting or adventure activities at additional cost (seasonal).",
            "Attend evening Ganga Aarti at Triveni Ghat or Parmarth Niketan. Overnight stay at Rishikesh.",
          ],
        },
        {
          day: 3,
          title: "Rishikesh – Mussoorie Sightseeing",
          stops: ["Mussoorie Lake", "Kempty Falls", "Gun Hill Point", "Mall Road"],
          overnight: "Mussoorie",
          bullets: [
            "Breakfast and drive to Mussoorie.",
            "Visit Mussoorie Lake, Kempty Falls, Gun Hill Point (ropeway extra), and Mall Road.",
            "Overnight stay at Mussoorie.",
          ],
        },
        {
          day: 4,
          title: "Mussoorie – Dehradun Departure",
          stops: ["Camel's Back Road", "Lal Tibba", "Dehradun Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast at the hotel, visit Camel's Back Road and Lal Tibba.",
            "Proceed to Dehradun and drop at Dehradun Airport / Railway Station.",
          ],
        },
      ],
      inclusions: [
        "3 nights accommodation in standard hotels (2N Rishikesh + 1N Mussoorie).",
        "Daily breakfast at the hotel.",
        "Private vehicle for Dehradun pickup, drop, transfers, and sightseeing.",
        "Driver allowance, fuel, and parking charges.",
      ],
      exclusions: [
        "Flight and train tickets.",
        "Lunch and dinner.",
        "River rafting, adventure activities, ropeway tickets, Beatles Ashram & other entry fees.",
        "Guide charges, personal expenses, and additional sightseeing not mentioned.",
      ],
    },
    {
      nights: 4,
      days: 5,
      durationLabel: "4N / 5D",
      stayBreakdown: "2N Rishikesh + 2N Mussoorie",
      mealsSummary: "Daily breakfast",
      upgradeBadge: "Full Mountain Pace",
      summary: "Two full nights in Rishikesh and two in Mussoorie, adding Company Garden and unhurried adventure & hill-town time.",
      highlights: ["2N Rishikesh + 2N Mussoorie", "Beatles Ashram & Ganga Aarti", "Kempty Falls & Company Garden", "Gun Hill, Mall Road & Lal Tibba"],
      prices: { solo: 52999, couple: 31999, family: 23999, group: 20999 },
      itinerary: [
        {
          day: 1,
          title: "Dehradun – Rishikesh Arrival",
          stops: ["Dehradun Pickup", "Ram Jhula", "Parmarth Niketan"],
          overnight: "Rishikesh",
          bullets: [
            "Pickup from Dehradun Airport / Railway Station and proceed to Rishikesh.",
            "Hotel check-in, visit Ram Jhula, Lakshman Jhula area, and Parmarth Niketan. Overnight stay at Rishikesh.",
          ],
        },
        {
          day: 2,
          title: "Rishikesh Local Sightseeing",
          stops: ["Triveni Ghat", "Beatles Ashram", "Neer Garh Waterfall", "Ganga Aarti"],
          overnight: "Rishikesh",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Triveni Ghat, Beatles Ashram (entry extra), Neer Garh Waterfall, and local riverside markets.",
            "Attend evening Ganga Aarti. Overnight stay at Rishikesh.",
          ],
        },
        {
          day: 3,
          title: "Rishikesh Adventure – Mussoorie",
          stops: ["Optional Rafting", "Mussoorie Drive", "Mall Road"],
          overnight: "Mussoorie",
          bullets: [
            "Breakfast and optional river rafting / adventure activities at extra cost.",
            "Proceed towards Mussoorie, check in to the hotel, and explore Mall Road. Overnight stay at Mussoorie.",
          ],
        },
        {
          day: 4,
          title: "Mussoorie Local Sightseeing",
          badge: "Queen of Hills",
          stops: ["Kempty Falls", "Gun Hill Point", "Camel's Back Road", "Lal Tibba", "Company Garden"],
          overnight: "Mussoorie",
          bullets: [
            "Breakfast at the hotel.",
            "Visit Kempty Falls, Gun Hill Point (ropeway extra), Camel's Back Road, Lal Tibba, and Company Garden.",
            "Enjoy scenic Himalayan views. Overnight stay at Mussoorie.",
          ],
        },
        {
          day: 5,
          title: "Mussoorie – Dehradun Departure",
          stops: ["Mussoorie Checkout", "Dehradun Drop"],
          overnight: "Departure",
          bullets: [
            "Breakfast at the hotel.",
            "Proceed towards Dehradun and drop at Dehradun Airport / Railway Station.",
          ],
        },
      ],
      inclusions: [
        "4 nights accommodation in standard hotels (2N Rishikesh + 2N Mussoorie).",
        "Daily breakfast at the hotel.",
        "Private vehicle for Dehradun pickup, drop, transfers, and sightseeing.",
        "Driver allowance, fuel, and parking charges.",
      ],
      exclusions: [
        "Flight and train tickets.",
        "Lunch and dinner.",
        "River rafting, adventure activities, ropeway tickets, Beatles Ashram & other entry fees.",
        "Guide charges, personal expenses, and additional sightseeing not mentioned.",
      ],
    },
  ],
});
