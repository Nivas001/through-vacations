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

  "alleppey-houseboat": {
    epithet: "Venice of the East",
    telemetry: "Sea Level · Vembanad Backwaters · Kerala",
    lead: "Drift along emerald coconut-lined canals aboard your own private wooden kettuvallam houseboat with freshly cooked Kerala meals onboard.",
    accent: "teal",
    visual: {
      kind: "coastal-zones",
      title: "Three Rhythms of Vembanad Backwaters",
      subtitle: "From midday boarding and sunlit paddy canals to quiet lantern-lit mooring under the palms.",
      zones: [
        { name: "Noon Boarding & Kuttanad Canals", vibe: "Welcome drink & cruising", timing: "12:00 PM – 4:30 PM", highlight: "Board your private Deluxe houseboat, enjoy freshly cooked Kerala lunch, and glide past below-sea-level paddy fields." },
        { name: "Golden Hour Mooring & Dinner", vibe: "Tea, snacks & still water", timing: "5:00 PM – 9:00 PM", highlight: "Houseboats anchor by 5:30 PM per local backwater rules — soak in sunset silhouettes, evening tea/snacks & onboard dinner." },
        { name: "Mist Morning Cruise", vibe: "Sunrise reflection & breakfast", timing: "7:30 AM – 9:00 AM", highlight: "Wake up to mirror-calm backwaters, enjoy hot South Indian breakfast, and cruise gently back to the jetty." },
      ],
    },
    localFlavours: [
      { name: "Pearl Spot (Karimeen) Pollichathu", detail: "Alleppey's signature backwater fish marinated in spices and slow-cooked in banana leaf." },
      { name: "Traditional Onboard Kerala Sadya", detail: "Freshly steamed red matta rice, avial, sambar, thoran, and payasam cooked right in the boat galley." },
      { name: "Evening Pazham Pori & Chai", detail: "Golden crispy banana fritters served hot on deck while watching sunset over Vembanad." },
    ],
    insiderTip: {
      title: "Deluxe AC Timings & Narrow-Canal Shikara Tip",
      body: "Standard Deluxe houseboats run bedroom AC from 9:00 PM to 6:00 AM (full-time AC & Luxury upgrades available). Add an optional morning shikara canoe ride to explore narrow village waterways big houseboats can't enter.",
    },
  },

  andaman: {
    epithet: "Emerald Islands of the Bay of Bengal",
    telemetry: "IXZ Port Blair · ~2h Direct from Chennai",
    lead: "Powder-white Radhanagar sands, coral reefs teeming with fish, private inter-island ferries, and complimentary water activities across Port Blair, Havelock & Neil.",
    accent: "sky",
    visual: {
      kind: "twin-city",
      title: "Multi-Island Andaman Circuit",
      subtitle: "Slide from 3N/4D to 7N/8D to watch your Port Blair, Havelock, and Neil Island stay split expand.",
      hubs: [
        { name: "Port Blair & Outer Islands", role: "History, Water Sports & Caves", tag: "2N–4N Base · Gateway IXZ", highlights: ["Cellular Jail & Light & Sound Show", "Corbyn's Cove complimentary Jet Ski", "Ross Island, North Bay & Chidiyatapu", "Baratang Caves & Jolly Buoy (6N–7N)"] },
        { name: "Havelock & Neil Islands", role: "White Sand & Coral Reefs", tag: "1N–3N Island Stays · Private Ferry", highlights: ["Radhanagar Beach & complimentary photoshoot", "Elephant Beach complimentary snorkelling", "Kalapathar turquoise coastline", "Neil Island Natural Bridge & 3 beaches"] },
      ],
    },
    localFlavours: [
      { name: "Freshly Grilled Andaman Snapper & Lobster", detail: "Beachfront cafés on Havelock serve the day's catch straight off local boats." },
      { name: "Tender Island Coconuts at Radhanagar", detail: "Ice-cold sweet green coconuts right after a sunset swim at Beach No. 7." },
      { name: "Port Blair Seafood & South Indian Filter Coffee", detail: "Easy, comforting coastal South Indian and Bengali flavours around Aberdeen Bazaar." },
    ],
    insiderTip: {
      title: "Group Savings & Ferry Schedule Tip",
      body: "Travelling as 4 or 6 adults drops per-person rates significantly (Standard 3N/4D starts at ₹9,999/person for 6 Pax). Keep original photo IDs handy for Makruzz / Green Ocean ferry check-in, and book early for Jolly Buoy & Baratang permits.",
    },
  },

  goa: {
    epithet: "Sun, Forts & Coastal Freedom",
    telemetry: "GOI / GOX · Konkan Coast · Self-Drive or AC Car",
    lead: "Zip along palm-lined North Goa beach roads on a self-drive bike or relax in a private AC car across Old Goa's UNESCO churches, Panjim, and Dudhsagar Falls.",
    accent: "amber",
    visual: {
      kind: "coastal-zones",
      title: "Three Sides of Goa",
      subtitle: "From buzzing North Goa sunsets to serene South Goa heritage and Western Ghats waterfalls.",
      zones: [
        { name: "North Goa Beaches & Forts", vibe: "Cafés, cliffs & nightlife", timing: "Days 1–2 · Every Plan", highlight: "Fort Aguada, Sinquerim, Candolim, Calangute, Baga, Anjuna, Vagator & Chapora Fort sunset." },
        { name: "Old Goa & Panjim Heritage", vibe: "UNESCO churches & Latin quarter", timing: "Day 3 · 3N/4D & 4N/5D", highlight: "Basilica of Bom Jesus, Se Cathedral, Dona Paula Viewpoint, Miramar Beach & Panjim markets." },
        { name: "Colva Coast & Dudhsagar Falls", vibe: "Quiet sands & jungle waterfall", timing: "Day 4 · 4N/5D", highlight: "Relaxed South Goa shoreline plus Dudhsagar Waterfalls excursion & optional spice plantation." },
      ],
    },
    localFlavours: [
      { name: "Authentic Goan Fish Curry Thali", detail: "Tangy kokum-coconut curry, kingfish rava fry, and steamed rice at local Panjim kitchens." },
      { name: "Bebinca & Serradura Desserts", detail: "Layered traditional Goan coconut pudding and chilled sawdust cream in Old Goa cafés." },
      { name: "Beach Shack Seafood & Roasted Cashews", detail: "Pick up fresh salted and pepper-roasted Goan cashews from Panjim municipal market." },
    ],
    insiderTip: {
      title: "Self-Drive Bike vs Private AC Car",
      body: "Couples and friend groups love the Self-Drive Bike mode (bring a valid driving licence; fuel & rental deposit paid directly). Families and 4N/5D trips with Dudhsagar or airport pickups are far smoother in a Private AC Car.",
    },
  },

  lakshadweep: {
    epithet: "India's Unspoiled Coral Lagoon",
    telemetry: "AGX Agatti · 3N/4D All-Meals & Permits Included",
    lead: "Crystal-clear turquoise atolls, natural sea-turtle watching, glass-bottom boat rides to uninhabited Kalpitti Island, and zero crowds.",
    accent: "sky",
    visual: {
      kind: "coastal-zones",
      title: "Agatti & Kalpitti Coral Atoll",
      subtitle: "Every meal, island entry permit, and 4 lagoon experiences are bundled into your 3N/4D escape.",
      zones: [
        { name: "Agatti Lagoon & Snorkelling", vibe: "Waist-deep neon coral water", timing: "Day 1–2 · Included", highlight: "Airport welcome, Agatti Island sightseeing, and guided reef snorkelling in glass-clear water." },
        { name: "Kalpitti Island & Turtle Watching", vibe: "Glass-bottom boat excursion", timing: "Day 2 Evening · Included", highlight: "Cross coral reefs by glass-bottom boat to tiny Kalpitti Island and spot wild sea turtles." },
        { name: "Sunset Kayaking & Optional Scuba", vibe: "Slow lagoon bliss", timing: "Day 3 · Included + Optional", highlight: "Morning optional scuba diving, included island lunch, and golden-hour lagoon kayaking." },
      ],
    },
    localFlavours: [
      { name: "Lakshadweep Coconut Tuna Curry", detail: "Freshly caught island tuna simmered in roasted coconut and curry leaves." },
      { name: "Kilanji & Sweet Coconut Rice", detail: "Delicate Malabar-influenced island pancakes served with jaggery-coconut milk." },
      { name: "Morning & Evening Island Tea", detail: "Included daily with local snacks right beside the breezy lagoon." },
    ],
    insiderTip: {
      title: "Permits Included · Book Early for Agatti Flights",
      body: "Through Vacations handles your mandatory Lakshadweep entry permits and heritage fees (send Aadhaar/Passport & photo early). Flights into Agatti (AGX) via Kochi have limited seats, so lock your dates ahead!",
    },
  },

  manali: {
    epithet: "Himalayan Snow, Pines & Mountain Passes",
    telemetry: "2,050 m → 3,100 m · Delhi to Delhi · Breakfast + Dinner",
    lead: "Ancient cedarwood temples, steaming Vashisht hot springs, Solang Valley snowfields, and the high-altitude Atal Tunnel into Sissu.",
    accent: "indigo",
    visual: {
      kind: "elevation",
      title: "Himalayan Ascent · Delhi to Sissu",
      subtitle: "Climb from Delhi's plains along the Beas River up through the 9 km Atal Tunnel into Lahaul.",
      stops: [
        { name: "Delhi Start", elevationM: 216, tag: "Overnight AC Volvo or Private AC Car pickup" },
        { name: "Kullu Valley", elevationM: 1279, tag: "Day 4 · Beas River, shawls & optional rafting" },
        { name: "Manali Town", elevationM: 2050, tag: "Hadimba Temple, Vashisht Hot Springs & Mall Road" },
        { name: "Solang Valley", elevationM: 2560, tag: "Snowfields, ropeway, skiing & paragliding" },
        { name: "Atal Tunnel", elevationM: 3100, tag: "Sissu Valley & high Himalayan peaks (4N/5N)" },
      ],
    },
    localFlavours: [
      { name: "Steaming Himachali Siddu", detail: "Stuffed wheat dumplings drizzled with desi ghee and walnut chutney along Mall Road." },
      { name: "Fresh Himalayan River Trout", detail: "Pan-seared Beas River trout served in Old Manali's cozy wood-fired cafés." },
      { name: "Hot Tibetan Thukpa & Momos", detail: "Unbeatable chilly-evening fuel after returning from Solang Valley snow." },
    ],
    insiderTip: {
      title: "AC Volvo vs Private Car · Snow Season Note",
      body: "Both modes include daily hotel breakfast AND dinner! AC Volvo is the best budget option for couples and friend groups; Private AC Car offers door-to-door Delhi comfort for families. Atal Tunnel & Sissu access depends on snowfall advisories.",
    },
  },

  munnar: {
    epithet: "Endless Emerald Tea Carpets",
    telemetry: "1,532 m → 1,880 m · Kannan Devan Hills · Kerala",
    lead: "Cascade past Cheeyappara & Valara waterfalls into rolling Western Ghats tea estates, misty reservoirs, Nilgiri Tahr peaks, and cloud-kissed Top Station.",
    accent: "emerald",
    visual: {
      kind: "elevation",
      title: "Western Ghats Tea Ridge Climb",
      subtitle: "Explore by adventurous local Munnar jeep or door-to-door private AC car from Kochi.",
      stops: [
        { name: "Kochi Gateway", elevationM: 10, tag: "Optional Kochi Airport / Rail AC Car pickup" },
        { name: "Cheeyappara", elevationM: 700, tag: "7-tier waterfall & Valara Falls on Kochi route" },
        { name: "Munnar Town", elevationM: 1532, tag: "Tea Museum, Blossom Park & Pothamedu views" },
        { name: "Mattupetty", elevationM: 1700, tag: "Dam reservoir, Echo Point & Kundala Lake" },
        { name: "Top Station", elevationM: 1880, tag: "Border ridge & sweeping cloud-sea valley views" },
      ],
    },
    localFlavours: [
      { name: "Freshly Plucked Kannan Devan Tea", detail: "Sample white, green, and spiced cardamom teas straight from the Tea Museum." },
      { name: "Munnar Homemade Spiced Chocolates", detail: "Locally crafted dark, cardamom, and roasted-almond bars in town." },
      { name: "Flaky Malabar Parotta & Stew", detail: "Warm Kerala coconut stew and hot masala chai on misty hill evenings." },
    ],
    insiderTip: {
      title: "Eravikulam Park Season & Best Pickup Choice",
      body: "Already taking an overnight bus to Munnar? Pick the Munnar Jeep Package (Group 6+ starts at just ₹3,999!). Flying into Kochi (COK)? Choose the Kochi AC Car mode to include Cheeyappara & Valara Waterfalls en route.",
    },
  },

  bali: {
    epithet: "Island of the Gods · Beaches, Volcanoes & Rice Terraces",
    telemetry: "IDR · UTC+8 · 9 Plans (Couple, Family & Friends)",
    lead: "Split your stay between lively Kuta coastlines and emerald Ubud jungles — with Nusa Penida cliffs, Bali Swing, Uluwatu Kecak fire dance, and rafting.",
    accent: "emerald",
    visual: {
      kind: "twin-city",
      title: "Coast & Jungle Split · Kuta to Ubud",
      subtitle: "Slide 3N → 4N → 5N to see your Kuta beach and Ubud highland stay split update automatically.",
      hubs: [
        { name: "Kuta, Uluwatu & Nusa Penida", role: "Beaches, Cliffs & Water Sports", tag: "2N–3N Base · Coastal Energy", highlights: ["Nusa Penida Kelingking & Broken Beach", "Uluwatu Temple & Kecak Fire Dance", "Tanjung Benoa Jet Ski, Banana Boat & Parasailing", "Kuta & Seminyak sunsets & beach clubs"] },
        { name: "Ubud & Kintamani Highlands", role: "Rice Terraces, Waterfalls & Volcanoes", tag: "Day Trip (3N) · 1N–3N Stay (4N/5N)", highlights: ["Tegalalang Rice Terrace & Bali Swing", "Tegenungan Waterfall & Ubud Art Market", "Ayung River Rafting & Couple's Spa", "Kintamani Volcano & Mount Batur Sunrise Trek"] },
      ],
    },
    localFlavours: [
      { name: "Nasi Goreng & Balinese Satay", detail: "Fragrant wok-fried rice with smoky grilled skewers and spicy sambal matah." },
      { name: "Ubud Plantation Coffee Tasting", detail: "Sample spiced Bali arabica, ginger tea, and rosella infusions overlooking terraced valleys." },
      { name: "Tropical Smoothie Bowls & Jimbaran Seafood", detail: "Vibrant dragonfruit bowls in Ubud cafés and grilled seafood along coastal beaches." },
    ],
    insiderTip: {
      title: "Indonesia e-VOA & Bali Tourist Levy",
      body: "All 9 Bali plans are land packages with private mainland transfers (flights excluded). Indian citizens can obtain Indonesia Visa-on-Arrival (e-VOA) plus the mandatory Bali Tourist Levy — our desk sends you the exact pre-trip links.",
    },
  },

  dubai: {
    epithet: "Future Skylines Meets Golden Desert",
    telemetry: "AED · UTC+4 · ~4h 30m Direct from Chennai",
    lead: "Ascend Burj Khalifa's 124th floor, dine aboard a Dubai Creek Dhow, bash golden desert dunes with BBQ, and marvel at Abu Dhabi's Sheikh Zayed Grand Mosque.",
    accent: "amber",
    visual: {
      kind: "wildlife-heritage",
      title: "Four Worlds of the Emirates",
      subtitle: "Every Dubai package includes Burj Khalifa 124th Floor, Dhow Creek Cruise Dinner, Desert Safari BBQ, SIM & basic insurance.",
      pillars: [
        { name: "Downtown & Burj Khalifa", area: "Day 2 · Included", tag: "Iconic Skyline", note: "Half-day city tour past Burj Al Arab & Palm Jumeirah culminating in Burj Khalifa 124th Floor & Dubai Mall Fountains." },
        { name: "Golden Desert Safari", area: "Day 3 · Included", tag: "Dunes & BBQ", note: "4×4 dune bashing, sunset photography, camel ride, sandboarding, live shows & BBQ buffet dinner." },
        { name: "Dubai Creek & Old Souks", area: "Day 1 & Day 5 (5N)", tag: "Waterfront & Gold", note: "Illuminated Dhow Creek buffet cruise on arrival night plus Dubai Frame & Gold Souk on 5N/6D." },
        { name: "Abu Dhabi Grand Mosque", area: "Day 4 · 4N & 5N", tag: "Capital Day Trip", note: "Full-day Abu Dhabi excursion covering white-marble Sheikh Zayed Grand Mosque, Emirates Palace & Corniche." },
      ],
    },
    localFlavours: [
      { name: "Crispy Cheese Kunafa & Arabic Coffee", detail: "Warm pistachio-topped pastry in Deira & Old Dubai paired with cardamom qahwa." },
      { name: "Authentic Shawarma & Desert BBQ Grill", detail: "Smoky Arabic mezzes, falafel, and charcoal grills included on your Desert Safari night." },
      { name: "Abu Dhabi Dates Market", detail: "Taste stuffed Medjool dates with almonds, pistachios, and saffron on your Day 4 tour." },
    ],
    insiderTip: {
      title: "SIM & Insurance Included · Visa & Tourism Dirham Note",
      body: "Every Dubai plan bundles a complimentary SIM card and basic travel insurance. UAE tourist visa (we assist!), international flights, and the small per-night Tourism Dirham hotel fee are separate. Modest covered attire is required at Sheikh Zayed Grand Mosque.",
    },
  },

  maldives: {
    epithet: "Lagoon Blue & Private Overwater Decks",
    telemetry: "MVR · UTC+5 · Speedboat Transfers + Half Board",
    lead: "Don't choose between sandy island palms and an overwater villa — experience both in one seamless Half-Board couple split stay with return speedboats.",
    accent: "sky",
    visual: {
      kind: "twin-city",
      title: "Island Resort + Overwater Villa Split",
      subtitle: "Slide between 3N/4D and 4N/5D to compare 1 Night vs 2 Nights in your private Water Villa.",
      hubs: [
        { name: "Island Beach Resort", role: "White Sand, Pool & Reef Access", tag: "First 2 Nights · Half Board", highlights: ["Malé Airport welcome & speedboat transfer", "Soft sandy beaches & turquoise house reef", "Daily breakfast & daily dinner included", "Resort pool, sunset lounge & optional water sports"] },
        { name: "Overwater Villa", role: "Private Lagoon Deck & Steps to Sea", tag: "1N (3N/4D) · 2N (4N/5D)", highlights: ["Seamless inter-villa transfer on Day 3", "Private sun deck perched over clear lagoon", "Wake up to sunrise water panoramas", "Optional couple spa & private romantic dining"] },
      ],
    },
    localFlavours: [
      { name: "Maldivian Mas Huni Breakfast", detail: "Shredded smoked tuna tossed with fresh coconut, lime, and chilli served with warm roshi." },
      { name: "Oceanfront Buffet Dinners", detail: "Both breakfast and dinner are included every single day across your resort and water villa." },
      { name: "Sunset Lagoon Mocktails", detail: "Fresh tropical passion-fruit and coconut coolers overlooking the horizon." },
    ],
    insiderTip: {
      title: "Fully Customisable Split Stay",
      body: "Want 3 nights in a Water Villa, All-Inclusive meal plan, or a scenic Seaplane resort? Both split-stay packages are 100% customisable — Green Tax and return Malé speedboats are already built into these rates!",
    },
  },

  "phu-quoc": {
    epithet: "Vietnam's Pearl Island · Visa-Free Paradise",
    telemetry: "VND · UTC+7 · North + South Island Split Stay",
    lead: "Ride the world's longest over-sea cable car to Hon Thom, explore VinWonders & Vinpearl Safari, wander Venice-style Grand World canals, and catch fiery island sunsets.",
    accent: "rose",
    visual: {
      kind: "twin-city",
      title: "North Parks + South Island Split",
      subtitle: "Every itinerary splits your stay between North Phu Quoc's theme parks and South Phu Quoc's cable-car coast.",
      hubs: [
        { name: "North Phu Quoc", role: "Theme Parks, Safari & Venice Canals", tag: "2N (3N/4D) · 3N (4N/5D)", highlights: ["VinWonders Phu Quoc theme park ticket included", "Vinpearl Safari wildlife park included", "Grand World Venice-style canals (4N/5D)", "Private airport pickup & SIM card included"] },
        { name: "South Phu Quoc", role: "Cable Car, Pagoda & Pearls", tag: "Final Night · Coastal Finale", highlights: ["Hon Thom Round-trip Sea Cable Car included", "Oceanfront Ho Quoc Pagoda visit", "Phu Quoc Pearl Cultural Area", "Private transfer straight to PQC Airport"] },
      ],
    },
    localFlavours: [
      { name: "Vietnamese Pho & Crispy Banh Mi", detail: "Aromatic herb broths and crusty baguettes fresh from island cafés." },
      { name: "Phu Quoc Pepper, Pearls & Seafood Night Market", detail: "Famous worldwide for aromatic red peppercorns and grilled sea-urchin & prawns." },
      { name: "Iced Vietnamese Egg & Coconut Coffee", detail: "Rich dark-roast robusta whipped with sweet condensed milk or coconut cream." },
    ],
    insiderTip: {
      title: "30-Day Visa Exemption & All Big Tickets Included",
      body: "VinWonders, Vinpearl Safari, Hon Thom Round-trip Cable Car, a complimentary SIM card, AND travel insurance are all bundled in! Direct international arrivals to Phu Quoc (PQC) enjoy a 30-day Vietnam visa exemption (we verify your exact flight routing).",
    },
  },

  "sri-lanka": {
    epithet: "Teardrop Island · Ancient Rocks, Tea Trains & Coast",
    telemetry: "LKR · UTC+5:30 · ~1h 30m Direct from Chennai",
    lead: "Climb 5th-century Sigiriya Lion Rock, step inside Kandy's Temple of the Tooth, wind through Nuwara Eliya & Ella tea mist, and unwind along Bentota & Galle Fort.",
    accent: "emerald",
    visual: {
      kind: "elevation",
      title: "Sri Lanka Island-to-Highland Elevation",
      subtitle: "Your private English-speaking chauffeur connects coastal forts, UNESCO rock fortresses, and 1,868 m tea peaks.",
      stops: [
        { name: "Bentota & Galle", elevationM: 12, tag: "Golden beaches & Dutch UNESCO Galle Fort" },
        { name: "Sigiriya Rock", elevationM: 349, tag: "5th-century Lion Rock citadel & Dambulla Caves" },
        { name: "Kandy Hills", elevationM: 500, tag: "Temple of the Tooth, Kandy Lake & Botanical Garden" },
        { name: "Ella Valley", elevationM: 1041, tag: "Day 4 (5N) · Nine Arch Bridge & Little Adam's Peak" },
        { name: "Nuwara Eliya", elevationM: 1868, tag: "'Little England' tea plantations & Gregory Lake" },
      ],
    },
    localFlavours: [
      { name: "Single-Origin Ceylon Tea", detail: "Sip high-grown orange pekoe right at a working Nuwara Eliya tea factory." },
      { name: "Sri Lankan Egg Hoppers & Kottu Roti", detail: "Crispy bowl-shaped coconut pancakes and sizzling spiced flatbread stir-fry." },
      { name: "Galle Fort Artisan Gelato & Cinnamon", detail: "Stroll cobblestone ramparts with fresh passion-fruit gelato and true Ceylon cinnamon." },
    ],
    insiderTip: {
      title: "90-Minute Hop from Chennai · Scenic Blue Train Tip",
      body: "Sri Lanka is one of the easiest international holidays from South India (~1.5h direct flight to Colombo). On the 5N/6D plan, tell us early if you want reserved seats on the iconic Nuwara Eliya → Ella blue hill train while your chauffeur carries your luggage!",
    },
  },
};
