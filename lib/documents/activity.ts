import { indiaDate } from "@/lib/travel/types";
import { plusDays } from "@/lib/travel/group-trips";
import type { ActivityInfo, ActivityQuotation, ActivityVoucher, InternalSheet } from "./contents";
import { coverFor, type Cover, type CoverName } from "./cover";
import { bankOf, blankHotelVoucherCosts, BOOKING_STATES, clean, companyOf, groups, rupees, sum, type HotelVoucherCosts, type Problem, type VoucherSource } from "./hotel";
import { blankCovers, blankSale, breakdownOf, coversOf, paymentsOf, sell, type Covers, type OnePayment, type SaleCosts } from "./sale";
import { dayDate, newId, type Bank, type DocumentSettings, type TermsGroup, type TourActivity, type TourDetails } from "./tour";
import { peopleText } from "./tour-contents";

type Person = { clientId: string; guest: string; phone: string; whatsapp: string; email: string; consultant: { name: string; phone: string }; date: string };
type Party = { adults: number | null; children: number | null; childAges: string; infants: number | null; names: string[] };

export type Activity = {
  id: string; name: string; category: string; location: string; mapUrl: string; description: string; date: string; time: string; duration: string;
  /** Where to report. */
  reporting: string;
  /** Who runs it. On a quotation only the team sees this; a voucher prints it. */
  provider: string;
  ageLimit: string; weightLimit: string; photos: string[];
};
/** How many join, when it is not everyone. */
export type QuoteActivity = Activity & { adults: number | null; children: number | null };

/** What an activity can come with. */
export const INCLUDES = { tickets: "Entry tickets", equipment: "Equipment", safety: "Safety equipment", guide: "Guide or instructor", transfers: "Transfers", food: "Food and refreshments" } as const;
export type Include = keyof typeof INCLUDES;

export type ActivityQuoteDetails = Person & Party & {
  enquiryRef: string; validUntil: string; title: string; destination: string; activities: QuoteActivity[]; covers: Covers<Include>;
  payment: OnePayment; showBreakdown: boolean; showPerPerson: boolean;
  inclusions: string[]; exclusions: string[]; policies: TermsGroup[]; bank: Bank & { show: boolean }; terms: TermsGroup[]; signature: boolean; cover?: Cover;
};

/** Amounts for everyone together, beside the rates for each person. */
export const ACTIVITY_COSTS = { group: "Group rate", private: "Private charge", equipment: "Equipment", guide: "Guide", transfer: "Transfers", tickets: "Entry tickets", other: "Other" } as const;
export type ActivityRates = { adult: number | null; child: number | null } & Record<keyof typeof ACTIVITY_COSTS, number | null>;
export type ActivityQuoteCosts = SaleCosts & { activities: Record<string, ActivityRates> };

export type ActivityVoucherDetails = Person & Party & {
  quotationRef: string; bookingRef: string; bookingState: (typeof BOOKING_STATES)[number]; activity: Activity; reportTime: string;
  contact: string; contactPhone: string; confirmationNumber: string; ticketRef: string; tickets: number | null;
  requests: string[]; inclusions: string[]; instructions: string[]; terms: TermsGroup[]; payment: string; emergency: { name: string; phone: string };
};

export const blankActivityPlan = (): Activity => ({ id: newId(), name: "", category: "", location: "", mapUrl: "", description: "", date: "", time: "", duration: "", reporting: "", provider: "", ageLimit: "", weightLimit: "", photos: [] });
export const blankQuoteActivity = (): QuoteActivity => ({ ...blankActivityPlan(), adults: null, children: null });
export const blankRates = (): ActivityRates => ({ adult: null, child: null, group: null, private: null, equipment: null, guide: null, transfer: null, tickets: null, other: null });

const person = (settings: DocumentSettings): Person & Party => ({
  clientId: "", guest: "", phone: "", whatsapp: "", email: "", consultant: settings.consultants[0] ?? { name: "", phone: "" }, date: indiaDate(), adults: 2, children: null, childAges: "", infants: null, names: [],
});
export const blankActivityQuote = (settings: DocumentSettings): ActivityQuoteDetails => ({
  ...person(settings), enquiryRef: "", validUntil: plusDays(indiaDate(), settings.validDays), title: "", destination: "", activities: [blankQuoteActivity()], covers: blankCovers(INCLUDES),
  payment: { advance: { kind: "%", value: settings.advancePercent }, advanceDue: "", balanceDue: "" }, showBreakdown: true, showPerPerson: false, inclusions: [], exclusions: [], policies: structuredClone(settings.activityPolicies),
  bank: { ...settings.bank, show: Boolean(settings.bank.account || settings.bank.upi) }, terms: structuredClone(settings.terms), signature: Boolean(settings.signature.name),
});
export const blankActivityQuoteCosts = (): ActivityQuoteCosts => ({ ...blankSale(), activities: {} });
export function blankActivityVoucher(settings: DocumentSettings): ActivityVoucherDetails {
  const base = person(settings);
  return {
    ...base, quotationRef: "", bookingRef: "", bookingState: "Confirmed", activity: blankActivityPlan(), reportTime: "", contact: "", contactPhone: "", confirmationNumber: "", ticketRef: "", tickets: null,
    requests: [], inclusions: [], instructions: [...settings.activityInstructions], terms: [], payment: "", emergency: { ...base.consultant },
  };
}
export const blankActivityVoucherCosts = blankHotelVoucherCosts;

/** Who joins one activity: everyone, unless a number is typed for it. */
export const joining = (quote: Pick<ActivityQuoteDetails, "adults" | "children">, item: Pick<QuoteActivity, "adults" | "children">) => ({ adults: item.adults ?? quote.adults ?? 0, children: item.children ?? quote.children ?? 0 });

export function priceActivities(quote: ActivityQuoteDetails, costs: ActivityQuoteCosts) {
  const activities = quote.activities.map((item) => {
    const { adult, child, ...together } = costs.activities[item.id] ?? blankRates();
    const { adults, children } = joining(quote, item);
    return { id: item.id, adults, children, total: (adult ?? 0) * adults + (child ?? 0) * children + sum(Object.values(together)) };
  });
  const people = (quote.adults ?? 0) + (quote.children ?? 0);
  const sold = sell(sum(activities.map((a) => a.total)), costs, quote.payment);
  return { ...sold, activities, perPerson: people > 0 ? Math.round(sold.price / people) : 0 };
}

const named = (quote: Pick<ActivityQuoteDetails, "activities">) => quote.activities.filter((a) => a.name.trim());
export function activityTitle(quote: Pick<ActivityQuoteDetails, "title" | "destination" | "activities">): string {
  const names = named(quote).map((a) => a.name.trim());
  return quote.title.trim() || (names.length === 1 ? names[0] : names.length === 2 ? names.join(" and ") : names.length ? `${names.length} activities${quote.destination.trim() ? ` in ${quote.destination.trim()}` : ""}` : "");
}
export const activityCover = (quote: Pick<ActivityQuoteDetails, "title" | "destination" | "activities">): CoverName => coverFor(quote.destination, quote.title, ...quote.activities.map((a) => a.location));
/** The first and last day of anything in the quotation. */
export const activityDates = (quote: Pick<ActivityQuoteDetails, "activities">) => {
  const dates = quote.activities.map((a) => a.date).filter(Boolean).sort();
  return { first: dates[0] ?? "", last: dates.at(-1) ?? "" };
};

const infoOf = (a: Activity): ActivityInfo => ({
  name: a.name.trim() || "Activity", category: a.category.trim() || undefined, location: a.location.trim() || undefined, mapUrl: a.mapUrl.trim() || undefined, description: a.description.trim() || undefined, date: a.date || undefined,
  time: a.time.trim() || undefined, duration: a.duration.trim() || undefined, reporting: a.reporting.trim() || undefined, ageLimit: a.ageLimit.trim() || undefined, weightLimit: a.weightLimit.trim() || undefined, photos: a.photos.slice(0, 3),
});
type Ids = { thvId: string; number: string };

/** The customer's quotation. Who runs each activity stays off it. */
export function activityQuoteContents(quote: ActivityQuoteDetails, costs: ActivityQuoteCosts, settings: Pick<DocumentSettings, "company" | "signature">, ids: Ids): ActivityQuotation {
  const sold = priceActivities(quote, costs);
  const { included, extras } = coversOf(INCLUDES, quote.covers, "Ask us for the price");
  const { first, last } = activityDates(quote);
  return {
    company: companyOf(settings), thvId: ids.thvId, number: ids.number, date: quote.date, validUntil: quote.validUntil || undefined, guest: quote.guest.trim() || "Guest",
    consultant: { name: quote.consultant.name, phone: quote.consultant.phone }, title: activityTitle(quote) || "Activities", destination: quote.destination.trim() || undefined,
    startDate: first || undefined, endDate: last !== first ? last : undefined, people: peopleText(quote) || undefined, childAges: quote.children ? quote.childAges.trim() || undefined : undefined, names: clean(quote.names),
    activities: named(quote).map((a) => ({ ...infoOf(a), people: a.adults !== null || a.children !== null ? peopleText({ ...joining(quote, a), infants: null }) || undefined : undefined })),
    price: sold.price || undefined, perPerson: quote.showPerPerson && sold.price ? sold.perPerson || undefined : undefined,
    breakdown: breakdownOf(sold, costs, quote.showBreakdown, "Price"), payments: paymentsOf(sold, quote.payment),
    inclusions: [...included, ...clean(quote.inclusions)], extras, exclusions: clean(quote.exclusions), policies: groups(quote.policies), bank: bankOf(quote.bank), terms: groups(quote.terms),
    signature: quote.signature && settings.signature.name ? { name: settings.signature.name, role: settings.signature.role || undefined } : undefined, cover: quote.cover || activityCover(quote),
  };
}

/** The customer's voucher. What it costs and the private note are not in it. */
export function activityVoucherContents(v: ActivityVoucherDetails, settings: Pick<DocumentSettings, "company">, ids: Ids): ActivityVoucher {
  return {
    company: companyOf(settings), number: ids.number, thvId: ids.thvId || undefined, date: v.date, status: v.bookingState, bookingRef: v.bookingRef || undefined, quotationRef: v.quotationRef || undefined,
    guest: { name: v.guest.trim() || "Guest", phone: v.phone.trim() || undefined, people: peopleText(v) || undefined, childAges: v.children ? v.childAges.trim() || undefined : undefined, names: clean(v.names) },
    activity: { ...infoOf(v.activity), reportTime: v.reportTime.trim() || undefined }, provider: v.activity.provider.trim() || undefined,
    contact: v.contact.trim() || v.contactPhone.trim() ? { name: v.contact.trim(), phone: v.contactPhone.trim() } : undefined,
    confirmationNumber: v.confirmationNumber.trim() || undefined, ticketRef: v.ticketRef.trim() || undefined, tickets: v.tickets || undefined,
    requests: clean(v.requests), inclusions: clean(v.inclusions), instructions: clean(v.instructions), terms: groups(v.terms), payment: v.payment.trim() || undefined,
    emergency: v.emergency.name.trim() || v.emergency.phone.trim() ? { name: v.emergency.name, phone: v.emergency.phone } : undefined,
  };
}

/** What the provider needs to run it, and nothing about money or the customer's phone number. */
export function activityProviderContents(v: ActivityVoucherDetails, settings: Pick<DocumentSettings, "company">, ids: Ids): ActivityVoucher {
  const { quotationRef: _quotation, bookingRef: _booking, guest, activity, ...rest } = activityVoucherContents(v, settings, ids);
  void _quotation; void _booking;
  return {
    ...rest, audience: "provider", guest: { ...guest, phone: undefined }, activity: { ...activity, photos: [], mapUrl: undefined, description: undefined }, instructions: [], terms: [], payment: undefined,
    emergency: { name: v.consultant.name, phone: v.consultant.phone },
  };
}

type Money = { details: ActivityVoucherDetails; costs: HotelVoucherCosts };

/** One activity of a quotation. Money is copied only when it is the only one, because the price is for all of them together. */
export function voucherFromActivityQuote(quote: ActivityQuoteDetails, costs: ActivityQuoteCosts, item: QuoteActivity, from: VoucherSource, settings: DocumentSettings): Money {
  const { clientId, guest, phone, whatsapp, email, consultant, childAges, infants, names } = quote;
  const { adults: _adults, children: _children, ...activity } = item;
  void _adults; void _children;
  const { supplier, price } = priceActivities(quote, costs);
  const only = named(quote).length === 1;
  const who = joining(quote, item);
  return {
    details: {
      ...blankActivityVoucher(settings), clientId, guest, phone, whatsapp, email, consultant, adults: who.adults || null, children: who.children || null, childAges, infants, names, quotationRef: from.number, bookingRef: from.bookingRef, bookingState: "On request",
      activity, tickets: who.adults + who.children || null, inclusions: [...coversOf(INCLUDES, quote.covers, "").included, ...clean(quote.inclusions)], terms: quote.policies.filter((p) => clean(p.lines).length), emergency: { ...consultant },
    },
    costs: { ...blankActivityVoucherCosts(), supplier: costs.supplier, supplierContact: costs.supplierContact, ...(only ? { cost: supplier || null, price: price || null } : {}) },
  };
}

/** One activity of a tour. The tour's price covers the whole trip, so no money is copied. */
export function voucherFromTourActivity(tour: TourDetails, item: TourActivity, from: VoucherSource, settings: DocumentSettings): Money {
  const { clientId, guest, phone, whatsapp, email, consultant, adults, children, childAges, infants } = tour;
  const day = tour.days.findIndex((d) => d.id === item.dayId);
  return {
    details: {
      ...blankActivityVoucher(settings), clientId, guest, phone, whatsapp, email, consultant, adults, children, childAges, infants, quotationRef: from.number, bookingRef: from.bookingRef, bookingState: "On request", emergency: { ...consultant },
      activity: { ...blankActivityPlan(), name: item.name, category: item.category, location: item.location, description: item.description, date: item.date || (day < 0 ? "" : dayDate(tour, day)), time: item.time, duration: item.duration, provider: item.provider },
      tickets: (adults ?? 0) + (children ?? 0) || null, requests: clean([item.remarks]),
    },
    costs: blankActivityVoucherCosts(),
  };
}

const line = (label: string, amount: number | null): [string, string][] => (amount ? [[label, rupees(amount)]] : []);
export function activityQuoteInternal(quote: ActivityQuoteDetails, costs: ActivityQuoteCosts, ids: Ids): InternalSheet {
  const p = priceActivities(quote, costs);
  return {
    title: activityTitle(quote) || "Activity quotation", ...{ thvId: ids.thvId, number: ids.number }, guest: quote.guest,
    sections: [
      { title: "Price", rows: [["Supplier cost", rupees(p.supplier)], ["Selling price", rupees(p.price)], ...line("Discount given", p.discount), ...(costs.final === null ? line("Tax in the price", p.tax) : []), ["Profit", rupees(p.profit)], ["Advance", rupees(p.advance)], ["Balance", rupees(p.balance)]] },
      ...(costs.lump !== null ? [{ title: "How the cost is made up", rows: [["One price from the supplier", rupees(costs.lump)]] as [string, string][] }] : quote.activities.map((a, i) => {
        const { adult, child, ...together } = costs.activities[a.id] ?? blankRates();
        const { adults, children, total } = p.activities[i];
        return {
          title: a.name.trim() || `Activity ${i + 1}`,
          rows: [...line(`${adults} × ${rupees(adult ?? 0)} for each adult`, adults * (adult ?? 0)), ...line(`${children} × ${rupees(child ?? 0)} for each child`, children * (child ?? 0)), ...(Object.keys(ACTIVITY_COSTS) as (keyof typeof ACTIVITY_COSTS)[]).flatMap((key) => line(ACTIVITY_COSTS[key], together[key])), ["Cost", rupees(total)], ["Provider", a.provider]] as [string, string][],
        };
      })),
      { title: "Supplier", rows: [["Name", costs.supplier], ["Contact", costs.supplierContact]] },
      { title: "Private note", rows: [], note: costs.note },
    ],
  };
}
export function activityVoucherInternal(v: ActivityVoucherDetails, costs: HotelVoucherCosts, ids: Ids): InternalSheet {
  const money = (n: number | null) => (n === null ? "" : rupees(n));
  return {
    title: v.activity.name || "Activity voucher", thvId: ids.thvId, number: ids.number, guest: v.guest,
    sections: [
      { title: "Money", rows: [["Supplier cost", money(costs.cost)], ["Selling price", money(costs.price)], ["Profit", costs.price !== null && costs.cost !== null ? rupees(costs.price - costs.cost) : ""], ["Paid by customer", money(costs.paid)], ["Balance from customer", costs.price !== null ? rupees(costs.price - (costs.paid ?? 0)) : ""]] },
      { title: "Supplier", rows: [["Name", costs.supplier], ["Contact", costs.supplierContact], ["Payment to supplier", costs.supplierPayment], ["Provider", v.activity.provider], ["Confirmation number", v.confirmationNumber], ["Ticket reference", v.ticketRef]] },
      { title: "Private note", rows: [], note: costs.note },
    ],
  };
}

export function activityQuoteProblems(quote: ActivityQuoteDetails, costs: ActivityQuoteCosts, today: string): Problem[] {
  const list: Problem[] = [];
  const { price, belowCost } = priceActivities(quote, costs);
  const all = named(quote);
  if (!quote.guest.trim()) list.push({ step: 0, text: "Add the customer's name.", serious: true });
  if (!quote.phone.trim() && !quote.email.trim()) list.push({ step: 0, text: "Add a phone number or email for the customer." });
  if (quote.validUntil && quote.validUntil < today) list.push({ step: 0, text: "The “valid until” date has passed.", serious: true });
  if (!all.length) list.push({ step: 1, text: "Add an activity.", serious: true });
  else if (all.length < quote.activities.length) list.push({ step: 1, text: "An activity has no name, so it is not printed." });
  const undated = all.filter((a) => !a.date);
  if (undated.length) list.push({ step: 1, text: `Choose the date for ${undated.map((a) => a.name.trim()).join(", ")}.` });
  if (all.some((a) => a.date && a.date < today)) list.push({ step: 1, text: "An activity date is in the past." });
  if (!price) list.push({ step: 2, text: "There is no price.", serious: true });
  if (belowCost) list.push({ step: 2, text: "The price is below what it costs you.", serious: true });
  if (![...quote.policies, ...quote.terms].some((g) => /cancel/i.test(g.heading) && clean(g.lines).length)) list.push({ step: 3, text: "Nothing says what happens on cancellation." });
  return list;
}

export function activityVoucherProblems(v: ActivityVoucherDetails, today: string): Problem[] {
  const list: Problem[] = [];
  const { activity } = v;
  if (!v.guest.trim()) list.push({ step: 0, text: "Add the customer's name.", serious: true });
  if (!activity.name.trim()) list.push({ step: 1, text: "Add the activity's name.", serious: true });
  if (!activity.date) list.push({ step: 1, text: "Choose the activity date.", serious: true });
  else if (activity.date < today) list.push({ step: 1, text: "The activity date is in the past." });
  if (!activity.time.trim() && !v.reportTime.trim()) list.push({ step: 1, text: "Add the reporting time or starting time.", serious: true });
  if (!activity.reporting.trim() && !activity.location.trim()) list.push({ step: 1, text: "Say where the customer reports.", serious: true });
  if (v.bookingState === "Confirmed" && !v.confirmationNumber.trim() && !v.ticketRef.trim()) list.push({ step: 2, text: "It says Confirmed, but there is no confirmation number or ticket reference.", serious: true });
  if (v.bookingState === "On request" && (v.confirmationNumber.trim() || v.ticketRef.trim())) list.push({ step: 2, text: "It still says “On request”, but you have a confirmation. Change the booking status to Confirmed." });
  if (!v.emergency.phone.trim()) list.push({ step: 3, text: "Add a number the customer can call for help." });
  return list;
}
