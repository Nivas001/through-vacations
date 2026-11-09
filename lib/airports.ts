/** Airports a trip can board from. Coordinates are approximate and only used for the globe and rough distances. */
export type Airport = { code: string; city: string; name: string; state: string; location: [number, number] };

export const airports: Airport[] = [
  { code: "MAA", city: "Chennai", name: "Chennai International Airport", state: "Tamil Nadu", location: [12.99, 80.17] },
  { code: "PNY", city: "Pondicherry", name: "Puducherry Airport", state: "Puducherry", location: [11.97, 79.81] },
  { code: "BLR", city: "Bengaluru", name: "Kempegowda International Airport", state: "Karnataka", location: [13.2, 77.71] },
  { code: "CJB", city: "Coimbatore", name: "Coimbatore International Airport", state: "Tamil Nadu", location: [11.03, 77.04] },
  { code: "TRZ", city: "Tiruchirappalli", name: "Tiruchirappalli International Airport", state: "Tamil Nadu", location: [10.77, 78.71] },
  { code: "IXM", city: "Madurai", name: "Madurai Airport", state: "Tamil Nadu", location: [9.83, 78.09] },
  { code: "COK", city: "Kochi", name: "Cochin International Airport", state: "Kerala", location: [10.15, 76.4] },
  { code: "TRV", city: "Thiruvananthapuram", name: "Trivandrum International Airport", state: "Kerala", location: [8.48, 76.92] },
  { code: "HYD", city: "Hyderabad", name: "Rajiv Gandhi International Airport", state: "Telangana", location: [17.24, 78.43] },
  { code: "BOM", city: "Mumbai", name: "Chhatrapati Shivaji Maharaj International Airport", state: "Maharashtra", location: [19.09, 72.87] },
  { code: "DEL", city: "Delhi", name: "Indira Gandhi International Airport", state: "Delhi", location: [28.56, 77.1] },
  { code: "CCU", city: "Kolkata", name: "Netaji Subhas Chandra Bose International Airport", state: "West Bengal", location: [22.65, 88.45] },
];

/** Great-circle distance, rounded to the nearest 10 km. */
export function distanceKm(a: [number, number], b: [number, number]) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b[0] - a[0]) / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return Math.round((6371 * 2 * Math.asin(Math.sqrt(h))) / 10) * 10;
}
