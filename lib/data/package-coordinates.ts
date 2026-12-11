import type { TravelPackage } from "@/lib/types";

export type Coordinates = readonly [lat: number, lng: number];

/** Accurate coordinates for every published package slug so Map view pins land cleanly without overlapping. */
const SLUG_COORDINATES: Record<string, Coordinates> = {
  // India
  "andaman": [11.6234, 92.7265], // Port Blair / Havelock
  "pondicherry": [11.9416, 79.8083],
  "ooty": [11.4102, 76.6950],
  "coorg": [12.4244, 75.7382], // Madikeri
  "chikkamagaluru": [13.3161, 75.7720],
  "kodaikanal": [10.2381, 77.4892],
  "alleppey-houseboat": [9.4981, 76.3388],
  "lakshadweep": [10.8576, 72.1945], // Agatti
  "manali": [32.2432, 77.1892],
  "munnar": [10.0889, 77.0595],
  "shimla-manali-amritsar": [31.1048, 77.1734], // Shimla hub
  "kashmir": [34.0837, 74.7973], // Srinagar
  "munnar-alleppey": [9.8200, 76.7200], // Midpoint between Munnar & Alleppey
  "ladakh": [34.1526, 77.5771], // Leh
  "goa": [15.4909, 73.8278], // Panaji
  "udaipur-jaipur": [26.9124, 75.7873], // Jaipur / Rajasthan
  "shillong-cherrapunji-dawki": [25.5788, 91.8933], // Shillong
  "kodaikanal-munnar": [10.1700, 77.2700], // Western Ghats ridge
  "mysore-coorg": [12.2958, 76.6394], // Mysuru
  "rishikesh-mussoorie-dehradun": [30.0869, 78.2676], // Rishikesh
  "thekkady": [9.6031, 77.1615],

  // International
  "phuket-krabi": [7.8804, 98.3923], // Phuket
  "bangkok-pattaya": [13.7563, 100.5018], // Bangkok
  "bangkok-pattaya-phuket": [12.9236, 100.8825], // Pattaya
  "bali": [-8.4095, 115.1889],
  "malaysia": [3.1390, 101.6869], // Kuala Lumpur
  "kuala-lumpur-langkawi": [6.3500, 99.8000], // Langkawi
  "dubai": [25.2048, 55.2708],
  "dubai-abu-dhabi": [24.4539, 54.3773], // Abu Dhabi
  "dubai-sharjah": [25.3463, 55.4209], // Sharjah
  "maldives": [4.1755, 73.5093], // Malé
  "singapore": [1.3521, 103.8198],
  "singapore-malaysia": [1.8500, 103.2500], // Johor / Strait corridor
  "sri-lanka": [7.2906, 80.6337], // Kandy / Central Sri Lanka
  "phu-quoc": [10.2899, 103.9840],
  "vietnam": [10.8231, 106.6297], // Ho Chi Minh City
  "da-nang-hoi-an": [16.0544, 108.2022], // Da Nang
  "hanoi-ha-long-bay": [21.0278, 105.8342], // Hanoi
  "hanoi-da-nang-ho-chi-minh": [16.4637, 107.5909], // Hue / Central axis
};

const KEYWORD_FALLBACKS: [string, Coordinates][] = [
  ["thailand", [13.7563, 100.5018]],
  ["phuket", [7.8804, 98.3923]],
  ["bangkok", [13.7563, 100.5018]],
  ["bali", [-8.4095, 115.1889]],
  ["malaysia", [3.1390, 101.6869]],
  ["dubai", [25.2048, 55.2708]],
  ["uae", [24.8500, 54.8500]],
  ["singapore", [1.3521, 103.8198]],
  ["vietnam", [16.0544, 108.2022]],
  ["maldives", [4.1755, 73.5093]],
  ["sri lanka", [7.2906, 80.6337]],
  ["kerala", [10.1632, 76.6413]],
  ["munnar", [10.0889, 77.0595]],
  ["alleppey", [9.4981, 76.3388]],
  ["ooty", [11.4102, 76.6950]],
  ["coorg", [12.4244, 75.7382]],
  ["kodaikanal", [10.2381, 77.4892]],
  ["pondicherry", [11.9416, 79.8083]],
  ["goa", [15.4909, 73.8278]],
  ["kashmir", [34.0837, 74.7973]],
  ["ladakh", [34.1526, 77.5771]],
  ["manali", [32.2432, 77.1892]],
  ["meghalaya", [25.5788, 91.8933]],
  ["uttarakhand", [30.0869, 78.2676]],
  ["andaman", [11.6234, 92.7265]],
  ["lakshadweep", [10.8576, 72.1945]],
];

/** Resolves a stable [lat, lng] pair for any package (known slug or future admin-created package). */
export function getPackageCoordinates(pkg: Pick<TravelPackage, "slug" | "destination" | "title" | "region">): Coordinates {
  if (SLUG_COORDINATES[pkg.slug]) {
    return SLUG_COORDINATES[pkg.slug];
  }
  const hay = `${pkg.destination} ${pkg.title} ${pkg.slug}`.toLowerCase();
  for (const [key, coords] of KEYWORD_FALLBACKS) {
    if (hay.includes(key)) return coords;
  }
  return pkg.region === "India" ? [15.9129, 79.7400] : [13.7563, 100.5018];
}
