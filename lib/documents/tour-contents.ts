import type { InternalSheet, TourQuotation } from "./contents";
import { COMPANY } from "@/lib/site";
import { priceOption } from "./pricing";
import { coverFor, type CoverName } from "./cover";
import { dayDate, dayNumber, MEAL_PLANS, SHARED_COSTS, stayDates, tourEnd, tourNights, type DocumentSettings, type TourCosts, type TourDetails } from "./tour";

const clean = (lines: string[]) => lines.map((line) => line.trim()).filter(Boolean);
const count = (n: number | null, one: string, many = `${one}s`) => (n ? `${n} ${n === 1 ? one : many}` : "");
export const peopleText = (tour: Pick<TourDetails, "adults" | "children" | "infants">) =>
  [count(tour.adults, "adult"), count(tour.children, "child", "children"), count(tour.infants, "infant")].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " and $1");

/** The places slept at, in order, with the start and the end of the trip. */
function routeOf(tour: TourDetails): TourQuotation["route"] {
  const option = tour.options[0];
  const stops: { place: string; nights?: number }[] = [];
  for (const day of tour.days) {
    const stay = option?.stays.find((s) => s.id === option.nights[day.id]);
    const place = (stay?.location || (day.overnight === "stay" ? day.overnightText : "")).trim();
    if (!place) continue;
    const last = stops.at(-1);
    if (last?.place.toLowerCase() === place.toLowerCase()) last.nights = (last.nights ?? 0) + 1;
    else stops.push({ place, nights: 1 });
  }
  if (!stops.length) return undefined;
  const start = tour.days[0]?.from.trim();
  const end = tour.days.at(-1)?.to.trim();
  if (start && start.toLowerCase() !== stops[0].place.toLowerCase()) stops.unshift({ place: start });
  if (end && end.toLowerCase() !== stops.at(-1)!.place.toLowerCase()) stops.push({ place: end });
  return stops;
}

/** The cover for a tour: from its title, then where they sleep, then the destination. The form names the same one. */
export const tourCover = (tour: TourDetails): CoverName => coverFor(tour.title, ...(routeOf(tour) ?? []).filter((stop) => stop.nights).map((stop) => stop.place), tour.destination);

/**
 * The customer's document, built field by field from what they may see. The costs go in only to work out each
 * final price; no cost, profit or private note is copied across.
 */
export function customerContents(tour: TourDetails, costs: TourCosts, settings: Pick<DocumentSettings, "company" | "signature">, ids: { thvId: string; number: string }): TourQuotation {
  const activities = clean(tour.activities.map((a) => a.name)).length;
  return {
    company: { name: COMPANY.brand, legalName: COMPANY.legalName, tagline: COMPANY.tagline, phone: settings.company.phone, email: settings.company.email, website: settings.company.website, address: settings.company.address },
    // Named one by one: spreading an object here could carry something private along.
    thvId: ids.thvId,
    number: ids.number,
    date: tour.date,
    validUntil: tour.validUntil || undefined,
    guest: tour.guest.trim() || "Guest",
    consultant: { name: tour.consultant.name, phone: tour.consultant.phone },
    title: tour.title.trim() || (tour.destination.trim() ? `${tour.destination.trim()} tour` : "Tour"),
    destination: tour.destination.trim(),
    startDate: tour.startDate || undefined,
    endDate: tourEnd(tour) || undefined,
    nights: tourNights(tour),
    days: tour.days.length,
    adults: tour.adults ?? 0,
    children: tour.children ?? 0,
    childAges: tour.children ? tour.childAges.trim() || undefined : undefined,
    infants: tour.infants || undefined,
    route: routeOf(tour),
    plan: tour.days.map((day, i) => ({
      number: dayNumber(day, i),
      date: dayDate(tour, i) || undefined,
      title: day.title.trim() || `Day ${dayNumber(day, i)}`,
      from: day.from.trim() || undefined,
      to: day.to.trim() || undefined,
      activities: clean(day.activities.split("\n").map((line) => line.replace(/^\s*[-•*]\s*/, ""))),
      meals: day.meals,
      overnight: day.overnight ? { kind: day.overnight, text: day.overnightText.trim() || (day.overnight === "stay" ? "At the hotel" : "On the way") } : undefined,
    })),
    options: tour.options.flatMap((option) => {
      const stays = option.stays.filter((stay) => stay.hotel.trim());
      const { price, perPerson, advance, second, balance } = priceOption(tour, costs, option);
      if (!stays.length && !price) return [];
      return [{
        name: option.name.trim() || "Hotel option",
        price: price || undefined,
        priceFor: peopleText(tour) ? `for ${peopleText(tour)}` : undefined,
        perPerson: tour.payment.perPerson && price ? perPerson : undefined,
        payments: price ? [
          { label: "Advance to book", amount: advance, due: tour.payment.advanceDue || undefined },
          { label: "Second payment", amount: second, due: tour.payment.secondDue || undefined },
          { label: "Balance", amount: balance, due: tour.payment.balanceDue || undefined },
        ].filter((p) => p.amount > 0) : [],
        stays: stays.map((stay) => {
          const { days, checkIn, checkOut, nights } = stayDates(tour, option, stay);
          return {
            hotel: stay.hotel.trim(),
            location: stay.location.trim() || undefined,
            category: stay.category === "Resort" ? "Resort" as const : stay.category ? Number(stay.category) : undefined,
            days: days || undefined, checkIn: checkIn || undefined, checkOut: checkOut || undefined, nights: nights || undefined,
            room: [stay.roomCategory, stay.roomType].map((s) => s.trim()).filter(Boolean).join(", ") || undefined,
            rooms: stay.rooms ?? undefined,
            sharing: stay.sharing || undefined,
            extras: [count(stay.extraBeds, "extra bed"), count(stay.childrenWithoutBed, "child", "children") && `${count(stay.childrenWithoutBed, "child", "children")} without bed`].filter(Boolean),
            mealPlan: stay.mealPlan ? MEAL_PLANS[stay.mealPlan] : undefined,
            description: stay.description.trim() || undefined,
            remarks: stay.remarks.trim() || undefined,
            mapUrl: stay.mapUrl.trim() || undefined,
            photos: stay.photos.slice(0, 3),
          };
        }),
      }];
    }),
    transport: tour.transport.vehicle.trim() ? [
      { label: "Vehicle", value: [(tour.transport.count ?? 1) > 1 && `${tour.transport.count} ×`, tour.transport.ac, tour.transport.vehicle.trim()].filter(Boolean).join(" ") },
      { label: "Pickup", value: tour.transport.pickup.trim() },
      { label: "Drop", value: tour.transport.drop.trim() },
      { label: "Covers", value: tour.transport.covers.trim() },
    ].filter((row) => row.value) : undefined,
    activities: activities ? tour.activities.filter((a) => a.name.trim()).map((a) => {
      const i = tour.days.findIndex((day) => day.id === a.dayId);
      return {
        order: i < 0 ? tour.days.length : i,
        row: {
          day: i < 0 ? undefined : `Day ${dayNumber(tour.days[i], i)}`,
          date: (i < 0 ? a.date : a.date || dayDate(tour, i)) || undefined,
          name: a.name.trim(), location: a.location.trim() || undefined, time: a.time.trim() || undefined, duration: a.duration.trim() || undefined,
          description: [a.description, a.remarks].map((s) => s.trim()).filter(Boolean).join(" ") || undefined,
        },
      };
    }).sort((a, b) => a.order - b.order).map(({ row }) => row) : undefined,
    inclusions: clean(tour.inclusions),
    exclusions: clean(tour.exclusions),
    notes: clean(tour.notes),
    bank: tour.bank.show && (tour.bank.account.trim() || tour.bank.upi.trim()) ? {
      holder: tour.bank.holder, bank: tour.bank.bank, account: tour.bank.account, ifsc: tour.bank.ifsc, branch: tour.bank.branch || undefined, upi: tour.bank.upi || undefined,
      qr: tour.bank.showQr && tour.bank.upi.trim() ? `upi://pay?pa=${encodeURIComponent(tour.bank.upi.trim())}&pn=${encodeURIComponent(tour.bank.holder.trim() || COMPANY.legalName)}&cu=INR` : undefined,
    } : undefined,
    terms: tour.terms.map(({ heading, lines }) => ({ heading: heading.trim() || undefined, lines: clean(lines) })).filter((group) => group.lines.length),
    signature: tour.signature && settings.signature.name ? { name: settings.signature.name, role: settings.signature.role || undefined } : undefined,
    cover: tour.cover || tourCover(tour),
  };
}

/** The team's own copy of a tour: every option's cost and profit. */
export function tourInternal(tour: TourDetails, costs: TourCosts, ids: { thvId: string; number: string }): InternalSheet {
  const rupees = (n: number) => `${n < 0 ? "−" : ""}₹${Math.abs(n).toLocaleString("en-IN")}`;
  return {
    title: tour.title || tour.destination || "Tour quotation", thvId: ids.thvId, number: ids.number, guest: tour.guest,
    sections: [
      ...tour.options.map((option) => {
        const p = priceOption(tour, costs, option);
        const rows: [string, string][] = costs.options[option.id]?.lump != null ? [["One price from the supplier", rupees(costs.options[option.id].lump!)]]
          : [...option.stays.map((stay, i): [string, string] => [`${stay.hotel || `Hotel ${i + 1}`}, ${p.stays[i].nights} nights`, rupees(p.stays[i].total)]), ["Costs for the whole trip", rupees(p.shared)]];
        return { title: option.name, rows: [...rows, ["Supplier cost", rupees(p.supplier)], ["Selling price", rupees(p.price)], ["Profit", rupees(p.profit)], ["Advance", rupees(p.advance)], ["Balance", rupees(p.balance + p.second)]] as [string, string][] };
      }),
      { title: "Costs for the whole trip", rows: (Object.keys(SHARED_COSTS) as (keyof typeof SHARED_COSTS)[]).flatMap((key): [string, string][] => (costs.shared[key] ? [[SHARED_COSTS[key], rupees(costs.shared[key]!)]] : [])) },
      { title: "Activity providers", rows: tour.activities.filter((a) => a.provider).map((a): [string, string] => [a.name, a.provider]) },
      { title: "Team note", rows: [], note: costs.note },
    ],
  };
}

export type TourProblem = { step: number; text: string; /** Worth stopping for, rather than just checking. */ serious?: boolean };

/** What to look at before sending, in the order of the form. */
export function tourProblems(tour: TourDetails, costs: TourCosts, today: string): TourProblem[] {
  const list: TourProblem[] = [];
  const add = (step: number, text: string, serious = false) => list.push({ step, text, serious });
  if (!tour.guest.trim()) add(0, "Add the customer's name.", true);
  if (!tour.phone.trim() && !tour.email.trim()) add(0, "Add a phone number or email for the customer.");
  if (!tour.destination.trim()) add(0, "Add the destination.");
  if (!tour.startDate) add(0, "Choose the day the trip starts.");
  else if (tour.startDate < today) add(0, "The trip starts in the past.");
  if (tour.validUntil && tour.validUntil < today) add(0, "The “valid until” date has passed.", true);
  if ((tour.adults ?? 0) + (tour.children ?? 0) === 0) add(0, "Add how many people are travelling.");
  tour.days.forEach((day, i) => {
    if (!day.title.trim() && !day.activities.trim()) add(1, `Day ${dayNumber(day, i)} is empty.`);
  });
  for (const option of tour.options) {
    const named = option.stays.filter((stay) => stay.hotel.trim());
    if (!named.length) add(2, `${option.name} has no hotel.`);
    else {
      const open = tour.days.slice(0, -1).filter((day) => day.overnight !== "travel" && !option.stays.some((s) => s.id === option.nights[day.id]));
      if (open.length) add(2, `${option.name}: no hotel is chosen for the night of ${open.map((day) => `day ${dayNumber(day, tour.days.indexOf(day))}`).join(", ")}.`);
    }
    const { price, belowCost } = priceOption(tour, costs, option);
    if (!price) add(4, `${option.name} has no price.`, true);
    if (belowCost) add(4, `${option.name} is priced below what it costs you.`, true);
  }
  if (!tour.terms.some((group) => /cancel/i.test(group.heading + group.lines.join(" ")))) add(5, "The terms don't say what happens on cancellation.");
  if (tour.bank.show && !tour.bank.account.trim() && !tour.bank.upi.trim()) add(5, "Bank details are switched on but empty.");
  return list;
}
