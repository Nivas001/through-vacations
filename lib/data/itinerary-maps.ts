import { mapLink } from "@/lib/site";

type MapPlace = Readonly<{ query: string; id: string }>;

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
};

export function itineraryStopMapLink(packageSlug: string, stop: string): string | undefined {
  const place = itineraryPlaces[packageSlug]?.[stop];
  return place?.id ? mapLink(place.query, place.id) : undefined;
}
