import type { TripFacts } from "../types";

const intl = "Passport valid for six months or more. Entry rules for Indian passports change, so we check the current ones before you book.";
const dom = "Carry a government photo ID for every traveller, including children.";

/** Practical trip facts. Flight times are typical and approximate; routes and timings are confirmed in your quote. */
export const facts: Record<string, TripFacts> = {
  "phuket-krabi": { gateway: "Phuket", code: "HKT", fromChennai: "About 4 to 6 hours, direct or one stop", international: true, paperwork: intl, nights: [4, 6], transfer: 4, bases: ["Krabi", "Phuket"] },
  "bangkok-pattaya": { gateway: "Bangkok", code: "BKK", fromChennai: "About 3 hours 45 minutes, usually direct", international: true, paperwork: intl, nights: [3, 5], transfer: 3, bases: ["Pattaya", "Bangkok"] },
  andaman: { gateway: "Port Blair", code: "IXZ", fromChennai: "About 2 hours, direct", international: false, paperwork: dom + " Island ferry timings are set by the operators.", nights: [3, 7], transfer: 3, bases: ["Port Blair", "Havelock", "Neil Island"] },
  bali: { gateway: "Denpasar", code: "DPS", fromChennai: "About 6 to 9 hours with a connection", international: true, paperwork: intl, nights: [3, 5], transfer: 3, bases: ["Kuta", "Ubud"] },
  malaysia: { gateway: "Kuala Lumpur", code: "KUL", fromChennai: "About 4 hours, usually direct", international: true, paperwork: intl, nights: [3, 5], transfer: 2, bases: ["Kuala Lumpur", "Genting Highlands"] },
  dubai: { gateway: "Dubai", code: "DXB", fromChennai: "About 4 hours 30 minutes, usually direct", international: true, paperwork: intl, nights: [3, 5], transfer: 2, bases: ["Dubai"] },
  pondicherry: { gateway: "Pondicherry / Chennai", code: "PNY", fromChennai: "About 3 to 4 hours by ECR road (Chennai pickup available)", international: false, paperwork: dom + " Valid driving licence & helmet mandatory for Scooter Package.", nights: [1, 3], transfer: 1, bases: ["Pondicherry"] },
  ooty: { gateway: "Ooty / Coimbatore", code: "CJB", fromChennai: "1 hr flight to Coimbatore + 3 hr scenic Nilgiri drive (or overnight bus/train)", international: false, paperwork: dom, nights: [1, 3], transfer: 2, bases: ["Ooty", "Coonoor"] },
  coorg: { gateway: "Mysore", code: "MYQ", fromChennai: "1 hr flight to Bengaluru or direct train to Mysore + scenic 3 hr Coorg drive", international: false, paperwork: dom, nights: [1, 2], transfer: 2, bases: ["Coorg"] },
  chikkamagaluru: { gateway: "Mysore", code: "MYQ", fromChennai: "Train or flight via Bengaluru/Mysore + 4 hr scenic Western Ghats drive", international: false, paperwork: dom, nights: [1, 2], transfer: 2, bases: ["Chikkamagaluru"] },
  kodaikanal: { gateway: "Kodaikanal / Madurai", code: "IXM", fromChennai: "Overnight train/bus to Kodaikanal Road or 1 hr flight to Madurai + 3 hr climb", international: false, paperwork: dom, nights: [1, 2], transfer: 2, bases: ["Kodaikanal"] },
  "alleppey-houseboat": { gateway: "Kochi / Alleppey", code: "COK", fromChennai: "1 hr 15 min direct flight to Kochi + 1.5 hr drive (or overnight train to Alleppey)", international: false, paperwork: dom, nights: [1, 1], transfer: 1, bases: ["Alleppey Houseboat"] },
  lakshadweep: { gateway: "Agatti Island", code: "AGX", fromChennai: "Flight via Kochi (COK) to Agatti (~1 hr 30 min hop); entry permits included", international: false, paperwork: dom + " Lakshadweep entry permits & heritage fees are arranged by us.", nights: [3, 3], transfer: 3, bases: ["Agatti Island"] },
  manali: { gateway: "Delhi → Manali", code: "DEL", fromChennai: "2 hr 45 min direct flight to Delhi + overnight AC Volvo or Private AC car", international: false, paperwork: dom, nights: [3, 5], transfer: 4, bases: ["Manali"] },
  munnar: { gateway: "Munnar / Kochi", code: "COK", fromChennai: "1 hr 15 min direct flight to Kochi + 4 hr scenic waterfalls drive (or overnight bus)", international: false, paperwork: dom, nights: [1, 2], transfer: 2, bases: ["Munnar"] },
  "phu-quoc": { gateway: "Phu Quoc Island", code: "PQC", fromChennai: "About 5 to 7 hours via Ho Chi Minh / Kuala Lumpur / Bangkok", international: true, paperwork: intl + " Direct international arrivals to Phu Quoc enjoy 30-day Vietnam visa exemption.", nights: [3, 4], transfer: 2, bases: ["North Phu Quoc", "South Phu Quoc"] },
  "shimla-manali-amritsar": { gateway: "Chandigarh", code: "IXC", fromChennai: "About 3 to 5 hours by air, then road", international: false, paperwork: dom, nights: [9, 11], transfer: 5, bases: ["Shimla", "Manali", "Dharamshala", "Amritsar", "Delhi", "Agra"] },
  kashmir: { gateway: "Srinagar", code: "SXR", fromChennai: "About 4 to 6 hours with a connection", international: false, paperwork: dom + " Some areas may need extra permits, which we guide you through.", nights: [5, 7], transfer: 4, bases: ["Srinagar", "Gulmarg", "Pahalgam"] },
  "munnar-alleppey": { gateway: "Kochi", code: "COK", fromChennai: "About 1 hour 15 minutes, direct", international: false, paperwork: dom, nights: [4, 6], transfer: 3, bases: ["Munnar", "Alleppey"] },
  ladakh: { gateway: "Leh", code: "IXL", fromChennai: "About 5 to 7 hours with a connection", international: false, paperwork: dom + " Some areas need permits, which we arrange. Plan a rest day on arrival for the altitude.", nights: [6, 8], transfer: 5, bases: ["Leh", "Nubra", "Pangong"] },
  goa: { gateway: "Goa", code: "GOI", fromChennai: "About 1 hour 30 minutes, direct", international: false, paperwork: dom + " Valid driving licence & helmet mandatory for Self-Drive Bike package.", nights: [2, 4], transfer: 1, bases: ["North Goa", "South Goa"] },
  "udaipur-jaipur": { gateway: "Udaipur", code: "UDR", fromChennai: "About 3 to 5 hours with a connection", international: false, paperwork: dom, nights: [5, 7], transfer: 3, bases: ["Udaipur", "Jaipur"] },
  maldives: { gateway: "Malé", code: "MLE", fromChennai: "About 2 hours 30 minutes to 4 hours", international: true, paperwork: intl, nights: [3, 4], transfer: 3, bases: ["Beach Resort", "Water Villa"] },
  singapore: { gateway: "Singapore", code: "SIN", fromChennai: "About 4 hours, direct", international: true, paperwork: intl, nights: [3, 5], transfer: 1, bases: ["Singapore"] },
  "sri-lanka": { gateway: "Colombo", code: "CMB", fromChennai: "About 1 hour 30 minutes, direct", international: true, paperwork: intl, nights: [3, 5], transfer: 4, bases: ["Kandy", "Nuwara Eliya", "Bentota", "Colombo"] },
};
