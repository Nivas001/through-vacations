import type { BroadcastDesign } from "@/lib/travel/email-templates";

export type AudienceKind = "users" | "departure" | "subscribers" | "custom";
export type BroadcastStatus = "draft" | "scheduled" | "sending" | "sent" | "partial" | "failed" | "cancelled";

export type WorkspaceFolder =
  | { kind: "campaigns"; filter: "all" | "scheduled" | "draft" | "sent" }
  | { kind: "all_contacts" }
  | { kind: "category"; name: string }
  | { kind: "uncategorized" }
  | { kind: "users" }
  | { kind: "departure" };

export type BroadcastRecipient = {
  email: string;
  name: string;
  meta?: string;
  status?: string;
  seats?: number;
  createdAt?: string;
  groupName?: string;
  source?: string;
};

export type BroadcastCampaign = {
  id: string;
  subject: string;
  headline: string;
  badgeText: string;
  message: string;
  ctaLabel: string;
  ctaUrl: string;
  highlightLabel: string;
  highlightValue: string;
  highlightNote: string;
  design?: BroadcastDesign | null;
  audienceKind: AudienceKind;
  audienceLabel: string;
  departureId: string | null;
  includeHeld: boolean;
  selectedRecipients: BroadcastRecipient[] | null;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  status: BroadcastStatus;
  scheduledFor: string | null;
  sentAt: string | null;
  sentBy: string;
  createdAt: string;
  updatedAt: string;
};

export type DepartureOption = {
  id: string;
  packageSlug: string;
  packageTitle: string;
  startDate: string;
  status: string;
  seatsBooked: number;
  confirmedEmails: number;
  heldEmails: number;
};

export type ResendQuotaSummary = {
  tierName: string;
  source?: "resend_api" | "resend_headers" | "local_log";
  syncedAt?: string | null;
  syncNote?: string | null;
  dailyLimit: number;
  monthlyLimit: number;
  dailyUsed: number;
  dailyBroadcast: number;
  dailyTransactional: number;
  dailyFailed: number;
  dailyRemaining: number;
  monthlyUsed: number;
  monthlyBroadcast: number;
  monthlyTransactional: number;
  monthlyFailed: number;
  monthlyRemaining: number;
  dailyResetAt: string;
  monthlyResetAt: string;
  recent7d: { day: string; broadcast: number; transactional: number; total: number }[];
};

export type BroadcastMeta = {
  resendConfigured: boolean;
  resendFrom: string;
  adminEmail: string;
  quota: ResendQuotaSummary;
  audiences: {
    users: { count: number; recipients: BroadcastRecipient[] };
    subscribers: { count: number; recipients: BroadcastRecipient[] };
  };
  subscriberGroups?: { name: string; count: number }[];
  departures: DepartureOption[];
  campaigns: BroadcastCampaign[];
};

export type StarterPreset = {
  id: string;
  title: string;
  subtitle: string;
  audienceKind: AudienceKind;
  badgeText: string;
  subject: string;
  headline: string;
  message: string;
  highlightLabel: string;
  highlightValue: string;
  highlightNote: string;
  ctaLabel: string;
  ctaUrl: string;
  design?: BroadcastDesign;
};

export const DEFAULT_DESIGN: BroadcastDesign = {
  theme: "royal",
  preheader: "",
  heroImageUrl: "",
  heroCaption: "",
  heroLinkUrl: "",
  galleryImages: [],
  factPills: [],
  checklistTitle: "",
  checklistItems: [],
  featuredTrips: [],
  secondaryCtaLabel: "",
  secondaryCtaUrl: "",
  includeWhatsappCta: false,
  whatsappMessage: "",
  showTrustBar: true,
  showSignature: false,
  signatureName: "",
  signatureRole: "",
};

export const STARTER_PRESETS: StarterPreset[] = [
  {
    id: "destination-spotlight",
    title: "Luxury Destination Spotlight",
    subtitle: "Magazine-style showcase with hero photo, gallery & trip cards",
    audienceKind: "subscribers",
    badgeText: "CURATED DISPATCH",
    subject: "Escape to turquoise waters, {{name}} — Handpicked island getaways",
    headline: "Your next postcard-worthy escape awaits, {{name}}",
    message:
      "Some journeys are meant to be rushed. Others are crafted to slow time down.\n\nWe've just opened **private & small-group slots** for our highest-rated tropical escapes—complete with ocean-view stays, seamless airport transfers, and zero hidden surprises.",
    highlightLabel: "SUBSCRIBER PRIVILEGE CODE",
    highlightValue: "ESCAPE2000",
    highlightNote: "Apply when reserving any international getaway this week.",
    ctaLabel: "Explore Curated Trips",
    ctaUrl: "https://throughvacations.com/international",
    design: {
      theme: "editorial",
      preheader: "Handpicked Maldives, Bali & Thailand getaways with ₹2,000 insider privilege",
      heroImageUrl: "/media/maldives-5.webp",
      heroCaption: "Crystal lagoons & overwater sunsets — curated end-to-end by Through Vacations",
      heroLinkUrl: "https://throughvacations.com/international",
      factPills: [
        { label: "Duration", value: "4N – 5N" },
        { label: "Stays", value: "4★ & 5★" },
        { label: "Flights & Visa", value: "Assisted" },
      ],
      galleryImages: [
        { url: "/media/bali.webp", caption: "Bali cliffside & Ubud retreats" },
        { url: "/media/thailand-2.webp", caption: "Krabi & Phi Phi island hopping" },
      ],
      featuredTrips: [
        {
          title: "Maldives",
          subtitle: "4 nights / 5 days · International",
          price: "Custom Quote",
          imageUrl: "/media/maldives-5.webp",
          href: "https://throughvacations.com/packages/maldives",
          tag: "LUXURY PICK",
        },
        {
          title: "Dubai",
          subtitle: "4 nights / 5 days · International",
          price: "Custom Quote",
          imageUrl: "/media/dubai-2.webp",
          href: "https://throughvacations.com/packages/dubai",
          tag: "BESTSELLER",
        },
      ],
      includeWhatsappCta: true,
      whatsappMessage: "Hi Through Vacations! I saw your Curated Dispatch email and would love a custom quote.",
      showTrustBar: true,
      showSignature: true,
      signatureName: "Team Through Vacations",
      signatureRole: "Curated Journeys Desk · Puducherry",
    },
  },
  {
    id: "newsletter-offer",
    title: "Exclusive Subscriber Offer",
    subtitle: "Early-access deal & promo code for newsletter subscribers",
    audienceKind: "subscribers",
    badgeText: "SUBSCRIBER EXCLUSIVE",
    subject: "Early Access for {{name}} — Unlock ₹1,500 off our next departure",
    headline: "You heard it first, {{name}}",
    message:
      "Because you're on the Through Vacations insider list, you get **48-hour early access** before seats open to the public.\n\nOur next curated group departure is live with handpicked stays, verified captains, and seamless transfers. Use the exclusive subscriber code below when reserving your seat.",
    highlightLabel: "SUBSCRIBER EARLY-ACCESS CODE",
    highlightValue: "INSIDER1500",
    highlightNote: "Valid for the next 48 hours for newsletter subscribers only. Limited seats per batch.",
    ctaLabel: "Claim Early Access",
    ctaUrl: "https://throughvacations.com/upcoming",
    design: {
      theme: "sunset",
      preheader: "48-hour early access + ₹1,500 off our next group departure",
      heroImageUrl: "/media/dubai-2.webp",
      heroCaption: "Early-access seats open exclusively for Through Vacations subscribers",
      heroLinkUrl: "https://throughvacations.com/upcoming",
      checklistTitle: "WHAT'S INCLUDED IN EVERY BATCH",
      checklistItems: [
        "Handpicked boutique stays & verified local transport",
        "Dedicated Through Vacations Trip Captain throughout",
        "Zero hidden charges — transparent all-in pricing",
      ],
      includeWhatsappCta: true,
      showTrustBar: true,
      showSignature: true,
      signatureName: "Team Through Vacations",
      signatureRole: "Puducherry Travel Desk",
    },
  },
  {
    id: "stranger-trip-briefing",
    title: "Stranger Trip Briefing",
    subtitle: "Meeting point, packing list & group info for trip attendees",
    audienceKind: "departure",
    badgeText: "TRIP BRIEFING",
    subject: "Final Departure Briefing for {{name}} — Packing & Pickup Details",
    headline: "We're almost ready to roll, {{name}}!",
    message:
      "Your bags should be almost packed! Here are the final pickup and coordination details for our upcoming group departure.\n\nPlease arrive **20 minutes before boarding**, carry a valid government photo ID, and keep your Traveller Profile handy for live itinerary updates.",
    highlightLabel: "BOARDING POINT & REPORTING TIME",
    highlightValue: "Reporting 8:30 PM · Departure 9:00 PM IST",
    highlightNote: "Your trip captain will share live location on the group WhatsApp 2 hours prior.",
    ctaLabel: "View My Trip Details",
    ctaUrl: "https://throughvacations.com/profile",
    design: {
      theme: "midnight",
      preheader: "Final pickup time, packing checklist & captain details inside",
      heroImageUrl: "/media/ladakh.webp",
      heroCaption: "Your upcoming Stranger Trip departure briefing",
      factPills: [
        { label: "Reporting", value: "8:30 PM IST" },
        { label: "Departure", value: "9:00 PM IST" },
        { label: "Carry", value: "Govt Photo ID" },
      ],
      checklistTitle: "ESSENTIAL PACKING CHECKLIST",
      checklistItems: [
        "Original government-issued photo ID (Aadhaar / Driving License)",
        "Comfortable walking shoes, power bank & light jacket",
        "Personal medications & reusable water bottle",
      ],
      includeWhatsappCta: true,
      whatsappMessage: "Hi Through Vacations! I have a quick question about my upcoming trip briefing.",
      showTrustBar: true,
    },
  },
  {
    id: "important-site-update",
    title: "Important Site Update",
    subtitle: "Critical announcement for all registered website members",
    audienceKind: "users",
    badgeText: "IMPORTANT UPDATE",
    subject: "Important update for your Through Vacations account, {{name}}",
    headline: "A quick, important update from Through Vacations",
    message:
      "Hi {{name}},\n\nWe're writing to share an important update for all registered Through Vacations members. Your saved trips, invoices, and verified bookings are always accessible from your Traveller Profile.\n\nIf you have any questions or upcoming travel plans, reply directly to this email or message our Puducherry desk on WhatsApp.",
    highlightLabel: "",
    highlightValue: "",
    highlightNote: "",
    ctaLabel: "Open Traveller Profile",
    ctaUrl: "https://throughvacations.com/profile",
    design: {
      theme: "royal",
      showTrustBar: true,
      includeWhatsappCta: true,
    },
  },
  {
    id: "new-batch-open",
    title: "New Batch Open",
    subtitle: "Announce fresh Stranger Trip dates & limited seats",
    audienceKind: "subscribers",
    badgeText: "NEW DEPARTURE",
    subject: "New dates just dropped, {{name}} — Small-group seats now open",
    headline: "Fresh small-group dates are live",
    message:
      "Hi {{name}},\n\nWe just opened registrations for our newest small-group Stranger Trip batches. As always, we cap every batch to keep the group close-knit and effortless.\n\nYou can lock your seat instantly online and settle the balance after our coordinator confirms your slot.",
    highlightLabel: "BATCH CAPACITY",
    highlightValue: "14 Travellers Max · Instant Seat Hold",
    highlightNote: "Zero hidden charges · Verified stays & dedicated trip captain included.",
    ctaLabel: "Explore Upcoming Trips",
    ctaUrl: "https://throughvacations.com/upcoming",
    design: {
      theme: "royal",
      preheader: "New small-group Stranger Trip dates just dropped — capped at 14 seats",
      heroImageUrl: "/media/munnar-alleppey-3.webp",
      heroCaption: "Fresh small-group batches open now — instant seat hold online",
      heroLinkUrl: "https://throughvacations.com/upcoming",
      factPills: [
        { label: "Batch Cap", value: "14 Travellers" },
        { label: "Booking", value: "Instant Hold" },
        { label: "Captain", value: "Included" },
      ],
      includeWhatsappCta: true,
      showTrustBar: true,
    },
  },
];

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function formatIstDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16).replace("T", " ");
  return (
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(d) + " IST"
  );
}

export function toLocalDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function tomorrowAtHour(hour: number): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(hour, 0, 0, 0);
  return toLocalDateTimeInputValue(d);
}

export function hoursFromNow(hours: number): string {
  const d = new Date(Date.now() + hours * 3_600_000);
  d.setMinutes(Math.ceil(d.getMinutes() / 5) * 5, 0, 0);
  return toLocalDateTimeInputValue(d);
}

export function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const esc = (v: string) => {
    const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map((c) => esc(c ?? "")).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
