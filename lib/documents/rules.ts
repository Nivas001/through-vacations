import { activityDates, activityQuoteContents, activityTitle, activityVoucherContents, priceActivities, type ActivityQuoteCosts, type ActivityQuoteDetails, type ActivityVoucherDetails } from "./activity";
import { formatINR } from "@/lib/site";
import { hotelQuoteContents, hotelVoucherContents, priceHotel, type HotelInfo, type HotelQuoteCosts, type HotelQuoteDetails, type HotelVoucherCosts, type HotelVoucherDetails } from "./hotel";
import type { DocumentKind } from "./kinds";
import { priceTransport, transportQuoteContents, transportVoucherContents, tripName, type TransportQuoteCosts, type TransportQuoteDetails, type TransportVoucherDetails } from "./transport";
import { priceOption } from "./pricing";
import { priceTicket, ticketDates, ticketDestination, ticketQuoteContents, ticketTitle, ticketVoucherContents, type TicketMode, type TicketQuoteCosts, type TicketQuoteDetails, type TicketVoucherDetails } from "./ticket";
import { customerContents } from "./tour-contents";
import type { DocumentSettings, TourCosts, TourDetails } from "./tour";

export type Forms = {
  tour: { details: TourDetails; costs: TourCosts };
  hotel: { details: HotelQuoteDetails; costs: HotelQuoteCosts };
  transport: { details: TransportQuoteDetails; costs: TransportQuoteCosts };
  activity: { details: ActivityQuoteDetails; costs: ActivityQuoteCosts };
  flight: { details: TicketQuoteDetails; costs: TicketQuoteCosts };
  train: { details: TicketQuoteDetails; costs: TicketQuoteCosts };
  "hotel-voucher": { details: HotelVoucherDetails; costs: HotelVoucherCosts };
  "transport-voucher": { details: TransportVoucherDetails; costs: HotelVoucherCosts };
  "activity-voucher": { details: ActivityVoucherDetails; costs: HotelVoucherCosts };
  "ticket-voucher": { details: TicketVoucherDetails; costs: HotelVoucherCosts };
};
type Ids = { thvId: string; number: string };
type ListColumns = { title: string; destination: string; startDate: string; validUntil: string; price: string; bookingRef: string };
export type Rules<K extends DocumentKind = DocumentKind> = {
  /** What the list shows and searches. `price` is what the customer pays, never a cost. */
  columns: (form: Forms[K]) => ListColumns;
  /** What the customer is sent. */
  contents: (form: Forms[K], settings: Pick<DocumentSettings, "company" | "signature">, ids: Ids) => object;
  /** Hotels to remember for next time. */
  hotels: (details: Forms[K]["details"]) => Partial<HotelInfo>[];
};

const range = (prices: number[]) => {
  const real = prices.filter(Boolean);
  if (!real.length) return "";
  return real.length === 1 ? formatINR(real[0]) : `${formatINR(Math.min(...real))} to ${formatINR(Math.max(...real))}`;
};

const ticketRules = (mode: TicketMode): Rules<TicketMode> => ({
  columns: ({ details, costs }) => ({ title: ticketTitle(mode, details), destination: ticketDestination(details), startDate: ticketDates(details).first, validUntil: details.validUntil, bookingRef: "", price: range([priceTicket(mode, details, costs).price]) }),
  contents: ({ details, costs }, settings, ids) => ticketQuoteContents(mode, details, costs, settings, ids),
  hotels: () => [],
});

export const RULES: { [K in DocumentKind]: Rules<K> } = {
  tour: {
    columns: ({ details, costs }) => ({
      title: details.title, destination: details.destination, startDate: details.startDate, validUntil: details.validUntil, bookingRef: "",
      price: range(details.options.map((option) => priceOption(details, costs, option).price)),
    }),
    contents: ({ details, costs }, settings, ids) => customerContents(details, costs, settings, ids),
    hotels: (details) => details.options.flatMap((o) => o.stays).map(({ hotel, location, category, description, mapUrl, photos }) => ({ name: hotel, city: location, category, description, mapUrl, photos })),
  },
  hotel: {
    columns: ({ details, costs }) => ({ title: details.hotel.name, destination: details.hotel.city, startDate: details.checkIn, validUntil: details.validUntil, bookingRef: "", price: range([priceHotel(details, costs).price]) }),
    contents: ({ details, costs }, settings, ids) => hotelQuoteContents(details, costs, settings, ids),
    hotels: (details) => [details.hotel],
  },
  transport: {
    columns: ({ details, costs }) => ({ title: tripName(details), destination: details.drop, startDate: details.startDate, validUntil: details.validUntil, bookingRef: "", price: range([priceTransport(details, costs).price]) }),
    contents: ({ details, costs }, settings, ids) => transportQuoteContents(details, costs, settings, ids),
    hotels: () => [],
  },
  activity: {
    columns: ({ details, costs }) => ({ title: activityTitle(details), destination: details.destination, startDate: activityDates(details).first, validUntil: details.validUntil, bookingRef: "", price: range([priceActivities(details, costs).price]) }),
    contents: ({ details, costs }, settings, ids) => activityQuoteContents(details, costs, settings, ids),
    hotels: () => [],
  },
  flight: ticketRules("flight"),
  train: ticketRules("train"),
  "ticket-voucher": {
    columns: ({ details }) => ({ title: ticketTitle(details.mode, details), destination: ticketDestination(details), startDate: ticketDates(details).first, validUntil: "", bookingRef: details.bookingRef, price: "" }),
    contents: ({ details }, settings, ids) => ticketVoucherContents(details, settings, ids),
    hotels: () => [],
  },
  "activity-voucher": {
    columns: ({ details }) => ({ title: details.activity.name, destination: details.activity.location, startDate: details.activity.date, validUntil: "", bookingRef: details.bookingRef, price: "" }),
    contents: ({ details }, settings, ids) => activityVoucherContents(details, settings, ids),
    hotels: () => [],
  },
  "transport-voucher": {
    columns: ({ details }) => ({ title: tripName(details), destination: details.drop, startDate: details.startDate, validUntil: "", bookingRef: details.bookingRef, price: "" }),
    contents: ({ details }, settings, ids) => transportVoucherContents(details, settings, ids),
    hotels: () => [],
  },
  "hotel-voucher": {
    columns: ({ details }) => ({
      title: details.hotel.name, destination: details.hotel.city, startDate: details.use === "stay" ? details.checkIn : details.visits.find((v) => v.date)?.date ?? "", validUntil: "", bookingRef: details.bookingRef, price: "",
    }),
    contents: ({ details }, settings, ids) => hotelVoucherContents(details, settings, ids),
    hotels: (details) => [details.hotel],
  },
};
