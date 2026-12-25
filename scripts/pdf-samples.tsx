/**
 * Makes sample PDFs with made-up details, to check the design: `npm run pdf:samples -- <folder> [photo folder]`.
 * Nothing here is a real customer, hotel, price or bank account.
 */
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { renderToFile } from "@react-pdf/renderer";
import QRCode from "qrcode";
import { ActivityQuotationPdf } from "@/components/documents/pdf/activity-quotation";
import { ActivityVoucherPdf } from "@/components/documents/pdf/activity-voucher";
import { HotelQuotationPdf } from "@/components/documents/pdf/hotel-quotation";
import { HotelVoucherPdf } from "@/components/documents/pdf/hotel-voucher";
import { InternalCopyPdf } from "@/components/documents/pdf/internal-copy";
import { registerFonts } from "@/components/documents/pdf/kit";
import { TicketQuotationPdf } from "@/components/documents/pdf/ticket-quotation";
import { TicketVoucherPdf } from "@/components/documents/pdf/ticket-voucher";
import { TourQuotationPdf } from "@/components/documents/pdf/tour-quotation";
import { TransportQuotationPdf } from "@/components/documents/pdf/transport-quotation";
import { TransportVoucherPdf } from "@/components/documents/pdf/transport-voucher";
import type { ActivityQuotation, ActivityVoucher, DocumentCompany, HotelQuotation, HotelVoucher, TicketLeg, TicketQuotation, TicketVoucher, TourDay, TourQuotation, TransportQuotation, TransportVoucher } from "@/lib/documents/contents";

const out = resolve(process.argv[2] ?? "pdf-samples");
const photoFolder = process.argv[3];
const photo = (...names: string[]) => (photoFolder ? names.map((name) => join(resolve(photoFolder), `${name}.jpg`)) : undefined);
const map = (query: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
mkdirSync(out, { recursive: true });
registerFonts(resolve("public"));
const media = resolve("public/media");

const company: DocumentCompany = {
  name: "Through Vacations", legalName: "Through Vacations Destinations LLP", tagline: "Travel Made Seamless",
  phone: "+91 80159 50987", email: "throughvacations@gmail.com", website: "throughvacations.com",
  address: "No. 30, Gangaiamman Koil Street, Abishegapakkam, Puducherry 605 007",
};

const tour: TourQuotation = {
  company, thvId: "THV000001", number: "TV-QTN-0001", date: "2026-12-26", validUntil: "2027-01-02",
  guest: "Mrs. Sample Guest", consultant: { name: "Pagalavan", phone: company.phone },
  title: "Kerala hills and backwaters", destination: "Kerala, India",
  startDate: "2027-01-12", endDate: "2027-01-16", nights: 4, days: 5, adults: 2, children: 1, childAges: "8 years",
  route: [{ place: "Kochi" }, { place: "Munnar", nights: 2 }, { place: "Thekkady", nights: 1 }, { place: "Alleppey", nights: 1 }, { place: "Kochi" }],
  plan: [
    { number: "01", date: "2027-01-12", title: "Arrival and drive to Munnar", from: "Kochi airport", to: "Munnar", activities: ["Meet your driver at Kochi airport", "Stop at Cheeyappara and Valara waterfalls", "Check in at the hotel", "Evening free to rest"], meals: ["Dinner"], overnight: { kind: "stay", text: "Munnar" } },
    { number: "02", date: "2027-01-13", title: "Munnar sightseeing", from: "Munnar", to: "Munnar", activities: ["Tea Museum and a walk in the tea gardens", "Mattupetty Dam and Echo Point", "Eravikulam National Park, if it is open that day"], meals: ["Breakfast", "Dinner"], overnight: { kind: "stay", text: "Munnar" } },
    { number: "03", date: "2027-01-14", title: "Spice country", from: "Munnar", to: "Thekkady", activities: ["Drive to Thekkady through cardamom hills", "Guided spice garden visit", "Periyar Lake boat ride"], meals: ["Breakfast"], overnight: { kind: "stay", text: "Thekkady" } },
    { number: "04", date: "2027-01-15", title: "Houseboat on the backwaters", from: "Thekkady", to: "Alleppey", activities: ["Board the houseboat at noon", "Cruise past villages and paddy fields", "Kerala lunch and dinner cooked on board"], meals: ["Breakfast", "Lunch", "Dinner"], overnight: { kind: "stay", text: "Houseboat, Alleppey" } },
    { number: "05", date: "2027-01-16", title: "Journey home", from: "Alleppey", to: "Kochi airport", activities: ["Breakfast on board and check out", "Drive to Kochi airport"], meals: ["Breakfast"], overnight: { kind: "travel", text: "Evening flight from Kochi" } },
  ],
  options: [
    {
      name: "Hotel option 01", price: 68500, priceFor: "for 2 adults and 1 child", payments: [{ label: "Advance to book", amount: 34250 }, { label: "Balance", amount: 34250 }],
      stays: [
        { hotel: "Sample Tea Valley Hotel", location: "Munnar", category: 4, days: "Days 1 and 2", nights: 2, checkIn: "2027-01-12", checkOut: "2027-01-14", room: "Deluxe valley view", rooms: 1, sharing: "Double", extras: ["Child without bed"], mealPlan: "MAP, breakfast and dinner", mapUrl: map("Munnar, Kerala"), photos: photo("munnar-2", "munnar-alleppey-2", "munnar-alleppey-4") },
        { hotel: "Sample Spice Garden Inn", location: "Thekkady", category: 3, days: "Day 3", nights: 1, checkIn: "2027-01-14", checkOut: "2027-01-15", room: "Standard", rooms: 1, sharing: "Double", mealPlan: "CP, breakfast" },
        { hotel: "Sample Deluxe Houseboat", location: "Alleppey", days: "Day 4", nights: 1, checkIn: "2027-01-15", checkOut: "2027-01-16", room: "Private one bedroom", rooms: 1, sharing: "Double", mealPlan: "AP, all meals", mapUrl: map("Alleppey, Kerala"), remarks: "Air conditioning in the bedroom from 9 pm to 6 am." },
      ],
    },
    {
      name: "Hotel option 02", price: 92000, priceFor: "for 2 adults and 1 child", payments: [{ label: "Advance to book", amount: 46000 }, { label: "Balance", amount: 46000 }],
      stays: [
        { hotel: "Sample Cloud Ridge Resort", location: "Munnar", category: "Resort", days: "Days 1 and 2", nights: 2, checkIn: "2027-01-12", checkOut: "2027-01-14", room: "Pool villa", rooms: 1, sharing: "Double", extras: ["Extra bed"], mealPlan: "MAP, breakfast and dinner", mapUrl: map("Munnar, Kerala") },
        { hotel: "Sample Periyar Grand", location: "Thekkady", category: 5, days: "Day 3", nights: 1, checkIn: "2027-01-14", checkOut: "2027-01-15", room: "Premium room", rooms: 1, sharing: "Double", mealPlan: "CP, breakfast" },
        { hotel: "Sample Premium Houseboat", location: "Alleppey", days: "Day 4", nights: 1, checkIn: "2027-01-15", checkOut: "2027-01-16", room: "Private one bedroom", rooms: 1, sharing: "Double", mealPlan: "AP, all meals" },
      ],
    },
  ],
  transport: [{ label: "Vehicle", value: "AC Innova Crysta" }, { label: "Pickup", value: "Kochi airport" }, { label: "Drop", value: "Kochi airport" }, { label: "Covers", value: "Driver allowance, tolls, parking" }],
  activities: [
    { day: "Day 03", date: "2027-01-14", name: "Periyar Lake boat ride", location: "Thekkady", time: "3:30 pm", duration: "1 hour 30 minutes", description: "Shared boat. Tickets depend on availability that day." },
    { day: "Day 04", date: "2027-01-15", name: "Backwater cruise", location: "Alleppey", time: "12:00 noon", duration: "Until sunset" },
  ],
  inclusions: ["4 nights' accommodation", "Meals shown in the day plan", "Airport pickup and drop", "Private vehicle for all sightseeing", "Periyar Lake boat tickets", "Travel support on WhatsApp"],
  exclusions: ["Flight and train tickets", "Meals not shown in the day plan", "Entry tickets not listed", "Travel insurance", "Personal expenses and tips"],
  notes: ["Please carry an original photo ID for every guest.", "Hotels usually give rooms from 2:00 pm and ask you to leave by 11:00 am.", "The order of sightseeing can change because of weather, traffic or local closures.", "Rooms are confirmed only after the advance is received."],
  bank: { holder: "SAMPLE ACCOUNT", bank: "Sample Bank", account: "0000 0000 0000", ifsc: "SAMP0000000", branch: "Sample Branch", upi: "sample@upi", qr: await QRCode.toDataURL("SAMPLE ONLY, not a payment code", { margin: 4, width: 480 }) },
  terms: [
    { heading: "Payment", lines: ["50% of the total package amount is payable at the time of booking.", "The balance is payable as per the schedule confirmed during booking."] },
    { heading: "Prices and availability", lines: ["Prices depend on availability when you book.", "If a listed hotel is full, we will suggest a similar one before you pay."] },
    { heading: "Cancellation and refunds", lines: ["[The approved policy from Through Vacations goes here.]"] },
  ],
  signature: { name: "Pagalavan", role: "Co-Founder" },
};

const longDay = (n: number): TourDay => ({
  ...tour.plan[n % 5], number: String(n + 1).padStart(2, "0"), date: new Date(Date.UTC(2027, 0, 12 + n)).toISOString().slice(0, 10),
  activities: n === 6 ? Array.from({ length: 40 }, (_, i) => `Long day line ${i + 1}: a detailed note about the place, the timing and what the guest should carry with them on the way`) : tour.plan[n % 5].activities,
});
const long: TourQuotation = {
  ...tour, thvId: "THV000002", number: "TV-QTN-0002", guest: "Dr. Venkatasubramanian Krishnamoorthy Iyer", title: "A twenty-day family journey across the south of India", nights: 19, days: 20, endDate: "2027-01-31", route: undefined,
  plan: Array.from({ length: 20 }, (_, n) => longDay(n)), options: [...tour.options, { ...tour.options[0], name: "Hotel option 03", price: 1234567 }],
  notes: Array.from({ length: 25 }, (_, i) => `Note ${i + 1}. ${tour.notes![i % 4]}`),
};
const short: TourQuotation = {
  company, thvId: "THV000003", number: "TV-QTN-0003", date: "2026-12-26", guest: "Mr. Sample", consultant: tour.consultant, title: "Pondicherry day out", destination: "Pondicherry", nights: 0, days: 1, adults: 1,
  plan: [{ number: "01", title: "White Town and Auroville", activities: ["Visit Auroville", "Walk through White Town"], meals: [] }], options: [],
};

const voucher: HotelVoucher = {
  company, number: "TV-HV-0001", thvId: "THV000001", date: "2026-12-26", status: "Confirmed", place: "Munnar",
  hotel: { name: "Sample Tea Valley Hotel", category: 4, address: "12 Sample Road, near the Tea Museum, Munnar, Kerala 685 612", phone: "+91 90000 00000", mapUrl: map("Munnar, Kerala"), confirmationNumber: "SAMPLE-4471", confirmedBy: "Mr. Sample Manager", photos: photo("munnar-2", "munnar-alleppey-2", "munnar-alleppey-4") },
  guest: { name: "Mrs. Sample Guest", phone: "+91 90000 00001", others: ["Mr. Sample Guest", "Sample Child"], people: "2 adults and 1 child", childAges: "8 years" },
  stay: { checkIn: "2027-01-12", checkInTime: "2:00 pm", checkOut: "2027-01-14", checkOutTime: "11:00 am", nights: 2 },
  rooms: [{ type: "Deluxe valley view", rooms: 1, occupancy: "Double", extras: ["1 child without bed"], mealPlan: "MAP, breakfast and dinner" }],
  inclusions: ["Breakfast and dinner", "Welcome drink", "Wi-Fi in the room"], requests: ["Room on a lower floor", "Vegetarian meals"],
  instructions: ["Show this voucher and an original photo ID for every guest at reception.", "Breakfast is served from 7:30 am to 10:00 am.", "Anything not listed above is paid directly to the hotel."],
  payment: "Prepaid. Nothing to pay for the room.", emergency: { name: "Pagalavan", phone: company.phone },
};
const dayUse: HotelVoucher = {
  company, number: "TV-HV-0002", date: "2026-12-26", status: "Confirmed", place: "Pondicherry",
  hotel: { name: "Sample Guest House", address: "24 Sample Street, near the bus stand, Puducherry 605 013", phone: "+91 90000 00000", confirmedBy: "Mr. Sample" },
  guest: { name: "Ms. Sample Guest", people: "2 adults" },
  visits: [{ date: "2027-01-12", time: "5:30 am", duration: "2.5 hours" }, { date: "2027-01-14", time: "8:00 am", duration: "2.5 hours" }],
  rooms: [{ type: "Two sharing", rooms: 1 }], inclusions: ["Refreshment only, 2.5 hours each visit"], payment: "Prepaid", emergency: { name: "Pagalavan", phone: company.phone },
};

const hotelQuote: HotelQuotation = {
  company, thvId: "THV000004", number: "TV-HOT-0001", date: "2026-12-26", validUntil: "2027-01-02", guest: "Mrs. Sample Guest", consultant: tour.consultant,
  hotel: { name: "Sample Tea Valley Hotel", category: 4, city: "Munnar", address: "12 Sample Road, near the Tea Museum, Munnar, Kerala 685 612", mapUrl: map("Munnar, Kerala"), photos: photo("munnar-2", "munnar-alleppey-2", "munnar-alleppey-4"), description: "A quiet hillside hotel with tea garden views." },
  stay: { checkIn: "2027-01-12", checkInTime: "2:00 pm", checkOut: "2027-01-14", checkOutTime: "11:00 am", nights: 2 }, people: "4 adults and 1 child", childAges: "8 years",
  rooms: [{ name: "Deluxe, valley view", rooms: 2, occupancy: "Double", extras: ["1 child without bed"], mealPlan: "MAP, breakfast and dinner" }], price: 24800, rates: [{ label: "For one night", amount: 12400 }, { label: "One room, one night", amount: 6200 }],
  payments: [{ label: "Advance to book", amount: 12400 }, { label: "Balance", amount: 12400, due: "2027-01-05" }], inclusions: ["Breakfast and dinner", "Wi-Fi"], exclusions: ["Lunch", "Laundry"],
  policies: [{ heading: "Children", lines: ["[The hotel's policy goes here.]"] }], bank: tour.bank, terms: tour.terms!, signature: tour.signature,
};
const longVoucher: HotelVoucher = { ...voucher, rooms: Array.from({ length: 9 }, (_, i) => ({ ...voucher.rooms[0], reference: `R${i + 1}`, guests: "Sample One, Sample Two" })), instructions: Array.from({ length: 30 }, (_, i) => `Instruction ${i + 1}. ${tour.notes![i % 4]}`), terms: tour.terms, visits: undefined };

const schedule = [
  { number: 1, date: "2027-02-05", title: "Puducherry to Ooty", plan: ["Pickup from the hotel at 5:30 am", "Breakfast stop at Villupuram", "Reach Ooty by evening"] },
  { number: 2, date: "2027-02-06", title: "Ooty and Coonoor", plan: ["Botanical Garden and Ooty Lake", "Sim's Park, Coonoor", "Tea factory visit"] },
  { number: 3, date: "2027-02-07", title: "Return to Puducherry", plan: ["Leave after breakfast", "Drop at the hotel by night"] },
];
const transportQuote: TransportQuotation = {
  company, thvId: "THV000005", number: "TV-TRN-0001", date: "2026-12-26", validUntil: "2027-01-02", guest: "Mr. Sample Guest", consultant: tour.consultant, people: "11 passengers",
  trip: { name: "Ooty weekend trip", type: "Round trip", pickup: "Puducherry", drop: "Ooty", via: ["Villupuram", "Salem"], startDate: "2027-02-05", startTime: "5:30 am", endDate: "2027-02-07", days: 3, km: 850, kmPerDay: 300, luggage: "8 medium bags" },
  vehicles: [{ name: "Tempo Traveller, Force Traveller", count: 1, seats: "12 seats", ac: "AC", luggage: "Rear space for 8 bags" }], schedule, price: 34650,
  breakdown: [{ label: "Trip price", amount: 34000 }, { label: "Discount", amount: -1000 }, { label: "Tax", amount: 1650 }], payments: [{ label: "Advance to book", amount: 17325 }, { label: "Balance", amount: 17325, due: "2027-02-04" }],
  inclusions: ["Fuel", "Driver bata", "Toll", "Sightseeing in the schedule"], extras: [{ label: "Each extra kilometre", rate: "₹24" }, { label: "Parking", rate: "As charged on the trip" }, { label: "Night driving", rate: "₹500 a night, after 10 pm" }], exclusions: ["Entry tickets", "Meals", "Anything not shown in the schedule"],
  policies: [{ heading: "AC on hill roads", lines: ["[The company's policy goes here.]"] }], bank: tour.bank, terms: tour.terms!, signature: tour.signature,
};
const transportVoucher: TransportVoucher = {
  company, number: "TV-TV-0001", thvId: "THV000005", date: "2026-12-26", status: "Confirmed", bookingRef: "TV-SAMPLE12345", quotationRef: "TV-TRN-0001",
  guest: { name: "Mr. Sample Guest", phone: "+91 90000 00001", people: "11 passengers" }, trip: { ...transportQuote.trip, pickup: "Sample Hotel, 12 Sample Street, White Town, Puducherry", pickupMap: map("White Town, Puducherry") },
  back: { date: "2027-02-07", time: "9:00 am", from: "Sample Hill Hotel, Ooty", to: "Sample Hotel, Puducherry" },
  vehicles: [{ name: "Tempo Traveller, Force Traveller", seats: "12 seats", ac: "AC", number: "PY 00 X 0000", colour: "White", driver: "Mr. Sample Driver", driverPhone: "+91 90000 00002", driverPhone2: "+91 90000 00003", reportTime: "5:15 am", reportPlace: "Hotel entrance" }],
  schedule, reporting: "The driver waits at the hotel entrance with a Through Vacations name board.", instructions: ["Check the vehicle number before you get in.", "Call the driver first if you can't find the vehicle."], notes: ["One passenger needs help with the step."],
  payment: "Prepaid. Parking is paid on the trip.", terms: [], emergency: { name: "Pagalavan", phone: company.phone },
};

const activityQuote: ActivityQuotation = {
  company, thvId: "THV000006", number: "TV-ACT-0001", date: "2026-12-26", validUntil: "2027-01-02", guest: "Ms. Sample Guest", consultant: tour.consultant, title: "Weekend by the sea", destination: "Pondicherry", startDate: "2027-02-13", endDate: "2027-02-14",
  people: "4 adults and 1 child", childAges: "11 years", names: [],
  activities: [
    { name: "Scuba diving for beginners", category: "Scuba Diving", location: "Sample Dive Centre, Pondicherry", mapUrl: map("Pondicherry beach"), description: "A shallow dive with one instructor for each person, after a short practice session.", date: "2027-02-13", time: "7:00 am", duration: "3 hours", reporting: "Dive centre front desk", people: "4 adults", ageLimit: "12 years and above", photos: photo("munnar-alleppey-2") },
    { name: "Mangrove boat ride", category: "Boating", location: "Sample Jetty", date: "2027-02-14", time: "4:30 pm", duration: "1 hour 30 minutes", reporting: "Jetty ticket counter" },
    { name: "Candlelight dinner", category: "Candlelight Dinner", location: "Sample Beach Restaurant", date: "2027-02-14", time: "8:00 pm" },
  ],
  price: 28350, perPerson: 5670, breakdown: [{ label: "Price", amount: 28000 }, { label: "Discount", amount: -1000 }, { label: "Tax", amount: 1350 }], payments: [{ label: "Advance to book", amount: 14175 }, { label: "Balance", amount: 14175, due: "2027-02-10" }],
  inclusions: ["Entry tickets", "Equipment", "Safety equipment", "Guide or instructor"], extras: [{ label: "Transfers", rate: "₹600 each way" }], exclusions: ["Photos and videos", "Personal expenses"], policies: [{ heading: "Weather", lines: ["[The company's policy goes here.]"] }], bank: tour.bank, terms: tour.terms!, signature: tour.signature,
};
const activityVoucher: ActivityVoucher = {
  company, number: "TV-AV-0001", thvId: "THV000006", date: "2026-12-26", status: "Confirmed", bookingRef: "TV-SAMPLE12345", quotationRef: "TV-ACT-0001", guest: { name: "Ms. Sample Guest", phone: "+91 90000 00001", people: "4 adults", names: ["Sample One", "Sample Two", "Sample Three"] },
  activity: { ...activityQuote.activities[0], reportTime: "6:45 am", photos: photo("munnar-alleppey-2", "munnar-2") }, provider: "Sample Dive Centre", contact: { name: "Mr. Sample Instructor", phone: "+91 90000 00002" }, confirmationNumber: "SAMPLE-8812", ticketRef: "SLOT-7AM", tickets: 4,
  requests: ["One person can't swim"], inclusions: ["Equipment", "Safety equipment", "Guide or instructor"], instructions: ["Show this voucher and a valid photo ID when you report.", "Bring a towel and a change of clothes."], payment: "Prepaid", emergency: { name: "Pagalavan", phone: company.phone },
  terms: [{ heading: "Health and fitness", lines: ["[The provider's rules go here.]"] }],
};

const flightLeg = (more: Partial<TicketLeg>): TicketLeg => ({ carrier: "Sample Air", from: "Chennai (MAA)", to: "Dubai (DXB)", travelClass: "Economy", baggage: "25 kg for each person", cabinBag: "7 kg", meal: "Included", ...more });
const flightQuote: TicketQuotation = {
  company, mode: "flight", thvId: "THV000007", number: "TV-FLT-0001", date: "2026-12-26", validUntil: "2026-12-28", guest: "Mr. Sample Guest", consultant: tour.consultant, title: "Chennai to Dubai flights, round trip", tripType: "Round trip", startDate: "2027-02-12", endDate: "2027-02-17",
  people: "2 adults, 1 child and 1 infant", childAges: "8 years",
  journeys: [
    { label: "Going", legs: [flightLeg({ number: "SA 101", to: "Mumbai (BOM)", date: "2027-02-12", time: "06:40", arriveDate: "2027-02-12", arriveTime: "08:35", duration: "1 h 55 min" }), flightLeg({ number: "SA 501", from: "Mumbai (BOM)", date: "2027-02-12", time: "10:50", arriveDate: "2027-02-12", arriveTime: "12:45", duration: "3 h 25 min", wait: "2 h 15 min" })] },
    { label: "Return", legs: [flightLeg({ number: "SA 544", from: "Dubai (DXB)", to: "Chennai (MAA)", date: "2027-02-17", time: "22:15", arriveDate: "2027-02-18", arriveTime: "03:55", duration: "4 h 10 min" })] },
  ],
  passengers: [{ name: "SAMPLE ONE", type: "Adult", gender: "Male" }, { name: "SAMPLE TWO", type: "Adult", gender: "Female" }, { name: "SAMPLE THREE", type: "Child", age: 8, gender: "Female" }, { name: "SAMPLE FOUR", type: "Infant", age: 1 }], seating: "Together, one window seat",
  price: 86400, breakdown: [{ label: "Fare", amount: 68200 }, { label: "Airline taxes", amount: 15400 }, { label: "Seat selection", amount: 2400 }, { label: "Convenience fee", amount: 1400 }, { label: "Discount", amount: -1000 }], payments: [{ label: "Pay to book", amount: 86400 }],
  inclusions: [], extras: [], exclusions: ["Visa fees", "Travel insurance", "Anything bought on board"], policies: [{ heading: "Fare and availability", lines: ["[The company's condition goes here.]"] }, { heading: "Cancellation", lines: ["[The company's condition goes here.]"] }], bank: tour.bank, terms: tour.terms!, signature: tour.signature,
};
const trainQuote: TicketQuotation = {
  ...flightQuote, mode: "train", number: "TV-RAIL-0001", thvId: "THV000008", title: "Chennai to Madurai train", tripType: "One way", startDate: "2027-02-05", endDate: undefined, people: "4 adults", childAges: undefined, cover: "hills",
  journeys: [{ label: "Your journey", legs: [{ carrier: "Sample Express", number: "12000", from: "Chennai Egmore (MS)", to: "Madurai (MDU)", date: "2027-02-05", time: "21:40", arriveDate: "2027-02-06", arriveTime: "05:25", duration: "7 h 45 min", travelClass: "3A, AC three tier", quota: "General" }] }],
  passengers: [{ name: "Sample One", type: "Adult", age: 64, gender: "Female", berth: "Lower" }, { name: "Sample Two", type: "Adult", age: 67, gender: "Male", berth: "Lower" }, { name: "Sample Three", type: "Adult", age: 35, gender: "Male" }, { name: "Sample Four", type: "Adult", age: 33, gender: "Female", berth: "Side lower" }], seating: "All in the same coach",
  price: 4700, perPerson: 1175, breakdown: [{ label: "Fare", amount: 4300 }, { label: "Reservation charges", amount: 160 }, { label: "Service fee", amount: 240 }], payments: [{ label: "Pay to book", amount: 4700 }], exclusions: ["Meals on the train"],
};
const flightTicket: TicketVoucher = {
  company, mode: "flight", number: "TV-TKT-0001", thvId: "THV000007", date: "2026-12-26", status: "Confirmed", bookingRef: "TV-SAMPLE12345", quotationRef: "TV-FLT-0001", confirmationNumber: "SAMPLE-778", title: flightQuote.title, guest: { name: "Mr. Sample Guest", phone: "+91 90000 00001", people: flightQuote.people },
  journeys: flightQuote.journeys.map((j, i) => ({ ...j, legs: j.legs.map((l) => ({ ...l, pnr: i ? "SMPL22" : "SMPL11" })) })), passengers: flightQuote.passengers.map((p, i) => ({ ...p, seat: ["12A, 9A, 21C", "12B, 9B, 21D", "12C, 9C, 21E", undefined][i], ticket: `000-000000000${i}` })),
  instructions: ["Carry this copy, your e-ticket and a valid photo ID for every passenger.", "Reach the airport 3 hours before an international flight."], terms: [{ heading: "Date and name changes", lines: ["[The airline's rule goes here.]"] }], payment: "Paid in full", emergency: { name: "Pagalavan", phone: company.phone },
};
const trainTicket: TicketVoucher = {
  ...flightTicket, mode: "train", number: "TV-TKT-0002", thvId: "THV000008", quotationRef: "TV-RAIL-0001", confirmationNumber: undefined, title: trainQuote.title, guest: { ...flightTicket.guest, people: "4 adults" },
  journeys: trainQuote.journeys.map((j) => ({ ...j, legs: j.legs.map((l) => ({ ...l, pnr: "0000000000" })) })), passengers: trainQuote.passengers.map((p, i) => ({ ...p, seat: ["B2, 17 lower", "B2, 20 lower", "B2, 18 middle", "RAC 4"][i] })), instructions: ["Carry a valid photo ID for every passenger."], terms: [],
};

const chatQr = await QRCode.toDataURL("https://example.com/sample-as-long-as-a-real-chat-link", { margin: 4, width: 480, color: { dark: "#0B1739" } });
const files: [string, Parameters<typeof renderToFile>[0]][] = [
  ["tour-quotation-sample", <TourQuotationPdf chatQr={chatQr} key="t" q={tour} media={media} />],
  ["hotel-voucher-sample", <HotelVoucherPdf key="v" v={voucher} media={media} />],
  ["hotel-voucher-day-use-sample", <HotelVoucherPdf key="d" v={dayUse} media={media} />],
  ["hotel-quotation-sample", <HotelQuotationPdf chatQr={chatQr} key="q" q={hotelQuote} media={media} />],
  ["hotel-request-sample", <HotelVoucherPdf key="r" v={{ ...voucher, audience: "supplier", hotel: { ...voucher.hotel, photos: [], mapUrl: undefined }, guest: { ...voucher.guest, phone: undefined }, instructions: [], payment: undefined }} media={media} />],
  ["transport-quotation-sample", <TransportQuotationPdf chatQr={chatQr} key="tq" q={transportQuote} media={media} />],
  ["transport-voucher-sample", <TransportVoucherPdf key="tv" v={transportVoucher} media={media} />],
  ["driver-trip-sheet-sample", <TransportVoucherPdf key="ts" v={{ ...transportVoucher, audience: "driver", bookingRef: undefined, quotationRef: undefined, instructions: [], payment: undefined }} media={media} />],
  ["vehicle-request-sample", <TransportVoucherPdf key="vr" v={{ ...transportVoucher, audience: "operator", status: "On request", bookingRef: undefined, quotationRef: undefined, guest: { ...transportVoucher.guest, phone: undefined }, vehicles: [{ name: "Tempo Traveller, Force Traveller", seats: "12 seats", ac: "AC", reportTime: "5:15 am" }], reporting: undefined, instructions: [], notes: [], payment: undefined }} media={media} />],
  ["activity-quotation-sample", <ActivityQuotationPdf chatQr={chatQr} key="aq" q={activityQuote} media={media} />],
  ["activity-voucher-sample", <ActivityVoucherPdf key="av" v={activityVoucher} media={media} />],
  ["activity-request-sample", <ActivityVoucherPdf key="ar" v={{ ...activityVoucher, audience: "provider", status: "On request", bookingRef: undefined, quotationRef: undefined, confirmationNumber: undefined, ticketRef: undefined, guest: { ...activityVoucher.guest, phone: undefined }, activity: { ...activityVoucher.activity, photos: [], mapUrl: undefined, description: undefined }, instructions: [], terms: [], payment: undefined }} media={media} />],
  ["flight-quotation-sample", <TicketQuotationPdf chatQr={chatQr} key="fq" q={flightQuote} media={media} />],
  ["train-quotation-sample", <TicketQuotationPdf chatQr={chatQr} key="rq" q={trainQuote} media={media} />],
  ["flight-ticket-sample", <TicketVoucherPdf key="ft" v={flightTicket} media={media} />],
  ["train-ticket-sample", <TicketVoucherPdf key="rt" v={trainTicket} media={media} />],
  ["check-long-voucher", <HotelVoucherPdf key="lv" v={longVoucher} media={media} />],
  ["internal-sample", <InternalCopyPdf key="i" company={company} sheet={{ title: "Sample Tea Valley Hotel", thvId: "THV000004", number: "TV-HOT-0001", guest: "Mrs. Sample Guest", sections: [{ title: "Price", rows: [["Supplier cost", "₹20,000"], ["Selling price", "₹24,800"], ["Profit", "₹4,800"]] }, { title: "Team note", rows: [], note: "Sample note" }] }} />],
  ["check-long", <TourQuotationPdf chatQr={chatQr} key="l" q={long} media={media} />],
  ["check-short", <TourQuotationPdf chatQr={chatQr} key="s" q={short} media={media} />],
];
for (const [name, document] of files) {
  try {
    await renderToFile(document, join(out, `${name}.pdf`));
  } catch (cause) {
    console.error(`${name} failed:`, cause instanceof Error ? cause.message : cause);
    process.exitCode = 1;
  }
}
