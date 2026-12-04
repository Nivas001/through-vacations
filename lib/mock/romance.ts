export type Vibe = "water" | "snow" | "culture" | "green";

export type DateIdea = { title: string; when: "Morning" | "Afternoon" | "Sunset" | "Night" | "All day"; text: string };

export type Romance = {
  slug: string;
  /** Short line that sells the feeling, not the logistics. */
  line: string;
  vibes: Vibe[];
  /** Things a couple can do together, written as small scenes. */
  dates: DateIdea[];
  /** Little touches we can usually arrange on request. Confirmed in your quote. */
  touches: string[];
  /** A plain, honest note a couple should know before choosing. */
  honest: string;
  /** Not suited to some occasions. */
  notBabymoon?: boolean;
};

/** Romantic angle for each destination. Plans are confirmed in your personal quote. */
export const romance: Romance[] = [
  {
    slug: "maldives",
    line: "A whole island with nothing to do but each other.",
    vibes: ["water"],
    dates: [
      { title: "Sandbank for two", when: "Afternoon", text: "A small boat drops you on a ribbon of white sand in the middle of the lagoon. Bring a picnic, swim in water so clear it looks painted and leave when the tide asks you to." },
      { title: "Snorkel the house reef together", when: "Morning", text: "Wade in from the beach, put your faces in the water and follow the same turtle. It is the easiest first adventure you will ever share." },
      { title: "Dinner with your feet in the sand", when: "Night", text: "A table set on the beach, lanterns, the sound of the sea. This is the evening everyone remembers when they describe the trip." },
      { title: "Sunrise from the water villa deck", when: "Morning", text: "Coffee, a hammock and the lagoon turning from grey to gold. Do absolutely nothing until breakfast." },
      { title: "A couples' spa, as slow as you like", when: "Afternoon", text: "Treatments in a sea-facing room, side by side. A good way to use one of the quiet afternoons the islands hand you." },
    ],
    touches: ["Flower and towel decoration in your villa", "Private beach dinner", "Sunset cruise or sandbank picnic", "A cake or surprise for an anniversary"],
    honest: "Resorts sit on their own islands, so the trip is quiet by design. If you want nightlife or markets, mix it with a night in Malé or choose another destination.",
  },
  {
    slug: "kashmir",
    line: "Snow-capped mountains, still water and one shared blanket.",
    vibes: ["snow", "green"],
    dates: [
      { title: "A shikara at sundown", when: "Sunset", text: "Cushions, a canopy and a boatman who knows when to stop talking. Dal Lake goes copper and the mountains turn violet. Bring a shawl." },
      { title: "A night on a houseboat", when: "Night", text: "Carved cedar ceilings, a window onto the water and a wazwan dinner. It feels like staying inside an old story." },
      { title: "The Gulmarg gondola", when: "All day", text: "The ride lifts you into a different season. In winter it is snow and laughter, in summer it is meadows and wildflowers." },
      { title: "Walk the Mughal gardens", when: "Morning", text: "Fountains, chinar trees and terraces built for exactly this: slow walks with someone you like. Go early before the tour buses." },
      { title: "Pahalgam by the river", when: "Afternoon", text: "A pony ride, a riverside picnic and a lot of blue water. Pahalgam is the soft day of the trip." },
    ],
    touches: ["Houseboat night with a candlelit dinner", "Traditional Kashmiri dress photoshoot", "Warm room set-up and flowers", "A private shikara slot at sunset"],
    honest: "Weather and road conditions decide a lot in Kashmir. We build slack into the days and tell you honestly which months suit snow and which suit meadows.",
  },
  {
    slug: "bali",
    line: "Jungle mornings, temple sunsets and a pool that is yours.",
    vibes: ["green", "water", "culture"],
    dates: [
      { title: "Rice terraces at first light", when: "Morning", text: "Beat the crowds to the terraces near Ubud. Mist, palms, green on green. Finish with coffee overlooking the valley." },
      { title: "A private pool breakfast", when: "Morning", text: "Breakfast floating on the water, flowers on top. It is on every Bali wish list for a reason." },
      { title: "Sunset at a sea temple", when: "Sunset", text: "Waves around the rock, a sky going orange and a small crowd all looking the same way. Arrive early for a good spot." },
      { title: "A cooking class for two", when: "Afternoon", text: "Shop in the market, grind the spice paste and eat what you made. Funnier and more romantic than it sounds." },
      { title: "A candlelit dinner above the jungle", when: "Night", text: "A table at the edge of a ravine, frogs and fireflies for background music. Dress up a little." },
    ],
    touches: ["Flower bath or villa decoration", "Floating breakfast", "Couples' massage", "A private driver for the full trip"],
    honest: "Bali traffic is real. Staying in one or two bases and using a private driver makes the trip calmer than hopping between many places.",
  },
  {
    slug: "munnar-alleppey",
    line: "Tea hills in the morning, a houseboat for two by afternoon.",
    vibes: ["green", "water"],
    dates: [
      { title: "Tea estates in the mist", when: "Morning", text: "Walk between rows of tea with the clouds at your knees. Chai tastes better when it is brewed ten steps from where it grew." },
      { title: "A lakeside evening", when: "Sunset", text: "Mattupetty lake at golden hour, a paddle boat and nowhere to be. The cool air does the rest." },
      { title: "A private houseboat", when: "All day", text: "Your own boat, a cook and a canopy. Drift past villages while lunch is made in the galley." },
      { title: "A Kerala meal on the water", when: "Afternoon", text: "Fish curry, banana-leaf rice and a slow canal. A very good way to start a long afternoon nap." },
      { title: "Fort Kochi at night", when: "Night", text: "Old streets, lit-up cafés and sea air. Hold hands, get a little lost." },
    ],
    touches: ["Houseboat with a candlelit dinner", "Flower decoration in your room", "Ayurvedic couples' massage", "A cake for an anniversary"],
    honest: "Houseboat air-conditioning usually runs only at night, and monsoon months suit some couples more than others. We will match the month to your taste.",
  },
  {
    slug: "udaipur-jaipur",
    line: "Palaces on a lake, a sky full of lanterns, a story to retell.",
    vibes: ["culture"],
    dates: [
      { title: "Lake Pichola at golden hour", when: "Sunset", text: "A boat ride with the City Palace glowing and the lake going gold. Udaipur is built for this exact moment." },
      { title: "A rooftop dinner facing the palace", when: "Night", text: "Candles, a lit-up skyline and slow service. Book early. The good tables go first." },
      { title: "Amber Fort at dawn", when: "Morning", text: "Climb up while the light is soft and the crowds are not. The walls change colour as the sun comes up." },
      { title: "A block-print workshop together", when: "Afternoon", text: "Press your own pattern on cloth in a family studio. You leave with a keepsake you actually made." },
      { title: "Wander the pink bazaars", when: "Afternoon", text: "Bangles, jutis, spices. Get lost, bargain gently and share a lassi." },
    ],
    touches: ["Heritage hotel with a lake view", "Rooftop candlelight dinner", "Traditional dress photoshoot", "Cultural evening with folk music"],
    honest: "Summer afternoons are properly hot. Winter and early spring are kindest, and we plan outdoor time for mornings and evenings.",
  },
  {
    slug: "andaman",
    line: "White sand, clear water and a beach that is mostly yours.",
    vibes: ["water"],
    dates: [
      { title: "Radhanagar at sunset", when: "Sunset", text: "A long, wide, quiet beach with a bright sky. Walk it barefoot together and watch the colours change." },
      { title: "Snorkel at Elephant Beach", when: "Morning", text: "Boat out, masks on, a reef full of colour a few strokes from the sand. A good first underwater date." },
      { title: "Kayak among the mangroves", when: "Morning", text: "Quiet water, tangled roots and egrets. Paddle slowly and talk quietly." },
      { title: "A beach dinner at a quiet shack", when: "Night", text: "Grilled fish, bare feet and a sky that goes on forever. Keep your phone in your bag." },
      { title: "Cellular Jail and the light show", when: "Night", text: "Not romantic, but moving, and the kind of thing couples talk about after the trip." },
    ],
    touches: ["Candlelit beach dinner", "Underwater photoshoot", "Room decoration", "A private cruise or a quiet beach day"],
    honest: "Ferries and sea conditions set the rhythm in the Andamans. We build a flexible plan and tell you early if the sea says no.",
  },
  {
    slug: "coorg",
    line: "Coffee hills, cool mornings and an evening just for two.",
    vibes: ["green"],
    dates: [
      { title: "A sunrise jeep safari", when: "Morning", text: "Wake before the birds, climb into a jeep and watch the hills turn gold. The best way to earn breakfast." },
      { title: "A candlelit dinner with wine", when: "Night", text: "A table set for two among the coffee bushes, lanterns and low music. Our Coorg package includes one evening like this." },
      { title: "A waterfall walk", when: "Afternoon", text: "Abbey Falls, the sound of water and a short walk back for chai. Gentle enough for any pace." },
      { title: "Coffee estate tasting", when: "Morning", text: "Learn how your cup is made, from plant to roast. Buy a bag for the road home." },
      { title: "A blanket, a book and a balcony", when: "All day", text: "Coorg rewards doing nothing well. Plan one slow day. You will not regret it." },
    ],
    touches: ["Candlelit dinner with wine", "Bonfire evening", "Room decoration", "A private estate stay"],
    honest: "Roads wind a lot, so travel days can be tiring if you tend to get carsick. We plan generous breaks.",
  },
  {
    slug: "pondicherry",
    line: "Pastel streets, sea breeze and long lunches.",
    vibes: ["culture", "water"],
    dates: [
      { title: "Sunrise on the Promenade", when: "Morning", text: "Walk the seafront before the heat, then find a café for filter coffee. A calm beginning for any couple." },
      { title: "Cycle through the French Quarter", when: "Morning", text: "Yellow walls, bougainvillea and quiet lanes. Stop whenever something looks pretty, which is often." },
      { title: "A long lunch in a courtyard cafe", when: "Afternoon", text: "A shaded garden, crusty bread and nowhere to be. Share too much dessert." },
      { title: "Auroville, softly", when: "Afternoon", text: "Visit the Matrimandir viewpoint and wander the green lanes nearby. Different from anything else in town." },
      { title: "A seafood dinner by the sea", when: "Night", text: "Grilled fish, a breeze and music from a nearby place. Take the slow way home." },
    ],
    touches: ["Heritage villa stay", "Candlelit rooftop dinner", "Bike tour for two", "A sunrise photo walk"],
    honest: "Pondicherry is small. It is perfect for a short getaway, and for a longer honeymoon it works best as the first or last stop.",
  },
  {
    slug: "chikkamagaluru",
    line: "Shaded coffee slopes, silent lakes and cloud-top peaks.",
    vibes: ["green"],
    dates: [
      { title: "Hirekolale Lake at golden hour", when: "Sunset", text: "Still water reflecting the Western Ghats ridges with almost no noise around you. Bring jackets and hot estate coffee." },
      { title: "Morning mist at Mullayanagiri", when: "Morning", text: "Climb Karnataka's highest peak early before the clouds thicken — wind, green valleys, and crisp highland air." },
      { title: "Walk an Arabica coffee estate", when: "Afternoon", text: "Stroll beneath silver oaks and pepper vines, smell freshly roasted beans, and buy a bag straight from the hills." },
      { title: "4×4 jeep ride to Jhari Falls", when: "Afternoon", text: "A bumpy, laughing estate ride ending at a cold white cascade tucked deep inside the forest." },
    ],
    touches: ["Estate homestay or hill resort upgrade", "Private bonfire evening", "Guided coffee tasting", "Room flower setup"],
    honest: "Peaks like Mullayanagiri can get foggy in monsoon afternoons. Starting mornings early gives you the clearest views.",
  },
  {
    slug: "kodaikanal",
    line: "Pine mist, cliffside walks and quiet alpine meadows.",
    vibes: ["green"],
    dates: [
      { title: "Tandem cycling around Kodaikanal Lake", when: "Morning", text: "Pedal the misty 5 km star-shaped loop, stop for hot buttered corn, and take a slow rowboat onto the water." },
      { title: "Walk Coaker's Walk above the clouds", when: "Afternoon", text: "A narrow cliffside promenade where valleys disappear into white mist and reappear minutes later." },
      { title: "Pine Forest & Pillar Rocks", when: "Afternoon", text: "Tall silent pines, cool earth, and dramatic 122-metre granite spires rising from the gorge." },
      { title: "Escape to Poombarai & Mannavanur", when: "All day", text: "Leave town behind for terraced garlic hillsides and peaceful alpine meadows by Mannavanur Lake." },
    ],
    touches: ["Valley-view room upgrade", "Bonfire night", "Homemade chocolate & artisan cheese hamper", "Private lakeside transfer"],
    honest: "Weekends near Kodaikanal Lake get busy; the 2N/3D plan's Day 3 drive to Poombarai and Mannavanur is where the real quiet lives.",
  },
  {
    slug: "malaysia",
    line: "Glowing twin towers by night, cool highland clouds by day.",
    vibes: ["culture", "green"],
    dates: [
      { title: "KLCC Park fountain show at night", when: "Night", text: "Watch the Petronas Twin Towers light up over the reflecting pool with a cool evening breeze." },
      { title: "Glide above the rainforest to Genting", when: "Morning", text: "Take the Awana SkyWay cable car over emerald mountain canopies up to 1,760 metres." },
      { title: "Sunset from KL Tower Observation Deck", when: "Sunset", text: "See the entire Kuala Lumpur skyline shift from gold to electric neon from 360° above the city." },
      { title: "Lakeside walk in Putrajaya", when: "Afternoon", text: "Rose-tinted Putra Mosque mirrored across a calm lake — serene and unhurried." },
    ],
    touches: ["4-star Kuala Lumpur hotel upgrade", "Skyline rooftop dinner reservation", "Overnight Genting Highlands resort stay", "Private airport & city car"],
    honest: "Every Malaysia plan is a land package (flights excluded). Book early if you want Petronas Skybridge observation slots.",
  },
  {
    slug: "bangkok-pattaya",
    line: "Turquoise island mornings, golden temples and candlelit river cruises.",
    vibes: ["water", "culture"],
    dates: [
      { title: "Speedboat out to Coral Island (Koh Larn)", when: "Morning", text: "Trade city buzz for clear turquoise bays, white sand, and slow swims off Pattaya." },
      { title: "Golden hour at the Sanctuary of Truth", when: "Afternoon", text: "An extraordinary hand-carved wooden pavilion perched right above the sea." },
      { title: "Chao Phraya River Dinner Cruise", when: "Night", text: "Drift past glowing Wat Arun and the Grand Palace over dinner and live music on the water." },
      { title: "Couple spa & beachside dinner in Pattaya", when: "Night", text: "Unwind with an optional Thai aromatherapy massage followed by fresh seafood by the waves." },
    ],
    touches: ["Romantic beachside dinner add-on", "Thai couples' spa booking", "4-star / 5-star beachfront upgrade", "Private BKK–Pattaya transfers"],
    honest: "Traffic in Bangkok can be lively — our 4N/5D and 5N/6D splits give you far more breathing room between Pattaya and the capital.",
  },
  {
    slug: "alleppey-houseboat",
    line: "One private wooden deck, emerald canals and Kerala feasts cooked onboard.",
    vibes: ["water", "green"],
    dates: [
      { title: "Afternoon cruise through Kuttanad canals", when: "Afternoon", text: "Glide past coconut palms and emerald paddy fields while your crew serves hot banana fritters and tea on the upper deck." },
      { title: "Anchored sunset on Vembanad Lake", when: "Sunset", text: "At 5:30 PM the boat drops anchor in still water — lantern light, gentle ripples, and total quiet." },
      { title: "Candlelit Kerala dinner on deck", when: "Night", text: "Freshly cooked karimeen fry, appam, and curries straight from the boat's kitchen with the breeze off the lagoon." },
      { title: "Misty morning backwater cruise", when: "Morning", text: "Wake to bird calls and fishermen paddling past in wooden canoes over filter coffee before checkout." },
    ],
    touches: ["Honeymoon flower bed & cake", "Candlelit upper-deck dinner", "Kochi Airport private AC pickup", "Premium or luxury houseboat upgrade"],
    honest: "By Kerala tourism rules, houseboats anchor from 5:30 PM to 8:00 AM so local fishermen can lay nets; Deluxe AC runs 9 PM – 6 AM (upgrade to Premium for 24-hour AC).",
  },
  {
    slug: "lakshadweep",
    line: "Untouched coral lagoons, neon-blue reefs and starlit atoll nights.",
    vibes: ["water"],
    dates: [
      { title: "Boat ride to Kalpitti Rocky Island", when: "Afternoon", text: "Cross translucent turquoise shallows to a tiny uninhabited coral islet where the sand glows bright white." },
      { title: "Snorkeling & glass-bottom reef date", when: "Morning", text: "Float hand-in-hand above parrotfish, sea turtles, and live coral gardens minutes off Agatti's shore." },
      { title: "Bangaram & Thinnakara sandbank excursion", when: "All day", text: "Spend a full day on postcard-perfect twin atolls surrounded by waist-deep crystal water." },
      { title: "Stargazing on Agatti beach", when: "Night", text: "With almost no city glow on the island, the Milky Way reflects right over the calm lagoon." },
    ],
    touches: ["Beachfront Island Resort upgrade", "Private sunset candlelight dinner", "Entry permits & documentation handled end-to-end", "Scuba diving add-on with underwater photos"],
    honest: "Lakshadweep is protected and tranquil — no nightclubs, limited mobile signal, and flights route through Kochi (COK). Entry permits are mandatory and handled by us.",
  },
  {
    slug: "manali",
    line: "Snow-dusted Himalayan ridges, cedar cafés and warm bonfire nights.",
    vibes: ["snow", "green"],
    dates: [
      { title: "Snow play & gondola views at Solang Valley", when: "Morning", text: "Spend a bright Himalayan morning amidst crisp snow slopes, cable-car views, and steaming roadside Maggi." },
      { title: "Drive through Atal Tunnel to Sissu", when: "All day", text: "Emerge from the world's longest highway tunnel above 10,000 ft into dramatic Lahaul peaks and frozen waterfalls." },
      { title: "Golden hour in Old Manali cafés", when: "Sunset", text: "Wander wooden bridges over the Beas River to live-music mountain cafés with wood-fired pizza and hot chocolate." },
      { title: "Soak in Vashisht hot springs", when: "Afternoon", text: "Warm natural sulphur springs tucked inside a quiet hillside temple village above Manali." },
    ],
    touches: ["Valley-view balcony room", "Honeymoon cake, flower bed & candlelit dinner", "Private AC car upgrade from Delhi", "Rohtang Pass permit assistance (seasonal)"],
    honest: "Snowfall is most reliable from December to February; Atal Tunnel and Solang road access always depend on live Himalayan weather and local snow advisories.",
  },
  {
    slug: "munnar",
    line: "High-altitude tea mist, whispering waterfalls and chilly mountain mornings.",
    vibes: ["green"],
    dates: [
      { title: "Walk the high tea slopes at Eravikulam", when: "Morning", text: "Crisp mountain wind, Nilgiri Tahr grazing along the ridges, and sweeping views toward Anamudi peak." },
      { title: "Quiet boat ride at Kundala Lake", when: "Afternoon", text: "A still eucalyptus-framed reservoir far quieter than town — ideal for an unhurried pedal boat ride." },
      { title: "Sunset drive past Cheeyappara & Valara Falls", when: "Afternoon", text: "If you choose Kochi pickup, your drive winds past cascading seven-tiered rainforest waterfalls." },
      { title: "Hot cardamom tea at Top Station", when: "Sunset", text: "Watch clouds drift right across the Tamil Nadu plains below from Munnar's highest lookout." },
    ],
    touches: ["Tea-valley view resort upgrade", "Private jeep sightseeing", "Candlelit mountain dinner", "Kochi Airport / Rail AC transfer"],
    honest: "Eravikulam National Park closes briefly during the Nilgiri Tahr calving season (usually Feb–Mar), so we swap in Kolukkumalai or Lakkam Waterfalls when closed.",
  },
  {
    slug: "dubai",
    line: "Champagne skylines, golden desert dunes and glittering marina nights.",
    vibes: ["culture", "water"],
    dates: [
      { title: "Dhow Creek Dinner Cruise", when: "Night", text: "Drift past illuminated heritage skylines on a traditional wooden dhow with international buffet dinner and gentle evening breeze." },
      { title: "Sunset from Burj Khalifa 124th Floor", when: "Sunset", text: "Watch the desert skyline shift from amber to glittering diamonds before stepping down for the Dubai Fountain show." },
      { title: "Red-dune Desert Safari & BBQ", when: "Sunset", text: "Golden sand dunes, camel rides, sunset portraits, and a starlit desert camp dinner with live shows." },
      { title: "Grand Mosque & Dubai Frame Views", when: "Afternoon", text: "Admire the white marble arches of Sheikh Zayed Grand Mosque in Abu Dhabi and frame Old & New Dubai from 150 metres up." },
    ],
    touches: ["4-star / 5-star Marina or Downtown upgrade", "Private desert dune dinner table", "Museum of the Future or Frame tickets", "UAE tourist visa assistance"],
    honest: "Dubai's outdoor seasons (Miracle Garden, Global Village) shine brightest from October through April; summer trips lean more toward indoor wonders.",
  },
  {
    slug: "phu-quoc",
    line: "Over-sea cable cars, coral sandbanks and Mediterranean sunsets in Vietnam.",
    vibes: ["water"],
    dates: [
      { title: "Sunset at Kiss Bridge in Sunset Town", when: "Sunset", text: "Walk out over turquoise water along Phu Quoc's iconic twin-arch bridge as the sun drops straight between the spans." },
      { title: "7.9 km sea cable car to Hon Thom", when: "Morning", text: "Soar above fishing boats and emerald coral islets on the world's longest three-wire sea cable car." },
      { title: "4-Island Speedboat snorkeling day", when: "All day", text: "Hop across May Rut, Gam Ghi, and Mong Tay islands for coral gardens, beach barbecues, and drone-worthy turquoise bays." },
      { title: "Evening gondola & light show at Grand World", when: "Night", text: "Venice-inspired canals, lantern reflections, and the free lakeside music fountain show after dark." },
    ],
    touches: ["Beachfront resort upgrade", "Sunset Town Kiss of the Sea show tickets", "Private island-hopping charter option", "30-day direct Phu Quoc visa-free guidance"],
    honest: "Direct international flights into Phu Quoc enjoy 30-day visa-free entry for Indian passports; if transiting via mainland Vietnam (Hanoi/HCMC), an e-Visa is required.",
  },
  {
    slug: "sri-lanka",
    line: "Misty Ceylon tea hills, golden shrines and unhurried Indian Ocean sunsets.",
    vibes: ["green", "culture", "water"],
    dates: [
      { title: "Evening ceremony at Kandy's Temple of the Tooth", when: "Sunset", text: "Drums, lotus blossoms, and golden lantern light reflected across Kandy Lake." },
      { title: "Tea tasting above Nuwara Eliya", when: "Morning", text: "Sip fresh single-estate Ceylon orange pekoe on a cool colonial veranda surrounded by emerald slopes." },
      { title: "Madu River mangrove boat safari", when: "Afternoon", text: "Glide quietly past cinnamon islands and shaded water tunnels near Bentota." },
      { title: "Golden hour on Bentota Beach & Galle Fort", when: "Sunset", text: "Walk centuries-old Dutch ramparts overlooking crashing turquoise waves before a seafood dinner." },
    ],
    touches: ["Boutique tea-estate bungalow upgrade", "Scenic hill-country train ticket add-on", "Private AC chauffeur-guide throughout", "Colombo & Bentota sunset dining recommendations"],
    honest: "Sri Lanka is wonderfully diverse in short drives — our 4N/5D and 5N/6D itineraries let you enjoy both cool hill country and warm south-coast beaches without rushing.",
  },
];

export const getRomance = (slug: string) => romance.find((r) => r.slug === slug);

export const occasions = [
  { id: "honeymoon", label: "Honeymoon", note: "Just married. We keep it unhurried, with the little touches you would like." },
  { id: "anniversary", label: "Anniversary", note: "Tell us the number and we will make the trip feel like a celebration." },
  { id: "babymoon", label: "Babymoon", note: "A gentler pace, shorter transfers and no high altitude. We will ask about your doctor's advice." },
  { id: "just-us", label: "Just us", note: "No occasion needed. A first trip together or a long-overdue escape." },
] as const;
