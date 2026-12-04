import type { DestinationSignature } from "../types";

/**
 * Unique place identity & interactive signature showcase for every tiered destination.
 * Each destination carries its own geography visual, local flavours, and planner insider note.
 */
export const destinationSignatures: Record<string, DestinationSignature> = {
  ooty: {
    epithet: "Queen of Hill Stations",
    telemetry: "2,240 m → 2,637 m · Nilgiri Biosphere",
    lead: "Emerald tea slopes, colonial botanical gardens, pine-lined movie valleys, and crisp 15°C ridge winds connecting Ooty and Coonoor.",
    accent: "emerald",
    visual: {
      kind: "elevation",
      title: "Nilgiri Climb Profile",
      subtitle: "From Coimbatore's foothills up to the highest peak in the Nilgiris — tap a stop to preview the altitude mood.",
      stops: [
        { name: "Coimbatore Gateway", elevationM: 411, tag: "Airport & Railhead · 36 hairpin bends ahead" },
        { name: "Coonoor & Sim's Park", elevationM: 1850, tag: "Tea valleys, Lamb's Rock & Dolphin's Nose" },
        { name: "Ooty Lake & Gardens", elevationM: 2240, tag: "Botanical Garden, Rose Garden & misty evenings" },
        { name: "Pykara Meadows", elevationM: 2100, tag: "Pine Forest, Wenlock Downs & Pykara Falls" },
        { name: "Doddabetta Peak", elevationM: 2637, tag: "Highest Nilgiri point · 360° cloud panorama" },
      ],
    },
    localFlavours: [
      { name: "Ooty Homemade Chocolates", detail: "Pick up fresh dark-roast fudge and nut truffles around Charring Cross." },
      { name: "Nilgiri Orthodox Tea & Varkey", detail: "Pair flaky Nilgiri varkey biscuits with estate-fresh masala or white tea." },
      { name: "Eucalyptus & Essential Oils", detail: "Distilled locally in the Nilgiris — great cold-weather keepsake." },
    ],
    insiderTip: {
      title: "Nilgiri Mountain Railway (Toy Train) Tip",
      body: "The heritage Ooty ↔ Coonoor toy train sells out weeks ahead on IRCTC. Tell our desk early if you want us to align your Day 2 or Day 3 Coonoor transfer with a train ride.",
    },
  },

  pondicherry: {
    epithet: "French Quarter on the Bay of Bengal",
    telemetry: "Sea Level · Coromandel Coast · 3h from Chennai",
    lead: "Mustard-yellow bougainvillea villas, silent coastal sunrises on Rock Beach, Auroville's golden sphere, and breezy scooter lanes.",
    accent: "amber",
    visual: {
      kind: "coastal-zones",
      title: "Three Sides of Pondicherry",
      subtitle: "Pondy isn't one mood — switch between its French promenade, Auroville forest roads, and coastal excursions.",
      zones: [
        {
          name: "White Town & Rock Beach",
          vibe: "Heritage cafés & seafront promenade",
          timing: "Sunrise 6 AM & traffic-free evenings",
          highlight: "French Colony lanes, Sri Aurobindo Ashram, Manakula Vinayagar Temple & Bharathi Park.",
        },
        {
          name: "Auroville & Serenity Coast",
          vibe: "Banyan trails & surfer-chill beach",
          timing: "Morning 9 AM – 12 PM",
          highlight: "Matrimandir Viewing Point, Visitors Centre cafés, and golden-hour walks at Serenity Beach.",
        },
        {
          name: "Backwaters & Day Excursions",
          vibe: "Islands, mangroves & UNESCO stone temples",
          timing: "Full-day car circuit (2N/3D & 3N/4D)",
          highlight: "Chunnambar boat ride to Paradise Beach, plus Option A Mahabalipuram or Option B Pichavaram Mangroves.",
        },
      ],
    },
    localFlavours: [
      { name: "White Town Croissants & Filter Coffee", detail: "French bakeries sit two streets away from classic South Indian brass tumblers." },
      { name: "Pondy Creole & Coastal Seafood", detail: "Try freshly grilled bay catch along the boulevard or courtyard bistros." },
      { name: "Auroville Artisan Kombucha & Wood-Fired Pizza", detail: "Hidden bakery gardens along the Auroville road are worth a slow lunch stop." },
    ],
    insiderTip: {
      title: "Scooter vs Private AC Car",
      body: "Solo travellers and couples love the Scooter mode for White Town's narrow lanes (bring an original driving licence). Families or 2N/3D+ trips with Mahabalipuram or Pichavaram are far more relaxed in a Private AC Car.",
    },
  },

  chikkamagaluru: {
    epithet: "Coffee Land of Karnataka",
    telemetry: "1,090 m → 1,930 m · Western Ghats",
    lead: "Shaded Arabica plantations, mist-wrapped shola ridges, and Karnataka's highest mountain peak — an effortless private drive from Mysore.",
    accent: "emerald",
    visual: {
      kind: "elevation",
      title: "Western Ghats Coffee & Peak Trail",
      subtitle: "Your private AC car climbs from royal Mysore into Karnataka's highest mist-shrouded mountain spine.",
      stops: [
        { name: "Mysore Pickup", elevationM: 763, tag: "Airport, Railhead & Bus Stand pickup" },
        { name: "Coffee Town", elevationM: 1090, tag: "Chikkamagaluru Coffee Museum & estate belt" },
        { name: "Hirekolale Lake", elevationM: 1140, tag: "Mirror-calm lake framed by Western Ghats peaks" },
        { name: "Baba Budangiri", elevationM: 1895, tag: "Birthplace of Indian coffee & Manikyadhara Falls" },
        { name: "Mullayanagiri Peak", elevationM: 1930, tag: "Karnataka's highest summit · sweeping cloud sea" },
      ],
    },
    localFlavours: [
      { name: "Single-Estate Chikmagalur Arabica", detail: "Pick up freshly roasted estate beans and chicory blends directly near the Coffee Museum." },
      { name: "Malnad Akki Roti & Kadubu", detail: "Hearty highland rice-flour flatbreads served with spicy coconut-garlic chutneys." },
      { name: "Fresh Black Pepper & Cardamom", detail: "Intercropped right under the shade trees of local coffee estates." },
    ],
    insiderTip: {
      title: "Jhari Falls 4×4 Jeep & Peak Weather",
      body: "Start by 7:30–8:00 AM on your Mullayanagiri day to catch clear ridge views before afternoon clouds roll in. Jhari (Buttermilk) Falls sits on a rugged estate track accessed via local 4×4 jeeps (payable directly on site).",
    },
  },

  coorg: {
    epithet: "Scotland of India",
    telemetry: "1,170 m → 1,600 m · Kodagu Highlands",
    lead: "Golden Tibetan monasteries, Kaveri riverbanks with elephants, monsoon-fed waterfalls, and spice-scented estates — priced cleanly for Solo, Couple, Family & Groups.",
    accent: "teal",
    visual: {
      kind: "wildlife-heritage",
      title: "Four Faces of Kodagu",
      subtitle: "From Kushalnagar's river & monasteries to Madikeri's mist peaks and the sacred origin of River Kaveri.",
      pillars: [
        {
          name: "Dubare & Nisargadhama",
          area: "Kushalnagar · Day 1",
          tag: "River & Wildlife",
          note: "Forest elephant camp along the Kaveri riverbanks and peaceful bamboo-grove island walks.",
        },
        {
          name: "Golden Temple (Namdroling)",
          area: "Bylakuppe · Day 1",
          tag: "Tibetan Heritage",
          note: "Soaring 40-foot gilded Buddha statues, prayer wheels, and serene Himalayan chanting halls.",
        },
        {
          name: "Abbey Falls & Mandalpatti",
          area: "Madikeri · Day 2",
          tag: "Mist & 4×4 Peaks",
          note: "Roaring estate waterfall, Raja's Seat sunset terrace, and optional 1,600 m Mandalpatti jeep climb.",
        },
        {
          name: "Talacauvery & Bhagamandala",
          area: "Brahmagiri · Day 3 (2N/3D)",
          tag: "Sacred Hills",
          note: "Mountain-top birthplace of the Kaveri river with dramatic Western Ghats valley vistas.",
        },
      ],
    },
    localFlavours: [
      { name: "Kodava Cuisine & Bamboo Shoot Curry", detail: "Look for authentic local Kodava kitchens in Madikeri serving noolputtu and estate spices." },
      { name: "Wild Forest Coorg Honey & Homemade Wine", detail: "Local Madikeri spice shops stock raw forest honey, ginger wine, and passion-fruit squash." },
      { name: "Freshly Ground Kodagu Filter Coffee", detail: "Dark-roasted robusta & arabica blends straight from surrounding hills." },
    ],
    insiderTip: {
      title: "Best Value Tier & Dubare Timing",
      body: "Travelling with family (2A+2C) or a 6+ friend squad drops your per-person cost by up to 50%! Aim for an early Mysore pickup on Day 1 so you catch morning river activity slots at Dubare Elephant Camp.",
    },
  },

  kodaikanal: {
    epithet: "Princess of Hill Stations",
    telemetry: "2,133 m · Palani Hills · Tamil Nadu",
    lead: "A star-shaped misty lake, cliff-edge promenade walks, 122-metre vertical granite pillars, whispering pine groves, and terraced hill villages.",
    accent: "sky",
    visual: {
      kind: "elevation",
      title: "Palani Hills Mist & Valley Circuit",
      subtitle: "Perched high on a cool highland plateau — explore lakeside lanes, towering granite spires, and remote alpine villages.",
      stops: [
        { name: "Mannavanur Meadow", elevationM: 1980, tag: "Day 3 (2N/3D) · Rolling alpine sheep farm & lake" },
        { name: "Poombarai Terraces", elevationM: 1920, tag: "Day 3 (2N/3D) · Step-farmed garlic village" },
        { name: "Kodaikanal Star Lake", elevationM: 2133, tag: "Day 1 · Boating, cycling & Bryant Park" },
        { name: "Coaker's Walk", elevationM: 2150, tag: "Day 1 · Cliffside valley walkway above the clouds" },
        { name: "Pillar Rocks & Pine Forest", elevationM: 2200, tag: "Day 2 · 122 m granite spires & Guna Caves" },
      ],
    },
    localFlavours: [
      { name: "Kodai Artisan Cheese & Bread", detail: "Handmade cheddar, gouda, and sourdough loaves from Kodaikanal's mountain dairies." },
      { name: "Hot Buttered Corn & Eucalyptus Tea", detail: "Essential lakeside fuel after cycling the 5 km Kodaikanal Lake loop." },
      { name: "Poombarai Hill Garlic & Plums", detail: "GI-tagged Kodaikanal Malai Poondu garlic and orchard pears along the Poombarai road." },
    ],
    insiderTip: {
      title: "Why 2N/3D Changes Everything in Kodai",
      body: "The 1N/2D plan covers every classic viewpoint, while adding a 2nd night unlocks Poombarai's terraced valley and Mannavanur's quiet alpine meadows — far away from weekend lake crowds. Berijam Lake requires a separate Forest Department permit.",
    },
  },

  malaysia: {
    epithet: "Skyscrapers to Cloud-Top Highlands",
    telemetry: "MYR · UTC+8 · ~4h Direct from Chennai",
    lead: "From Petronas Twin Towers and sizzling Jalan Alor woks to rainbow Batu Caves steps and 1,760 m Awana SkyWay rides into Genting Highlands.",
    accent: "indigo",
    visual: {
      kind: "twin-city",
      title: "Dual-Horizon Malaysia Experience",
      subtitle: "Compare Kuala Lumpur's buzzing urban energy with Genting's cool highland resort — slide to 5N/6D to stay overnight in the clouds.",
      hubs: [
        {
          name: "Kuala Lumpur & Putrajaya",
          role: "Skyline, Street Food & Theme Parks",
          tag: "3N–4N Base · 3-Star Hotel",
          highlights: ["KLCC Park & Petronas Towers", "KL Tower Deck & KL Bird Park", "Sunway Lagoon, Bukit Bintang & Jalan Alor", "Putrajaya Rose-Granite Mosque"],
        },
        {
          name: "Batu Caves & Genting Highlands",
          role: "1,760 m Cloud-Top Resort",
          tag: "Day Excursion (3N/4N) · Overnight Stay (5N)",
          highlights: ["Rainbow 272-step Batu Caves stop", "Two-way Awana SkyWay Cable Car", "SkyAvenue Mall & cool highland air", "Genting SkyWorlds Theme Park (5N)"],
        },
      ],
    },
    localFlavours: [
      { name: "Jalan Alor Night Food Street", detail: "Char kway teow, satay skewers, coconut ice cream, and fresh durian under lanterns." },
      { name: "Nasi Lemak & Teh Tarik", detail: "Malaysia's beloved coconut-rice comfort dish paired with frothy pulled milk tea." },
      { name: "Little India Brickfields & Mamak Roti Canai", detail: "Easy, comforting South Indian & Malaysian flavours available around the clock." },
    ],
    insiderTip: {
      title: "Land Package Only · Passport & Entry Notes",
      body: "All 9 Malaysia plans are land packages (international flights excluded) with private airport transfers and English-speaking driver assistance. Indian travellers need a passport valid 6+ months and pre-arrival MDAC registration — our desk guides you step-by-step.",
    },
  },

  "bangkok-pattaya": {
    epithet: "Neon Skylines, Golden Temples & Coral Islands",
    telemetry: "THB · UTC+7 · ~3h 45m Direct from Chennai",
    lead: "Two contrasting worlds in one effortless trip — turquoise Koh Larn island mornings in Pattaya paired with gilded temples, safari parks, and river cruises in Bangkok.",
    accent: "rose",
    visual: {
      kind: "twin-city",
      title: "Twin-City Coast & Capital Split",
      subtitle: "Your hotel split evolves automatically as you slide 3N → 4N → 5N, balancing Pattaya's coastline with Bangkok's city highlights.",
      hubs: [
        {
          name: "Pattaya Coast",
          role: "Coral Island, Shows & Sea Breeze",
          tag: "1N on 3N · 2N on 4N & 5N",
          highlights: ["Coral Island (Koh Larn) by speedboat", "Alcazar Cabaret Show", "Sanctuary of Truth & Nong Nooch Garden", "Floating Market & Walking Street"],
        },
        {
          name: "Bangkok Capital",
          role: "Temples, River Cruises & Shopping",
          tag: "2N on 3N & 4N · 3N on 5N",
          highlights: ["Grand Palace, Wat Arun & Wat Pho", "Chao Phraya River Dinner Cruise", "Safari World & SEA LIFE Ocean World", "MBK, Pratunam, Chinatown & Asiatique"],
        },
      ],
    },
    localFlavours: [
      { name: "Chao Phraya Illuminated River Dining", detail: "Glide past glowing Wat Arun while enjoying Thai & international buffet favourites." },
      { name: "Mango Sticky Rice & Thai Iced Tea", detail: "Sweet ripe mango over warm coconut sticky rice — unbeatable at Chinatown or Asiatique." },
      { name: "Pad Thai & Pattaya Seafood Grills", detail: "Wok-tossed noodles and fresh coastal barbecue near Pattaya Beach & night markets." },
    ],
    insiderTip: {
      title: "100% Customisable Land Package · Temple Dress Code",
      body: "Every Thailand plan is a flexible land package (return flights excluded) — swap attractions, upgrade hotels, or pick SIC vs private transfers on WhatsApp. Pack covered shoulders/knees for Grand Palace, Wat Pho, and Wat Arun.",
    },
  },
};
