import { mapLink } from "@/lib/site";

type MapPlace = Readonly<{ query: string; id?: string }>;

const ooty = {
  "Botanical Garden": { query: "Government Botanical Garden, Ooty, Tamil Nadu", id: "ChIJfcu8W-u9qDsRj7OFxEygZH0" },
  "Doddabetta Peak": { query: "Doddabetta Peak, Tamil Nadu", id: "ChIJQ04Nnv-VqDsReeHdtrfB-qw" },
  "Dolphin's Nose": { query: "Dolphin's Nose Viewpoint, Coonoor", id: "ChIJhX91yoSVqDsRiOx7yOaz_bA" },
  "Lamb's Rock": { query: "Lamb's Rock, Coonoor", id: "ChIJl-dXHTHrqDsRF4tFz6uKz1k" },
  "Nilgiri Hills": { query: "Nilgiri Hills, India", id: "ChIJfWdMZLmVqDsRw7J05BV2aRU" },
  "Ooty Lake": { query: "Ooty Lake, Ooty", id: "ChIJA9zgdn-9qDsRk7CpOWZ_a4A" },
  "Pine Forest": { query: "Pine Forest Shooting Spot, Ooty", id: "ChIJVYDGJCG9qDsR3-bYNVH3YS0" },
  "Pykara Lake": { query: "Pykara Lake, Tamil Nadu", id: "ChIJt9pTOFSiqDsRtkeMr7JmmCM" },
  "Pykara Waterfalls": { query: "Pykara Waterfalls, Tamil Nadu", id: "ChIJ9-4YWbCjqDsR7Kni0eNOneE" },
  "Rose Garden": { query: "Government Rose Garden, Ooty", id: "ChIJy7r1FY29qDsRxqAyJRANvQc" },
  "Shooting Point": { query: "Wenlock Downs 9th Mile Shooting Point, Ooty", id: "ChIJ98wkwgqjqDsRLlaOzwcd5y0" },
  "Sim's Park": { query: "Sim's Park, Coonoor", id: "ChIJad6ITB2VqDsRZwAKvZ-PW4w" },
  "Tea Museum": { query: "The Tea Factory & The Tea Museum, Ooty", id: "ChIJjbwkQPC9qDsR_ATd9VDaHtg" },
  "Wenlock Downs": { query: "Wenlock Downs Nature Trail, Ooty", id: "ChIJy5pBKMyiqDsR4-wGNr3NmDE" },
} satisfies Record<string, MapPlace>;

const pondicherry = {
  "Arjuna's Penance": { query: "Arjuna's Penance, Mahabalipuram, Tamil Nadu", id: "ChIJab0eVamsUzoRJeeFkVstyVE" },
  "Auroville": { query: "Auroville, Tamil Nadu", id: "ChIJxQ9lgJNmUzoRMgEU8kVhy10" },
  "Bharathi Park": { query: "Bharathi Park, Puducherry", id: "ChIJSW_qs9RjUzoRmeMTilI_akg" },
  "Botanical Garden": { query: "Botanical Garden, Puducherry", id: "ChIJiYjRuINhUzoRp3qSQygfnEE" },
  "Chunnambar Boat House": { query: "Chunnambar Boat House, Puducherry", id: "ChIJOyjX1h6eVDoRnIaPI89PnAM" },
  "Krishna's Butter Ball": { query: "Krishna's Butter Ball, Mahabalipuram, Tamil Nadu", id: "ChIJyT1Z-6usUzoR4jYb_9OFaKQ" },
  "Mahabalipuram (Optional)": { query: "Mahabalipuram, Tamil Nadu", id: "ChIJxU0HMKpUUjoRP5OonJ2ZAJ0" },
  "Mahabalipuram Beach": { query: "Mahabalipuram Beach, Tamil Nadu", id: "ChIJ-wcYd6-sUzoRRezx8ORk9-g" },
  "Manakula Vinayagar Temple": { query: "Arulmigu Manakula Vinayagar Temple, Puducherry", id: "ChIJHyNdX9RjUzoRxr273LLGdWA" },
  "Matrimandir": { query: "Matrimandir, Auroville, Tamil Nadu", id: "ChIJs-bzpJNmUzoR2rEqMNsiElE" },
  "Matrimandir Viewpoint": { query: "Matrimandir Viewing Point, Auroville, Tamil Nadu", id: "ChIJPfFRgJNmUzoRT80l2FvJnaI" },
  "Pancha Rathas": { query: "Pancha Rathas, Mahabalipuram, Tamil Nadu", id: "ChIJ11_H6KisUzoR-ZoZQgcGfc0" },
  "Paradise Beach": { query: "Paradise Beach, Puducherry", id: "ChIJNRgNlBKeVDoRGzpSjNVi-Tk" },
  "Pichavaram Mangrove Forest": { query: "Pichavaram Mangrove Forest, Tamil Nadu", id: "ChIJv-IF0mTpVDoRtbo_l7a_2GU" },
  "Promenade Beach": { query: "Promenade Beach, Puducherry", id: "ChIJq_oNnCxiUzoR8fNcqLDnp_s" },
  "Rock Beach": { query: "Rock Beach, Puducherry", id: "ChIJJfOFaCBjUzoRIfJCm_X52q4" },
  "Serenity Beach": { query: "Serenity Beach, Puducherry", id: "ChIJoRP3A6ZjUzoRxMA1IxiNz9A" },
  "Shore Temple": { query: "Shore Temple, Mahabalipuram, Tamil Nadu", id: "ChIJb_2RS66sUzoRQRGblYqNEqo" },
  "Sri Aurobindo Ashram": { query: "Sri Aurobindo Ashram, Puducherry", id: "ChIJ5yDbPytiUzoRD2ZGY-0faC4" },
  "Thillai Nataraja Temple": { query: "Thillai Nataraja Temple, Chidambaram, Tamil Nadu", id: "ChIJURnRn7LDVDoRv5zyrFLdeYQ" },
  "Visitors Centre": { query: "Auroville Visitors Centre, Tamil Nadu", id: "ChIJgyvEROlmUzoRELVI-fMovZM" },
  "White Town": { query: "White Town, Puducherry", id: "ChIJYWqPNStiUzoRLbrYbWfGPC4" },
} satisfies Record<string, MapPlace>;

const chikkamagaluru = {
  "Hirekolale Lake": { query: "Hirekolale Lake, Chikkamagaluru, Karnataka" },
  "Coffee Plantations": { query: "Coffee Plantations, Chikkamagaluru, Karnataka" },
  "Mullayanagiri Peak": { query: "Mullayanagiri Peak, Chikkamagaluru, Karnataka" },
  "Baba Budangiri": { query: "Baba Budangiri, Chikkamagaluru, Karnataka" },
  "Manikyadhara Falls": { query: "Manikyadhara Falls, Chikkamagaluru, Karnataka" },
  "Jhari Falls": { query: "Jhari Waterfalls, Chikkamagaluru, Karnataka" },
  "Coffee Museum": { query: "Coffee Museum, Chikkamagaluru, Karnataka" },
  "Coffee Estate": { query: "Chikkamagaluru Coffee Estate, Karnataka" },
} satisfies Record<string, MapPlace>;

const coorg = {
  "Dubare Elephant Camp": { query: "Dubare Elephant Camp, Kodagu, Karnataka" },
  "Nisargadhama": { query: "Kaveri Nisargadhama, Kushalnagar, Karnataka" },
  "Golden Temple (Namdroling)": { query: "Namdroling Monastery Golden Temple, Bylakuppe, Karnataka" },
  "Coffee Plantations": { query: "Madikeri Coffee Plantations, Coorg, Karnataka" },
  "Abbey Falls": { query: "Abbey Falls, Madikeri, Coorg, Karnataka" },
  "Raja's Seat": { query: "Raja's Seat, Madikeri, Coorg, Karnataka" },
  "Madikeri Fort": { query: "Madikeri Fort, Coorg, Karnataka" },
  "Omkareshwara Temple": { query: "Omkareshwara Temple, Madikeri, Coorg, Karnataka" },
  "Mandalpatti Viewpoint": { query: "Mandalpatti View Point, Coorg, Karnataka" },
  "Talacauvery": { query: "Talakaveri, Kodagu, Karnataka" },
  "Bhagamandala": { query: "Bhagamandala, Kodagu, Karnataka" },
} satisfies Record<string, MapPlace>;

const kodaikanal = {
  "Bryant Park": { query: "Bryant Park, Kodaikanal, Tamil Nadu" },
  "Coaker's Walk": { query: "Coaker's Walk, Kodaikanal, Tamil Nadu" },
  "Kodaikanal Lake": { query: "Kodaikanal Lake, Tamil Nadu" },
  "Green Valley View": { query: "Green Valley View, Kodaikanal, Tamil Nadu" },
  "Golf Links View": { query: "Kodaikanal Golf Club, Tamil Nadu" },
  "Pillar Rocks": { query: "Pillar Rocks, Kodaikanal, Tamil Nadu" },
  "Guna Caves Viewpoint": { query: "Guna Caves, Kodaikanal, Tamil Nadu" },
  "Pine Forest": { query: "Kodaikanal Pine Forest, Tamil Nadu" },
  "Moir Point": { query: "Moir Point, Kodaikanal, Tamil Nadu" },
  "Poombarai Village": { query: "Poombarai Village, Kodaikanal, Tamil Nadu" },
  "Poombarai Viewpoint": { query: "Poombarai Village View Point, Kodaikanal, Tamil Nadu" },
  "Mannavanur Lake": { query: "Mannavanur Lake, Kodaikanal, Tamil Nadu" },
} satisfies Record<string, MapPlace>;

const malaysia = {
  "KLCC Park": { query: "KLCC Park, Kuala Lumpur, Malaysia" },
  "Petronas Twin Towers": { query: "Petronas Twin Towers, Kuala Lumpur, Malaysia" },
  "King's Palace": { query: "Istana Negara, Kuala Lumpur, Malaysia" },
  "National Mosque": { query: "National Mosque of Malaysia, Kuala Lumpur" },
  "Merdeka Square": { query: "Merdeka Square, Kuala Lumpur, Malaysia" },
  "River of Life": { query: "River of Life, Kuala Lumpur, Malaysia" },
  "Central Market": { query: "Central Market, Kuala Lumpur, Malaysia" },
  "Bukit Bintang": { query: "Bukit Bintang, Kuala Lumpur, Malaysia" },
  "Batu Caves": { query: "Batu Caves, Selangor, Malaysia" },
  "Genting Highlands": { query: "Resorts World Genting, Pahang, Malaysia" },
  "Awana SkyWay Cable Car": { query: "Awana SkyWay, Genting Highlands, Malaysia" },
  "SkyAvenue Mall": { query: "SkyAvenue, Genting Highlands, Malaysia" },
  "KL Tower": { query: "Menara Kuala Lumpur, Malaysia" },
  "Putrajaya": { query: "Putrajaya, Malaysia" },
  "Putra Mosque": { query: "Putra Mosque, Putrajaya, Malaysia" },
  "Putrajaya Lake": { query: "Putrajaya Lake, Malaysia" },
  "KL Bird Park": { query: "KL Bird Park, Kuala Lumpur, Malaysia" },
  "National Monument": { query: "National Monument (Tugu Negara), Kuala Lumpur, Malaysia" },
  "Sunway Lagoon Theme Park": { query: "Sunway Lagoon, Bandar Sunway, Malaysia" },
  "Pavilion Mall": { query: "Pavilion Kuala Lumpur, Malaysia" },
  "Genting SkyWorlds Theme Park": { query: "Genting SkyWorlds Theme Park, Malaysia" },
  "Jalan Alor": { query: "Jalan Alor Food Street, Kuala Lumpur, Malaysia" },
  "Chinatown": { query: "Petaling Street Chinatown, Kuala Lumpur, Malaysia" },
  "Kuala Lumpur Airport (KUL)": { query: "Kuala Lumpur International Airport, Malaysia" },
} satisfies Record<string, MapPlace>;

const bangkokPattaya = {
  "Bangkok Airport (BKK)": { query: "Suvarnabhumi Airport, Bangkok, Thailand" },
  "Pattaya Beach": { query: "Pattaya Beach, Chon Buri, Thailand" },
  "Coral Island (Koh Larn)": { query: "Ko Lan, Pattaya, Thailand" },
  "Alcazar Show": { query: "Alcazar Cabaret Show, Pattaya, Thailand" },
  "Wat Arun": { query: "Wat Arun, Bangkok, Thailand" },
  "Wat Pho": { query: "Wat Pho, Bangkok, Thailand" },
  "Chao Phraya Dinner Cruise": { query: "Chao Phraya River, Bangkok, Thailand" },
  "Pratunam Market": { query: "Pratunam Market, Bangkok, Thailand" },
  "MBK Mall": { query: "MBK Center, Bangkok, Thailand" },
  "Sanctuary of Truth": { query: "The Sanctuary of Truth, Pattaya, Thailand" },
  "Nong Nooch Tropical Garden": { query: "Nong Nooch Tropical Garden, Pattaya, Thailand" },
  "Grand Palace": { query: "The Grand Palace, Bangkok, Thailand" },
  "Safari World & Marine Park": { query: "Safari World, Bangkok, Thailand" },
  "SEA LIFE Bangkok Ocean World": { query: "SEA LIFE Bangkok Ocean World, Thailand" },
  "Madame Tussauds": { query: "Madame Tussauds Bangkok, Thailand" },
  "Golden Buddha Temple": { query: "Wat Traimit, Bangkok, Thailand" },
  "Walking Street": { query: "Walking Street, Pattaya, Thailand" },
  "Pattaya Floating Market": { query: "Pattaya Floating Market, Thailand" },
  "Chinatown (Yaowarat)": { query: "Yaowarat Road Chinatown, Bangkok, Thailand" },
  "Asiatique The Riverfront": { query: "Asiatique The Riverfront, Bangkok, Thailand" },
} satisfies Record<string, MapPlace>;

const itineraryPlaces: Partial<Record<string, Record<string, MapPlace>>> = {
  ooty: {
    ...ooty,
    "Pykara Lake & Falls": ooty["Pykara Lake"],
    "Tea Factory & Museum": ooty["Tea Museum"],
  },
  pondicherry: {
    ...pondicherry,
    "Auroville & Matrimandir": pondicherry["Matrimandir"],
    "French Colony": pondicherry["White Town"],
    "Matrimandir Viewing Point": pondicherry["Matrimandir Viewpoint"],
  },
  chikkamagaluru,
  coorg,
  kodaikanal,
  malaysia,
  "bangkok-pattaya": bangkokPattaya,
};

export function itineraryStopMapLink(packageSlug: string, stop: string): string | undefined {
  const place = itineraryPlaces[packageSlug]?.[stop];
  return place ? mapLink(place.query, place.id) : undefined;
}
