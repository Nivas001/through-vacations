// Shapes mirror the future Supabase tables: packages, bookings, enquiries, messages, subscribers, branches, site_settings.

export type Region = "India" | "International";

export type TravelStyle =
  | "Solo"
  | "Couples"
  | "Honeymoon"
  | "Family"
  | "Friends"
  | "Group"
  | "Corporate"
  | "Student"
  | "Beach"
  | "Nature"
  | "City"
  | "Culture";

export type TravellerType = "Solo" | "Couples" | "Family" | "Group";

export type SharingPreference =
  | "Solo Private"
  | "Couple / Twin"
  | "Group Shared"
  | "Family Room";

export type DayPace = "Easy" | "Active" | "Adventure" | "Travel day" | "Free";

export type ItineraryDay = {
  title: string;
  description: string;
  /** Short stops shown as chips, in the order of the day. */
  stops?: string[];
  /** A planner's aside, written in our voice. */
  tip?: string;
  pace?: DayPace;
  /** Where you sleep that night; "Departure" on the last day. */
  overnight?: string;
};

export type PackageDayOption = {
  id: string;
  label: string;
  badge?: string;
  bullets: string[];
  stops?: string[];
};

export type PackageDurationDay = {
  day: number;
  title: string;
  subtitle?: string;
  badge?: string;
  bullets: string[];
  stops?: string[];
  overnight?: string;
  /** Optional selectable sightseeing branches for the day (e.g., Option A: Mahabalipuram vs Option B: Chidambaram). */
  options?: PackageDayOption[];
};

export type PackageDurationPlan = {
  nights: number;
  days: number;
  durationLabel: string;
  /** Optional short tab/column label when tiers vary by occupancy rather than nights (e.g. "2 Adults", "Family (4A)"). */
  tabLabel?: string;
  pricePerPerson: number;
  minPax: number;
  priceBasis: string;
  summary: string;
  stayBreakdown?: string;
  mealsSummary?: string;
  upgradeBadge?: string;
  highlights?: string[];
  travellerPreset?: { type: TravellerType; adults: number; children: number };
  itinerary: PackageDurationDay[];
  inclusions: string[];
  exclusions: string[];
};

export type PackageVehicleKind =
  | "scooter"
  | "car"
  | "transfer-car"
  | "bus"
  | "boat"
  | "resort"
  | "solo"
  | "couple"
  | "family"
  | "friends"
  | "group";

export type PackageMode = {
  id: string;
  label: string;
  shortLabel: string;
  vehicleKind: PackageVehicleKind;
  transportLabel?: string;
  pickupDrop: string;
  subtitle: string;
  idealFor: string;
  travellerPreset?: { type: TravellerType; adults: number; children: number };
  plans: PackageDurationPlan[];
  terms: string[];
};

export type SignatureVisual =
  | {
      kind: "elevation";
      title: string;
      subtitle: string;
      stops: { name: string; elevationM: number; tag: string }[];
    }
  | {
      kind: "coastal-zones";
      title: string;
      subtitle: string;
      zones: { name: string; vibe: string; timing: string; highlight: string }[];
    }
  | {
      kind: "twin-city";
      title: string;
      subtitle: string;
      hubs: { name: string; role: string; tag: string; highlights: string[] }[];
    }
  | {
      kind: "wildlife-heritage";
      title: string;
      subtitle: string;
      pillars: { name: string; area: string; note: string; tag: string }[];
    };

export type DestinationSignature = {
  epithet: string;
  telemetry: string;
  lead: string;
  accent: "emerald" | "amber" | "sky" | "rose" | "indigo" | "teal";
  visual: SignatureVisual;
  localFlavours: { name: string; detail: string }[];
  insiderTip: { title: string; body: string };
};

export type TravelPackage = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  destination: string;
  region: Region;
  nights: number;
  days: number;
  durationLabel: string;
  summary: string;
  image: string;
  imageAlt: string;
  poster?: string;
  gallery: string[];
  /** Indicative per-person starting price. null = quote on request. */
  price: number | null;
  currency: "INR";
  priceNote: string;
  /** ISO date; the price is hidden after this date. */
  validUntil: string | null;
  styles: TravelStyle[];
  bestMonths: number[]; // 1-12
  highlights: string[];
  inclusions: string[];
  exclusions: string[];
  itinerary: ItineraryDay[];
  /** Optional multi-mode & duration-slider tiers supplied directly by Through Vacations. */
  modes?: PackageMode[];
  modeSelectorLabel?: string;
  planSelectorLabel?: string;
  priceNotes?: string[];
  optionalSightseeing?: { title: string; note: string }[];
  destinationSignature?: DestinationSignature;
  /** Optional extra note added by Admin; rendered on the website only when non-empty. */
  extraDetailsTitle?: string;
  extraDetailsBody?: string;
  sourceUrl: string;
  facts?: TripFacts;
  /** True for multi-destination combo packages (e.g., Munnar & Alleppey, Singapore & Malaysia). */
  isCombo?: boolean;
  featured: boolean;
  published: boolean;
};

export type TripFacts = {
  /** Airport or railhead you arrive at. */
  gateway: string;
  /** IATA-style code shown on boarding-pass UI. */
  code: string;
  /** Typical flight or journey from Chennai; always approximate. */
  fromChennai: string;
  international: boolean;
  /** Paperwork line, no guarantees. */
  paperwork: string;
  /** Suggested nights range [min, max]. */
  nights: [number, number];
  /** Rough travel "weight" 1 (light) - 5 (heavy) for flights and transfers. */
  transfer: 1 | 2 | 3 | 4 | 5;
  /** Overnight bases, in order; used to count hotel changes. */
  bases: string[];
};

export type Mood = {
  id: string;
  label: string;
  blurb: string;
  styles: TravelStyle[];
  image: string;
};

export type BookingStatus =
  | "held"
  | "new"
  | "contacted"
  | "confirmed"
  | "paid"
  | "completed"
  | "cancelled";

export type Traveller = { name: string; age?: number };

export type AddOn = "flights" | "visa" | "extra-nights" | "travel-insurance";

/** The two offices. Every lead is owned by one of them. */
export type BranchId = "pondicherry" | "chennai";

export type Branch = {
  id: BranchId;
  name: string;
  city: string;
  /** Street address; empty until the owner confirms it, and the UI then says "by appointment". */
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  hours: string;
  manager: string;
  /** Free-text query for the embedded map. */
  mapQuery: string;
};

export type LeadSource = "website" | "walk-in" | "phone" | "whatsapp" | "instagram" | "referral";

export type PaymentMethod = "upi" | "cash" | "card" | "bank";

/** Money received against a booking: an advance, an instalment or the balance. */
export type Payment = { id: string; amount: number; method: PaymentMethod; note: string; at: string };

/** Site-wide offer banner, switched on from the travel desk. */
/** One line on the departures ticker above the navbar: a trip leaving soon, an offer, a reminder. */
export type Notice = {
  id: string;
  active: boolean;
  /** ISO date (yyyy-mm-dd) shown as "08 NOV"; the notice hides itself once the day has passed. Empty: no date. */
  date: string;
  /** e.g. "Yelagiri weekend with fellow travellers" */
  title: string;
  /** Short status, e.g. "6 seats left". */
  detail: string;
  cta: string;
  href: string;
};
/** The ticker. Notices rotate in order. */
export type Announcement = { enabled: boolean; notices: Notice[] };

/** A promotion shown on the Offers page, managed from the travel desk. */
export type Offer = {
  id: string;
  title: string;
  /** Holiday it links to; its photo and duration are reused. */
  packageSlug: string;
  /** Per-person "from" price; null shows "Quote on request". */
  price: number | null;
  /** Optional struck-through price; only set when the business publishes one. */
  was: number | null;
  badge: string;
  description: string;
  /** ISO date; the offer hides itself after this day. */
  validUntil: string | null;
  active: boolean;
};

/** One line in a record's timeline: status changes, notes, assignments. */
export type Activity = { at: string; text: string };

/** What the customer chose in the Trip Shaper. Cabin and seats are preferences until a planner confirms them. */
export type TripPass = {
  fromCode: string;
  fromCity: string;
  toCode: string;
  toCity: string;
  cabin: "Premium" | "Economy";
  seats: string[];
  /** Straight-line estimate; null when we have no location for the holiday. */
  distanceKm: number | null;
  days: number;
  pace: string;
};

export type Booking = {
  id: string;
  reference: string;
  packageSlug: string;
  packageTitle: string;
  startDate: string; // ISO
  adults: number;
  children: number;
  rooms: number;
  addOns: AddOn[];
  lead: { name: string; email: string; phone: string; city: string; country: string };
  notes: string;
  estimate: number | null;
  status: BookingStatus;
  internalNotes: string;
  createdAt: string;
  branch?: BranchId;
  source?: LeadSource;
  history?: Activity[];
  payments?: Payment[];
  /** ISO date to get back to the customer. */
  followUp?: string;
  /** Present when the request came through the Trip Shaper ticket flow. */
  pass?: TripPass;
  /** Traveller category chosen during booking or seat holding. */
  travellerType?: TravellerType;
  /** Room / sharing preference (especially for stranger / group trips). */
  sharingPreference?: SharingPreference;
  /** ISO timestamp when the traveller agreed to trip rules & conditions. */
  rulesAcceptedAt?: string;
  /** ISO timestamp indicating temporary seat hold expiry guidance. */
  holdExpiresAt?: string;
  /** Selected package mode/tier when booked from a multi-mode destination page. */
  selectedMode?: string;
  /** Selected duration label (e.g., "2 Nights / 3 Days"). */
  selectedDuration?: string;
  /** Selected sightseeing branch option (e.g., "Option A – Mahabalipuram"). */
  selectedOption?: string;
};

export type EnquiryStatus = "new" | "contacted" | "quoted" | "won" | "closed";

export type Enquiry = {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone: string;
  departureCity: string;
  departureCountry: string;
  destinations: string;
  dates: string;
  flexibleDates: boolean;
  travellers: number;
  budget: string;
  currency: string;
  styles: TravelStyle[];
  notes: string;
  status: EnquiryStatus;
  internalNotes: string;
  createdAt: string;
  branch?: BranchId;
  source?: LeadSource;
  history?: Activity[];
  followUp?: string;
};

export type MessageStatus = "new" | "replied" | "archived";

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  branch: BranchId;
  status: MessageStatus;
  createdAt: string;
};

export type Subscriber = { id: string; email: string; createdAt: string };

export type SiteSettings = {
  headline: string;
  intro: string;
  email: string;
  phone: string;
  whatsapp: string;
  instagram: string;
  location: string;
};

/** A fixed-date group trip: "Kashmir, leaving 14 Dec, 6 seats left". Shown on the homepage, the Upcoming page and the holiday page. */
export type DepartureStatus = "open" | "filling" | "full" | "closed";

export type Departure = {
  id: string;
  /** Holiday it runs; its photo, title and duration are reused. */
  packageSlug: string;
  /** Optional name, e.g. "Christmas group to Kashmir"; the holiday title is used when empty. */
  title: string;
  /** ISO date (yyyy-mm-dd). The trip hides itself once this day has passed. */
  startDate: string;
  /** ISO date; worked out from the holiday length when empty. */
  endDate: string;
  /** Leaving from, e.g. "Chennai". */
  from: string;
  seatsTotal: number;
  seatsBooked: number;
  /** Per-person price for this date; null = quote on request. */
  price: number | null;
  status: DepartureStatus;
  note: string;
  published: boolean;
  /** Trip-specific rules & conditions shown before blocking seats. */
  rules?: string[];
  /** Cancellation & payment policy summary for this departure. */
  cancellationNote?: string;
  /** Traveller categories welcomed on this trip. */
  travellerTypes?: TravellerType[];
  /** Reporting / pickup point and time. */
  meetingPoint?: string;
  /** Temporary hold window in hours (default 48). */
  holdHours?: number;
  /** Optional trip-specific itinerary overriding the base package. */
  customItinerary?: ItineraryDay[];
  /** Optional trip-specific inclusions overriding the base package. */
  inclusions?: string[];
  /** Optional trip-specific exclusions overriding the base package. */
  exclusions?: string[];
  /** When the team last saved it, so two people editing at once can't undo each other. */
  savedAt?: string;
};

/** A question on the FAQ page. */
export type FaqItem = { id: string; topic: string; q: string; a: string; published: boolean };
