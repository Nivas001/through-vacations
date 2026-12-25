import type { Booking, Departure, Enquiry, PaymentMethod } from "@/lib/types";

export type PublishedDeparture = Departure & { websiteSeats: number };

export type ConfirmedItineraryDay = {
  day: number;
  title: string;
  description: string;
  meals?: string;
  overnight?: string;
};

export type ConfirmedHotel = {
  name: string;
  city: string;
  checkIn: string;
  checkOut: string;
  roomType: string;
  confirmationNo?: string;
  mapUrl?: string;
};

export type ConfirmedTransport = {
  mode: string;
  pickupPoint: string;
  reportingTime: string;
  details: string;
  flightOrTrainNo?: string;
};

export type ConfirmedCoordinator = {
  name: string;
  phone: string;
  whatsapp: string;
  role?: string;
};

export type ConfirmedVoucher = {
  label: string;
  url: string;
  category: "ticket" | "hotel" | "itinerary" | "invoice" | "other";
};

export type ConfirmedTripDetails = {
  welcomeNote: string;
  finalItinerary: ConfirmedItineraryDay[];
  hotels: ConfirmedHotel[];
  transport: ConfirmedTransport[];
  coordinator: ConfirmedCoordinator;
  rulesAndNotes: string[];
  packingChecklist: string[];
  vouchers: ConfirmedVoucher[];
  publishedToProfile: boolean;
  updatedAt: string;
};

export type RequestPayment = {
  id: string;
  requestReference: string;
  amount: number;
  method: PaymentMethod;
  note: string;
  recordedBy: string;
  createdAt: string;
};

export type TravelRequestMeta = {
  confirmedTotal: number | null;
  tripDetails: ConfirmedTripDetails | null;
  payments: RequestPayment[];
  internalNotes?: string;
  followUp?: string | null;
  /** Team only: false when the request was sent without signing in, so the customer has no page to see it on. */
  hasAccount?: boolean;
};

export type TravelRequest =
  | ({ kind: "booking"; row: Booking; departureId: string | null } & Partial<TravelRequestMeta>)
  | ({ kind: "quote"; row: Enquiry; departureId: null } & Partial<TravelRequestMeta>);

export type UserProfileInfo = {
  phone: string;
  city: string;
};

export type CmsKey = "packages" | "offers" | "announcement" | "floating_banner" | "faqs" | "stories" | "gallery" | "settings" | "theme" | "quote_itineraries";

export type SavedQuoteItinerary = {
  id: string;
  title: string;
  destination: string;
  travelDates: string;
  passengers: string;
  hotelDetails: string;
  roomConfig: string;
  transportation: string;
  mealPlan: string;
  sightseeing: string;
  inclusions: string;
  exclusions: string;
  totalPrice: string;
  paymentTerms: string;
  cancellationPolicy: string;
  updatedAt: string;
};

export type PublicThemeConfig = {
  /** Whether public visitors can see and choose the Christmas Winter theme. */
  christmasEnabledForPublic: boolean;
  /** Whether public visitors see the Christmas Winter theme by default (unless they manually switch). */
  christmasDefaultForPublic: boolean;
  /** Whether admins can see & preview the Christmas Winter theme for themselves even when hidden from public. */
  christmasAdminPreview: boolean;
  /** Short festive event badge label shown when the Christmas theme is active. */
  eventLabel: string;
  updatedAt: string;
};

export const DEFAULT_PUBLIC_THEME_CONFIG: PublicThemeConfig = {
  christmasEnabledForPublic: true,
  christmasDefaultForPublic: true,
  christmasAdminPreview: true,
  eventLabel: "Winter & Christmas Edition",
  updatedAt: "2026-12-09T00:00:00.000Z",
};

export type FloatingBannerConfig = {
  /** Unique ID — bumped whenever an admin pushes a new banner so dismissed visitors see the new one. */
  id: string;
  enabled: boolean;
  departureId?: string;
  badge?: string;
  title: string;
  description: string;
  image: string;
  ctaLabel: string;
  href: string;
  updatedAt: string;
};

export type GalleryPhoto = {
  id: string;
  src: string;
  title: string;
  location: string;
  category: "Domestic" | "International" | "Upcoming" | "Moments";
};

export type UserAchievement = {
  slug: string;
  awardedAt: string;
  sourceRef: string | null;
  awardedBy: string;
  revealedAt: string | null;
  notifiedAt: string | null;
};

export type CustomerSummary = {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string;
  city: string;
  createdAt: number;
  bookingsCount: number;
  completedCount: number;
  totalPaid: number;
  achievements: string[];
};

export type ChatMessage = { id: string; sender: "traveler" | "team"; body: string; createdAt: string };

export type ChatThread = {
  travelerId: string;
  name: string;
  email: string;
  lastMessage: string;
  lastSender: ChatMessage["sender"];
};

export const bookingStates = ["held", "new", "contacted", "confirmed", "paid", "completed", "cancelled"] as const;
export const quoteStates = ["new", "contacted", "quoted", "won", "closed"] as const;
export const requestStatusLabels = {
  held: "Seats blocked",
  new: "Received",
  contacted: "Contacted",
  confirmed: "Confirmed",
  paid: "Paid",
  completed: "Completed",
  cancelled: "Cancelled",
  quoted: "Quote ready",
  won: "Accepted",
  closed: "Closed",
} as const;

export const DEFAULT_STRANGER_TRIP_RULES = [
  "Carry a valid government-issued photo ID (Aadhaar / Passport / Driving Licence) for hotel check-in and permits.",
  "Seats blocked online are held temporarily while our Puducherry desk confirms details with you on WhatsApp/call. A 50% advance payment confirms your seat.",
  "Be respectful and punctual with the group schedule so fellow Solo, Couple, and Family travellers enjoy a smooth journey.",
  "Room sharing is allocated based on your preference (Solo private, Couple/Twin, Family, or Group shared) and confirmed in writing before payment.",
  "Through Vacations reserves the right to adjust sightseeing order due to weather, traffic, or local authority advisories for group safety.",
];

export function emptyTripDetails(): ConfirmedTripDetails {
  return {
    welcomeNote: "",
    finalItinerary: [],
    hotels: [],
    transport: [],
    coordinator: { name: "", phone: "", whatsapp: "", role: "" },
    rulesAndNotes: [],
    packingChecklist: [],
    vouchers: [],
    publishedToProfile: false,
    updatedAt: new Date().toISOString(),
  };
}

export function indiaDate(date = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(date);
}
