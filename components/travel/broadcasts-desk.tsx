"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  CopyPlus,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderPlus,
  Gauge,
  History,
  Mail,
  MailCheck,
  Monitor,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Tag,
  TestTube2,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { BroadcastDesignBuilder } from "@/components/travel/broadcast-design-builder";
import { BulkEmailImporter } from "@/components/travel/bulk-email-importer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageSkeleton } from "@/components/ui/loading-skeletons";
import { Textarea } from "@/components/ui/textarea";
import { BULK_EMAIL_CATEGORIES } from "@/lib/travel/bulk-email-parser";
import type { BroadcastDesign } from "@/lib/travel/email-templates";
import { cn } from "@/lib/utils";

type AudienceKind = "users" | "departure" | "subscribers" | "custom";
type BroadcastStatus = "draft" | "scheduled" | "sending" | "sent" | "partial" | "failed" | "cancelled";
type MainTab = "compose" | "campaigns" | "directory";
type DirectorySubTab = "subscribers" | "users" | "departure";
type CampaignFilter = "all" | "scheduled" | "draft" | "sent";

type BroadcastRecipient = {
  email: string;
  name: string;
  meta?: string;
  status?: string;
  seats?: number;
  createdAt?: string;
  groupName?: string;
  source?: string;
};

type BroadcastCampaign = {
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

type DepartureOption = {
  id: string;
  packageSlug: string;
  packageTitle: string;
  startDate: string;
  status: string;
  seatsBooked: number;
  confirmedEmails: number;
  heldEmails: number;
};

type ResendQuotaSummary = {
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

type BroadcastMeta = {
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

type StarterPreset = {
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

const DEFAULT_DESIGN: BroadcastDesign = {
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

const STARTER_PRESETS: StarterPreset[] = [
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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatIstDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16).replace("T", " ");
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d) + " IST";
}

function toLocalDateTimeInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function tomorrowAtHour(hour: number): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(hour, 0, 0, 0);
  return toLocalDateTimeInputValue(d);
}

function hoursFromNow(hours: number): string {
  const d = new Date(Date.now() + hours * 3_600_000);
  d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
  return toLocalDateTimeInputValue(d);
}

function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const escapeCell = (v: string) => {
    let s = v || "";
    if (/^[\t\r =+\-@]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [headers.map(escapeCell).join(","), ...rows.map((r) => r.map(escapeCell).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function BroadcastsDesk() {
  const [meta, setMeta] = useState<BroadcastMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Navigation
  const [activeTab, setActiveTab] = useState<MainTab>("compose");
  const [campaignFilter, setCampaignFilter] = useState<CampaignFilter>("all");
  const [dirSubTab, setDirSubTab] = useState<DirectorySubTab>("subscribers");

  // Composer state
  const [editingCampaignId, setEditingCampaignId] = useState<string>("");
  const [audienceKind, setAudienceKind] = useState<AudienceKind>("subscribers");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [departureId, setDepartureId] = useState("");
  const [includeHeld, setIncludeHeld] = useState(false);
  const [departureRoster, setDepartureRoster] = useState<BroadcastRecipient[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(false);

  const [customRecipients, setCustomRecipients] = useState<BroadcastRecipient[]>([]);
  const [customInput, setCustomInput] = useState("");
  const [showComposerBulkImporter, setShowComposerBulkImporter] = useState(false);
  const [showDirectoryPicker, setShowDirectoryPicker] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [excludedEmails, setExcludedEmails] = useState<string[]>([]);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorSearch, setInspectorSearch] = useState("");

  const [subject, setSubject] = useState("");
  const [badgeText, setBadgeText] = useState("NEW UPDATE");
  const [headline, setHeadline] = useState("");
  const [message, setMessage] = useState("");
  const [showHighlight, setShowHighlight] = useState(false);
  const [highlightLabel, setHighlightLabel] = useState("");
  const [highlightValue, setHighlightValue] = useState("");
  const [highlightNote, setHighlightNote] = useState("");
  const [ctaLabel, setCtaLabel] = useState("Explore Trips");
  const [ctaUrl, setCtaUrl] = useState("https://throughvacations.com/upcoming");
  const [design, setDesign] = useState<BroadcastDesign>(DEFAULT_DESIGN);

  // Delivery mode
  const [deliveryMode, setDeliveryMode] = useState<"now" | "schedule">("now");
  const [scheduledLocal, setScheduledLocal] = useState(() => tomorrowAtHour(9));

  // Preview state
  const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">("desktop");
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewSubject, setPreviewSubject] = useState("");
  const [previewing, setPreviewing] = useState(false);

  // Action busy states
  const [sendingTest, setSendingTest] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [submittingLive, setSubmittingLive] = useState(false);
  const [busyCampaignId, setBusyCampaignId] = useState<string | null>(null);

  // Directory state
  const [dirSearch, setDirSearch] = useState("");
  const [dirGroupFilter, setDirGroupFilter] = useState<string>("__all__");
  const [showDirBulkImporter, setShowDirBulkImporter] = useState(false);
  const [dirSelectedEmails, setDirSelectedEmails] = useState<string[]>([]);
  const [bulkGroupInput, setBulkGroupInput] = useState("");
  const [dirBulkBusy, setDirBulkBusy] = useState(false);
  const [newSubscriberEmail, setNewSubscriberEmail] = useState("");
  const [newSubscriberName, setNewSubscriberName] = useState("");
  const [newSubscriberCategory, setNewSubscriberCategory] = useState("");
  const [addingSubscriber, setAddingSubscriber] = useState(false);
  const [dirDepartureId, setDirDepartureId] = useState("");
  const [dirIncludeHeld, setDirIncludeHeld] = useState(false);
  const [dirDepartureRoster, setDirDepartureRoster] = useState<BroadcastRecipient[]>([]);
  const [loadingDirRoster, setLoadingDirRoster] = useState(false);

  const loadMeta = useCallback(() => {
    setLoading(true);
    setReloadNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      try {
        const res = await fetch("/api/broadcasts", { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to load broadcasts");
        const json = (await res.json()) as BroadcastMeta;
        if (!cancelled) {
          setMeta(json);
          const firstDep = json.departures[0]?.id || "";
          setDepartureId((prev) => prev || firstDep);
          setDirDepartureId((prev) => prev || firstDep);
        }
      } catch {
        if (!cancelled) toast.error("Could not load broadcasts dashboard.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [reloadNonce]);

  // Load departure roster for Composer when departureId / includeHeld changes
  useEffect(() => {
    if (!departureId) return;
    let cancelled = false;
    async function run() {
      setLoadingRoster(true);
      try {
        const res = await fetch(
          `/api/broadcasts?departureId=${encodeURIComponent(departureId)}&includeHeld=${includeHeld ? "1" : "0"}`,
          { cache: "no-store" },
        );
        const data = (res.ok ? await res.json() : { recipients: [] }) as { recipients?: BroadcastRecipient[] };
        if (!cancelled) setDepartureRoster(data.recipients ?? []);
      } catch {
        if (!cancelled) setDepartureRoster([]);
      } finally {
        if (!cancelled) setLoadingRoster(false);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [departureId, includeHeld, reloadNonce]);

  // Load departure roster for Directory tab
  useEffect(() => {
    if (!dirDepartureId || activeTab !== "directory" || dirSubTab !== "departure") return;
    let cancelled = false;
    async function run() {
      setLoadingDirRoster(true);
      try {
        const res = await fetch(
          `/api/broadcasts?departureId=${encodeURIComponent(dirDepartureId)}&includeHeld=${dirIncludeHeld ? "1" : "0"}`,
          { cache: "no-store" },
        );
        const data = (res.ok ? await res.json() : { recipients: [] }) as { recipients?: BroadcastRecipient[] };
        if (!cancelled) setDirDepartureRoster(data.recipients ?? []);
      } catch {
        if (!cancelled) setDirDepartureRoster([]);
      } finally {
        if (!cancelled) setLoadingDirRoster(false);
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [dirDepartureId, dirIncludeHeld, activeTab, dirSubTab, reloadNonce]);

  // Active audience roster before exclusions
  const activeRoster = useMemo<BroadcastRecipient[]>(() => {
    if (audienceKind === "users") return meta?.audiences.users.recipients ?? [];
    if (audienceKind === "subscribers") {
      const allSubs = meta?.audiences.subscribers.recipients ?? [];
      if (selectedCategories.length === 0) return allSubs;
      const targetSet = new Set(selectedCategories.map((c) => c.trim().toLowerCase()));
      return allSubs.filter((r) => targetSet.has((r.groupName || "").trim().toLowerCase()));
    }
    if (audienceKind === "departure") return departureId ? departureRoster : [];
    return customRecipients;
  }, [audienceKind, meta, selectedCategories, departureId, departureRoster, customRecipients]);

  const existingGroupNames = useMemo(
    () => (meta?.subscriberGroups ?? []).map((g) => g.name),
    [meta],
  );

  // Full category catalog: 14 standard categories + any custom groups from D1, with live counts
  const categoryStats = useMemo(() => {
    const countMap = new Map<string, number>();
    for (const g of meta?.subscriberGroups ?? []) {
      countMap.set(g.name.toLowerCase(), g.count);
    }
    const presetLower = new Set(BULK_EMAIL_CATEGORIES.map((c) => c.toLowerCase()));
    const presets = BULK_EMAIL_CATEGORIES.map((name) => ({
      name,
      count: countMap.get(name.toLowerCase()) ?? 0,
      isPreset: true,
    }));
    const custom = (meta?.subscriberGroups ?? [])
      .filter((g) => !presetLower.has(g.name.toLowerCase()))
      .map((g) => ({ name: g.name, count: g.count, isPreset: false }));
    return [...presets, ...custom];
  }, [meta]);

  function toggleComposerCategory(catName: string) {
    setSelectedCategories((prev) => {
      const lower = catName.toLowerCase();
      const exists = prev.some((c) => c.toLowerCase() === lower);
      return exists ? prev.filter((c) => c.toLowerCase() !== lower) : [...prev, catName];
    });
    setExcludedEmails([]);
  }

  // Unified searchable directory pool for "Pick from Directory" inside Custom Pick
  const directoryPickerPool = useMemo<BroadcastRecipient[]>(() => {
    const byEmail = new Map<string, BroadcastRecipient>();
    for (const r of meta?.audiences.users.recipients ?? []) {
      byEmail.set(r.email.toLowerCase(), { ...r, meta: r.meta || "Registered User" });
    }
    for (const r of meta?.audiences.subscribers.recipients ?? []) {
      const key = r.email.toLowerCase();
      if (!byEmail.has(key)) {
        byEmail.set(key, { ...r, meta: r.groupName || "Subscriber" });
      }
    }
    for (const r of departureRoster) {
      const key = r.email.toLowerCase();
      if (!byEmail.has(key)) {
        byEmail.set(key, { ...r, meta: r.meta || "Trip Attendee" });
      }
    }
    const all = Array.from(byEmail.values());
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return all;
    return all.filter(
      (r) =>
        r.email.toLowerCase().includes(q) ||
        (r.name || "").toLowerCase().includes(q) ||
        (r.meta || "").toLowerCase().includes(q) ||
        (r.groupName || "").toLowerCase().includes(q),
    );
  }, [meta, departureRoster, pickerSearch]);

  const excludedSet = useMemo(() => new Set(excludedEmails.map((e) => e.toLowerCase())), [excludedEmails]);

  const selectedRecipients = useMemo(
    () => activeRoster.filter((r) => !excludedSet.has(r.email.toLowerCase())),
    [activeRoster, excludedSet],
  );

  const filteredInspectorRoster = useMemo(() => {
    const q = inspectorSearch.trim().toLowerCase();
    if (!q) return activeRoster;
    return activeRoster.filter(
      (r) =>
        r.email.toLowerCase().includes(q) ||
        (r.name || "").toLowerCase().includes(q) ||
        (r.meta || "").toLowerCase().includes(q),
    );
  }, [activeRoster, inspectorSearch]);

  const buildComposerPayload = useCallback(
    (mode: "preview" | "test" | "draft" | "schedule" | "send") => ({
      mode,
      campaignId: editingCampaignId || "",
      audienceKind,
      subscriberGroups: audienceKind === "subscribers" ? selectedCategories : [],
      departureId: audienceKind === "departure" ? departureId : "",
      includeHeld: audienceKind === "departure" ? includeHeld : false,
      excludedEmails,
      customRecipients: audienceKind === "custom" ? customRecipients : [],
      subject,
      badgeText,
      headline,
      message,
      highlightLabel: showHighlight ? highlightLabel : "",
      highlightValue: showHighlight ? highlightValue : "",
      highlightNote: showHighlight ? highlightNote : "",
      ctaLabel,
      ctaUrl,
      scheduledFor: mode === "schedule" ? new Date(scheduledLocal).toISOString() : "",
      design,
    }),
    [
      editingCampaignId,
      audienceKind,
      selectedCategories,
      departureId,
      includeHeld,
      excludedEmails,
      customRecipients,
      subject,
      badgeText,
      headline,
      message,
      showHighlight,
      highlightLabel,
      highlightValue,
      highlightNote,
      ctaLabel,
      ctaUrl,
      scheduledLocal,
      design,
    ],
  );

  const requestPreview = useCallback(
    async (silent = false) => {
      if (subject.trim().length < 3 || headline.trim().length < 3 || message.trim().length < 10) {
        if (!silent) {
          toast.error("Fill in subject, headline, and at least 10 characters of message to preview.");
        }
        return;
      }
      setPreviewing(true);
      try {
        const res = await fetch("/api/broadcasts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildComposerPayload("preview")),
        });
        const json = (await res.json()) as { html?: string; subject?: string; error?: string };
        if (!res.ok) throw new Error(json.error || "Preview failed");
        setPreviewHtml(json.html || "");
        setPreviewSubject(json.subject || subject);
      } catch (err) {
        if (!silent) toast.error(err instanceof Error ? err.message : "Could not generate preview.");
      } finally {
        setPreviewing(false);
      }
    },
    [subject, headline, message, buildComposerPayload],
  );

  // Auto-debounced live preview when composer has valid content
  useEffect(() => {
    if (activeTab !== "compose") return;
    if (subject.trim().length < 3 || headline.trim().length < 3 || message.trim().length < 10) return;
    const timer = window.setTimeout(() => {
      void requestPreview(true);
    }, 550);
    return () => window.clearTimeout(timer);
  }, [
    activeTab,
    audienceKind,
    subject,
    badgeText,
    headline,
    message,
    showHighlight,
    highlightLabel,
    highlightValue,
    highlightNote,
    ctaLabel,
    ctaUrl,
    design,
    requestPreview,
  ]);

  function applyPreset(preset: StarterPreset) {
    setEditingCampaignId("");
    setAudienceKind(preset.audienceKind);
    setExcludedEmails([]);
    setBadgeText(preset.badgeText);
    setSubject(preset.subject);
    setHeadline(preset.headline);
    setMessage(preset.message);
    const hasHighlight = Boolean(preset.highlightValue);
    setShowHighlight(hasHighlight);
    setHighlightLabel(preset.highlightLabel);
    setHighlightValue(preset.highlightValue);
    setHighlightNote(preset.highlightNote);
    setCtaLabel(preset.ctaLabel);
    setCtaUrl(preset.ctaUrl);
    setDesign({ ...DEFAULT_DESIGN, ...(preset.design ?? {}) });
    toast.success(`Loaded "${preset.title}" template`);
  }

  function resetComposer() {
    setEditingCampaignId("");
    setSubject("");
    setBadgeText("NEW UPDATE");
    setHeadline("");
    setMessage("");
    setShowHighlight(false);
    setHighlightLabel("");
    setHighlightValue("");
    setHighlightNote("");
    setCtaLabel("Explore Trips");
    setCtaUrl("https://throughvacations.com/upcoming");
    setDesign(DEFAULT_DESIGN);
    setExcludedEmails([]);
    setPreviewHtml("");
    setPreviewSubject("");
    setDeliveryMode("now");
  }

  function loadCampaignIntoComposer(c: BroadcastCampaign, asDuplicate: boolean) {
    setEditingCampaignId(asDuplicate ? "" : c.id);
    setAudienceKind(c.audienceKind);
    if (c.departureId) setDepartureId(c.departureId);
    setIncludeHeld(c.includeHeld);
    if (c.audienceKind === "custom" && c.selectedRecipients) {
      setCustomRecipients(c.selectedRecipients);
    }
    setExcludedEmails([]);
    setSubject(asDuplicate ? `${c.subject} (Copy)` : c.subject);
    setBadgeText(c.badgeText || "NEW UPDATE");
    setHeadline(c.headline);
    setMessage(c.message);
    const hasHl = Boolean(c.highlightValue);
    setShowHighlight(hasHl);
    setHighlightLabel(c.highlightLabel || "");
    setHighlightValue(c.highlightValue || "");
    setHighlightNote(c.highlightNote || "");
    setCtaLabel(c.ctaLabel || "");
    setCtaUrl(c.ctaUrl || "");
    setDesign({ ...DEFAULT_DESIGN, ...(c.design ?? {}) });
    if (!asDuplicate && c.status === "scheduled" && c.scheduledFor) {
      setDeliveryMode("schedule");
      const d = new Date(c.scheduledFor);
      if (!Number.isNaN(d.getTime())) setScheduledLocal(toLocalDateTimeInputValue(d));
    } else {
      setDeliveryMode("now");
    }
    setActiveTab("compose");
    toast.success(asDuplicate ? "Campaign duplicated into composer" : "Loaded campaign for editing");
  }

  function handleAddCustomEmails() {
    const tokens = customInput
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length === 0) return;

    const existing = new Set(customRecipients.map((r) => r.email.toLowerCase()));
    const added: BroadcastRecipient[] = [];
    let invalid = 0;

    for (const token of tokens) {
      // Support "Name <email@domain.com>" or plain "email@domain.com"
      const angle = token.match(/^([^<]+)<([^>]+)>$/);
      const name = angle ? angle[1].trim() : "";
      const email = (angle ? angle[2] : token).trim().toLowerCase();
      if (!EMAIL_RE.test(email)) {
        invalid += 1;
        continue;
      }
      if (!existing.has(email)) {
        existing.add(email);
        added.push({ email, name, meta: "Custom pick" });
      }
    }

    if (added.length > 0) {
      setCustomRecipients((prev) => [...prev, ...added]);
      setCustomInput("");
      toast.success(`Added ${added.length} recipient${added.length > 1 ? "s" : ""}`);
    }
    if (invalid > 0) {
      toast.warning(`${invalid} invalid email${invalid > 1 ? "s" : ""} skipped`);
    }
  }

  function toggleCustomRecipient(person: BroadcastRecipient) {
    const key = person.email.toLowerCase();
    setCustomRecipients((prev) => {
      if (prev.some((r) => r.email.toLowerCase() === key)) {
        return prev.filter((r) => r.email.toLowerCase() !== key);
      }
      return [...prev, { email: key, name: person.name || "", meta: person.meta || "Directory pick" }];
    });
  }

  function mergeIntoCustomRecipients(contacts: { email: string; name: string; groupName?: string }[]) {
    setCustomRecipients((prev) => {
      const map = new Map<string, BroadcastRecipient>();
      for (const r of prev) map.set(r.email.toLowerCase(), r);
      for (const c of contacts) {
        const key = c.email.trim().toLowerCase();
        if (!EMAIL_RE.test(key)) continue;
        const existing = map.get(key);
        if (!existing) {
          map.set(key, { email: key, name: c.name || "", meta: c.groupName || "Bulk import" });
        } else if (!existing.name && c.name) {
          map.set(key, { ...existing, name: c.name });
        }
      }
      return Array.from(map.values());
    });
  }

  function startEmailToRecipients(recipients: BroadcastRecipient[]) {
    if (recipients.length === 0) return;
    setAudienceKind("custom");
    setCustomRecipients(
      recipients.map((r) => ({
        email: r.email.toLowerCase(),
        name: r.name || "",
        meta: r.groupName || r.meta || "Selected person",
      })),
    );
    setExcludedEmails([]);
    setActiveTab("compose");
    toast.success(
      recipients.length === 1
        ? `Ready to email ${recipients[0].name || recipients[0].email}`
        : `Loaded ${recipients.length} selected recipients into Composer`,
    );
  }

  function toggleDirSelection(email: string) {
    const key = email.toLowerCase();
    setDirSelectedEmails((prev) => (prev.includes(key) ? prev.filter((e) => e !== key) : [...prev, key]));
  }

  async function handleBulkRemoveSubscribers() {
    if (dirSelectedEmails.length === 0) return;
    if (
      !window.confirm(
        `Permanently remove ${dirSelectedEmails.length} selected contact${dirSelectedEmails.length === 1 ? "" : "s"} from Newsletter & Contact Lists?`,
      )
    ) {
      return;
    }
    setDirBulkBusy(true);
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bulk_remove_subscribers", emails: dirSelectedEmails }),
      });
      const json = (await res.json()) as { removed?: number; error?: string };
      if (!res.ok) throw new Error(json.error || "Could not remove selected contacts");
      toast.success(`Removed ${json.removed ?? dirSelectedEmails.length} contact(s)`);
      setDirSelectedEmails([]);
      loadMeta();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove selected contacts.");
    } finally {
      setDirBulkBusy(false);
    }
  }

  async function handleAssignGroupToSelected() {
    if (dirSelectedEmails.length === 0) return;
    setDirBulkBusy(true);
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_subscriber_group",
          emails: dirSelectedEmails,
          groupName: bulkGroupInput.trim(),
        }),
      });
      const json = (await res.json()) as { updated?: number; groupName?: string; error?: string };
      if (!res.ok) throw new Error(json.error || "Could not update group");
      toast.success(
        json.groupName
          ? `Assigned ${json.updated ?? dirSelectedEmails.length} contact(s) to "${json.groupName}"`
          : `Cleared group tag for ${json.updated ?? dirSelectedEmails.length} contact(s)`,
      );
      setBulkGroupInput("");
      setDirSelectedEmails([]);
      loadMeta();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update group.");
    } finally {
      setDirBulkBusy(false);
    }
  }

  function toggleRecipientExcluded(email: string) {
    const key = email.toLowerCase();
    setExcludedEmails((prev) => (prev.includes(key) ? prev.filter((e) => e !== key) : [...prev, key]));
  }

  async function handleSendTest() {
    if (subject.trim().length < 3 || headline.trim().length < 3 || message.trim().length < 10) {
      toast.error("Fill in subject, headline, and message before sending a test.");
      return;
    }
    setSendingTest(true);
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildComposerPayload("test")),
      });
      const json = (await res.json()) as { sentTo?: string; error?: string };
      if (!res.ok) throw new Error(json.error || "Test send failed");
      toast.success(`Test email sent to ${json.sentTo}`);
      loadMeta();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send test email.");
    } finally {
      setSendingTest(false);
    }
  }

  async function handleSaveDraft() {
    if (!subject.trim() && !headline.trim() && !message.trim()) {
      toast.error("Write a subject, headline, or message before saving a draft.");
      return;
    }
    setSavingDraft(true);
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildComposerPayload("draft")),
      });
      const json = (await res.json()) as { id?: string; error?: string };
      if (!res.ok) throw new Error(json.error || "Could not save draft");
      if (json.id) setEditingCampaignId(json.id);
      toast.success("Draft saved to D1");
      loadMeta();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save draft.");
    } finally {
      setSavingDraft(false);
    }
  }

  async function handleSubmitBroadcast() {
    if (subject.trim().length < 3 || headline.trim().length < 3 || message.trim().length < 10) {
      toast.error("Fill in subject, headline, and at least 10 characters of message first.");
      return;
    }
    if (selectedRecipients.length === 0) {
      toast.error("Select at least 1 recipient before sending or scheduling.");
      return;
    }

    if (deliveryMode === "schedule") {
      const d = new Date(scheduledLocal);
      if (Number.isNaN(d.getTime()) || d.getTime() < Date.now() + 60_000) {
        toast.error("Please pick a schedule time at least 1 minute in the future.");
        return;
      }
      setSubmittingLive(true);
      try {
        const res = await fetch("/api/broadcasts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildComposerPayload("schedule")),
        });
        const json = (await res.json()) as { scheduledFor?: string; recipientCount?: number; error?: string };
        if (!res.ok) throw new Error(json.error || "Could not schedule broadcast");
        toast.success(
          `Scheduled for ${formatIstDateTime(json.scheduledFor)} (${json.recipientCount ?? selectedRecipients.length} recipients)`,
        );
        resetComposer();
        setActiveTab("campaigns");
        setCampaignFilter("scheduled");
        loadMeta();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to schedule broadcast.");
      } finally {
        setSubmittingLive(false);
      }
      return;
    }

    const dailyRem = meta?.quota.dailyRemaining ?? 100;
    const quotaNote =
      selectedRecipients.length > dailyRem
        ? `\n\n⚠️ WARNING: This targets ${selectedRecipients.length} recipients, exceeding your remaining ${dailyRem} Resend Free Tier daily quota.`
        : "";
    const confirmed = window.confirm(
      `Send this branded broadcast email right now to ${selectedRecipients.length} recipient${selectedRecipients.length > 1 ? "s" : ""}? This action cannot be undone.${quotaNote}`,
    );
    if (!confirmed) return;

    setSubmittingLive(true);
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildComposerPayload("send")),
      });
      const json = (await res.json()) as { sentCount?: number; failedCount?: number; error?: string };
      if (!res.ok) throw new Error(json.error || "Broadcast send failed");
      if ((json.failedCount ?? 0) > 0) {
        toast.warning(`Sent ${json.sentCount ?? 0}, failed ${json.failedCount}. Check Resend quota or domain logs.`);
      } else {
        toast.success(`Broadcast delivered to ${json.sentCount ?? 0} recipient(s)!`);
      }
      resetComposer();
      setActiveTab("campaigns");
      setCampaignFilter("sent");
      loadMeta();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send broadcast.");
    } finally {
      setSubmittingLive(false);
    }
  }

  async function handleCampaignAction(action: "send_now" | "cancel" | "delete", campaign: BroadcastCampaign) {
    if (action === "send_now") {
      if (!window.confirm(`Send "${campaign.subject}" immediately to ${campaign.recipientCount} recipient(s)?`)) return;
    } else if (action === "cancel") {
      if (!window.confirm(`Cancel scheduled broadcast "${campaign.subject}"?`)) return;
    } else if (action === "delete") {
      if (!window.confirm(`Permanently delete "${campaign.subject}"?`)) return;
    }

    setBusyCampaignId(campaign.id);
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, id: campaign.id }),
      });
      const json = (await res.json()) as { sentCount?: number; error?: string };
      if (!res.ok) throw new Error(json.error || "Action failed");
      if (action === "send_now") toast.success(`Sent to ${json.sentCount ?? 0} recipient(s)`);
      if (action === "cancel") toast.success("Scheduled broadcast cancelled");
      if (action === "delete") toast.success("Campaign deleted");
      loadMeta();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not complete action.");
    } finally {
      setBusyCampaignId(null);
    }
  }

  async function handleAddSubscriber(e: React.FormEvent) {
    e.preventDefault();
    const email = newSubscriberEmail.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      toast.error("Enter a valid email address.");
      return;
    }
    const activeGroup =
      newSubscriberCategory.trim() ||
      (dirGroupFilter !== "__all__" && dirGroupFilter !== "__ungrouped__" ? dirGroupFilter : "");
    setAddingSubscriber(true);
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_subscriber",
          email,
          name: newSubscriberName.trim(),
          groupName: activeGroup,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error || "Failed to add subscriber");
      setNewSubscriberEmail("");
      setNewSubscriberName("");
      toast.success(`Added ${email} to Contacts${activeGroup ? ` (${activeGroup})` : ""}`);
      loadMeta();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add subscriber.");
    } finally {
      setAddingSubscriber(false);
    }
  }

  async function handleRemoveSubscriber(email: string) {
    if (!window.confirm(`Remove ${email} from Newsletter Subscribers?`)) return;
    try {
      const res = await fetch("/api/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "remove_subscriber", email }),
      });
      if (!res.ok) throw new Error("Failed to remove subscriber");
      toast.success(`Removed ${email}`);
      loadMeta();
    } catch {
      toast.error("Could not remove subscriber.");
    }
  }

  if (loading && !meta) {
    return <PageSkeleton variant="dashboard" />;
  }

  const quota = meta?.quota;
  const dailyPct = quota ? Math.min(100, Math.round((quota.dailyUsed / Math.max(1, quota.dailyLimit)) * 100)) : 0;
  const monthlyPct = quota ? Math.min(100, Math.round((quota.monthlyUsed / Math.max(1, quota.monthlyLimit)) * 100)) : 0;
  const dailyBarColor = dailyPct >= 90 ? "bg-rose-500" : dailyPct >= 70 ? "bg-amber-500" : "bg-emerald-500";
  const monthlyBarColor = monthlyPct >= 90 ? "bg-rose-500" : monthlyPct >= 70 ? "bg-amber-500" : "bg-primary";

  const exceedsDailyQuota = Boolean(quota && deliveryMode === "now" && selectedRecipients.length > quota.dailyRemaining);

  const scheduledCampaigns = (meta?.campaigns ?? []).filter((c) => c.status === "scheduled");
  const draftCampaigns = (meta?.campaigns ?? []).filter((c) => c.status === "draft");
  const sentCampaigns = (meta?.campaigns ?? []).filter((c) => ["sent", "partial", "failed", "cancelled"].includes(c.status));
  const totalDeliveredAllTime = (meta?.campaigns ?? []).reduce((sum, c) => sum + c.sentCount, 0);

  const visibleCampaigns = (meta?.campaigns ?? []).filter((c) => {
    if (campaignFilter === "scheduled") return c.status === "scheduled";
    if (campaignFilter === "draft") return c.status === "draft";
    if (campaignFilter === "sent") return ["sent", "partial", "failed", "cancelled"].includes(c.status);
    return true;
  });

  const max7d = Math.max(1, ...(quota?.recent7d.map((d) => d.total) ?? [1]));

  const audienceCards: {
    id: AudienceKind;
    label: string;
    desc: string;
    count: number;
    icon: typeof Users;
    accent: string;
  }[] = [
    {
      id: "users",
      label: "All Registered Users",
      desc: "Everyone with a website account — for important updates",
      count: meta?.audiences.users.count ?? 0,
      icon: UserCheck,
      accent: "text-blue-600 dark:text-blue-400",
    },
    {
      id: "departure",
      label: "Stranger Trip Group",
      desc: "Travellers booked on a specific upcoming group trip",
      count: departureRoster.length,
      icon: Users,
      accent: "text-violet-600 dark:text-violet-400",
    },
    {
      id: "subscribers",
      label: "Newsletter & Categories",
      desc: "Filter by 1 or more of the 14 bulk categories or all contacts",
      count:
        audienceKind === "subscribers" && selectedCategories.length > 0
          ? activeRoster.length
          : (meta?.audiences.subscribers.count ?? 0),
      icon: Sparkles,
      accent: "text-emerald-600 dark:text-emerald-400",
    },
    {
      id: "custom",
      label: "Custom Pick & CSV",
      desc: "Pick selected people, paste bulk list, or upload CSV",
      count: customRecipients.length,
      icon: UserPlus,
      accent: "text-amber-600 dark:text-amber-400",
    },
  ];

  // Directory filtered lists
  const dirQuery = dirSearch.trim().toLowerCase();
  const dirSubscribers = (meta?.audiences.subscribers.recipients ?? []).filter((r) => {
    if (dirGroupFilter === "__ungrouped__" && (r.groupName || "").trim() !== "") return false;
    if (
      dirGroupFilter !== "__all__" &&
      dirGroupFilter !== "__ungrouped__" &&
      (r.groupName || "").trim().toLowerCase() !== dirGroupFilter.toLowerCase()
    ) {
      return false;
    }
    if (!dirQuery) return true;
    return (
      r.email.toLowerCase().includes(dirQuery) ||
      r.name.toLowerCase().includes(dirQuery) ||
      (r.groupName || "").toLowerCase().includes(dirQuery)
    );
  });
  const dirUsers = (meta?.audiences.users.recipients ?? []).filter(
    (r) => !dirQuery || r.email.toLowerCase().includes(dirQuery) || r.name.toLowerCase().includes(dirQuery),
  );
  const dirDepList = dirDepartureRoster.filter(
    (r) => !dirQuery || r.email.toLowerCase().includes(dirQuery) || r.name.toLowerCase().includes(dirQuery),
  );

  const dirSelectedSet = new Set(dirSelectedEmails);
  const currentDirList = dirSubTab === "subscribers" ? dirSubscribers : dirSubTab === "users" ? dirUsers : dirDepList;
  const allCurrentDirSelected =
    currentDirList.length > 0 && currentDirList.every((r) => dirSelectedSet.has(r.email.toLowerCase()));
  const selectedDirRecipients = currentDirList.filter((r) => dirSelectedSet.has(r.email.toLowerCase()));
  const customEmailSet = new Set(customRecipients.map((r) => r.email.toLowerCase()));

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-extrabold tracking-tight">Email Broadcasts &amp; Campaigns</h1>
            {meta?.resendConfigured ? (
              <Badge
                variant="outline"
                className="gap-1.5 border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              >
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Resend Connected
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="gap-1.5 border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
              >
                <span className="size-1.5 rounded-full bg-amber-500" />
                API Key Missing
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            Send or schedule Minimal Clean Swiss emails to registered members, Stranger Trip groups, or newsletter insiders.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {meta?.resendFrom && (
            <span className="hidden rounded-lg border bg-muted/40 px-2.5 py-1.5 font-mono text-[0.7rem] text-muted-foreground lg:inline-block">
              From: {meta.resendFrom}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={loadMeta} disabled={loading}>
            <RefreshCw className={cn("mr-1.5 size-3.5", loading && "animate-spin")} /> Refresh
          </Button>
        </div>
      </div>

      {meta && !meta.resendConfigured && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300/60 bg-amber-50/80 p-4 text-xs text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100">
          <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <strong>RESEND_API_KEY</strong> is not configured in this environment. You can compose, preview, save drafts,
            and inspect audiences right now — live &amp; scheduled delivery will activate automatically once{" "}
            <code className="rounded bg-amber-200/60 px-1 py-0.5 dark:bg-amber-900/60">RESEND_API_KEY</code> is set.
          </div>
        </div>
      )}

      {quota?.syncNote && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/60 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-100">
          <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{quota.syncNote}</span>
        </div>
      )}

      {/* Resend Free Tier Quota & Executive Summary Strip */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {/* Daily Resend Quota */}
        <Card className="relative overflow-hidden">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
                <Gauge className="size-3.5 text-primary" /> Daily Resend Quota
              </span>
              <Badge
                variant="secondary"
                className={cn(
                  "font-mono text-[0.65rem]",
                  quota?.source === "resend_api" &&
                    "border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
                )}
                title={
                  quota?.source === "resend_api"
                    ? "Synced live from Resend API"
                    : quota?.source === "resend_headers"
                      ? "Synced from Resend API quota headers"
                      : "Tracked from local delivery logs"
                }
              >
                {quota?.source === "resend_api"
                  ? "Live Resend"
                  : quota?.source === "resend_headers"
                    ? "Resend Sync"
                    : "Free Tier"}
              </Badge>
            </div>
            <div className="mt-2.5 flex items-baseline justify-between">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-extrabold">{quota?.dailyRemaining ?? 100}</span>
                <span className="text-xs font-medium text-muted-foreground">left today</span>
              </div>
              <span className="font-mono text-xs text-muted-foreground">
                {quota?.dailyUsed ?? 0}/{quota?.dailyLimit ?? 100}
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn("h-full rounded-full transition-all duration-500", dailyBarColor)}
                style={{ width: `${dailyPct}%` }}
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[0.68rem] text-muted-foreground">
              <span>
                {quota?.dailyBroadcast ?? 0} broadcast · {quota?.dailyTransactional ?? 0} transactional
              </span>
              <span>Resets 5:30 AM IST</span>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Resend Quota + 7d Sparkline */}
        <Card className="relative overflow-hidden">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
                <MailCheck className="size-3.5 text-primary" /> Monthly Resend Quota
              </span>
              <span className="font-mono text-[0.68rem] text-muted-foreground">{monthlyPct}% used</span>
            </div>
            <div className="mt-2.5 flex items-baseline justify-between">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-2xl font-extrabold">
                  {(quota?.monthlyRemaining ?? 3000).toLocaleString("en-IN")}
                </span>
                <span className="text-xs font-medium text-muted-foreground">left / mo</span>
              </div>
              <span className="font-mono text-xs text-muted-foreground">
                {(quota?.monthlyUsed ?? 0).toLocaleString("en-IN")}/{(quota?.monthlyLimit ?? 3000).toLocaleString("en-IN")}
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className={cn("h-full rounded-full transition-all duration-500", monthlyBarColor)}
                style={{ width: `${monthlyPct}%` }}
              />
            </div>
            <div className="mt-2.5 flex items-end justify-between gap-2">
              <span className="text-[0.68rem] text-muted-foreground">7-day send volume</span>
              <div className="flex h-5 items-end gap-1" title="Last 7 days sent emails">
                {(quota?.recent7d ?? []).map((d) => (
                  <div key={d.day} className="group relative flex h-full items-end">
                    <div
                      className={cn(
                        "w-2 rounded-t-sm transition-all",
                        d.total > 0 ? "bg-primary/80" : "bg-muted-foreground/20",
                      )}
                      style={{ height: `${Math.max(15, Math.round((d.total / max7d) * 100))}%` }}
                      title={`${d.day}: ${d.total} sent (${d.broadcast} broadcast, ${d.transactional} transactional)`}
                    />
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Audience Reach */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
                <Users className="size-3.5 text-primary" /> Audience Reach
              </span>
              <button
                type="button"
                onClick={() => setActiveTab("directory")}
                className="text-[0.68rem] font-semibold text-primary hover:underline"
              >
                Directory →
              </button>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-muted/50 px-2 py-2">
                <div className="font-display text-lg font-extrabold">{meta?.audiences.users.count ?? 0}</div>
                <div className="text-[0.64rem] font-medium text-muted-foreground">Users</div>
              </div>
              <div className="rounded-lg bg-muted/50 px-2 py-2">
                <div className="font-display text-lg font-extrabold">{meta?.audiences.subscribers.count ?? 0}</div>
                <div className="text-[0.64rem] font-medium text-muted-foreground">Newsletter</div>
              </div>
              <div className="rounded-lg bg-muted/50 px-2 py-2">
                <div className="font-display text-lg font-extrabold">{meta?.departures.length ?? 0}</div>
                <div className="text-[0.64rem] font-medium text-muted-foreground">Trips</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Scheduled Queue & Campaign Totals */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
                <CalendarClock className="size-3.5 text-primary" /> Scheduled &amp; History
              </span>
              <button
                type="button"
                onClick={() => setActiveTab("campaigns")}
                className="text-[0.68rem] font-semibold text-primary hover:underline"
              >
                Manage →
              </button>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-display text-2xl font-extrabold">{scheduledCampaigns.length}</span>
              <span className="text-xs font-medium text-muted-foreground">scheduled</span>
              <span className="text-xs text-muted-foreground">·</span>
              <span className="font-mono text-xs font-semibold">{draftCampaigns.length} drafts</span>
            </div>
            <p className="mt-2 truncate text-[0.68rem] text-muted-foreground">
              {scheduledCampaigns[0]?.scheduledFor
                ? `Next: ${formatIstDateTime(scheduledCampaigns[0].scheduledFor)}`
                : `${totalDeliveredAllTime.toLocaleString("en-IN")} broadcast emails delivered all-time`}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 3-Tab Segmented Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b pb-3">
        {(
          [
            { id: "compose", label: "Compose & Preview", icon: Mail, badge: editingCampaignId ? "Editing" : null },
            {
              id: "campaigns",
              label: "Scheduled & History",
              icon: CalendarClock,
              badge: scheduledCampaigns.length > 0 ? `${scheduledCampaigns.length} queued` : String(meta?.campaigns.length ?? 0),
            },
            {
              id: "directory",
              label: "Audience Directory",
              icon: Users,
              badge: String((meta?.audiences.subscribers.count ?? 0) + (meta?.audiences.users.count ?? 0)),
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition",
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
              {tab.label}
              {tab.badge && (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 font-mono text-[0.65rem] font-bold",
                    active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-background text-foreground",
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ================================================================== */}
      {/* TAB 1: COMPOSE & LIVE PREVIEW                                      */}
      {/* ================================================================== */}
      {activeTab === "compose" && (
        <div className="space-y-5">
          {/* Editing Banner */}
          {editingCampaignId && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-primary/5 px-4 py-2.5 text-xs">
              <span className="flex items-center gap-2 font-semibold text-primary">
                <Edit3 className="size-3.5" /> Editing saved campaign ({editingCampaignId})
              </span>
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={resetComposer}>
                <X className="mr-1 size-3.5" /> Start Fresh
              </Button>
            </div>
          )}

          {/* 1-Click Starter Templates */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Quick-Start Templates
              </span>
              <span className="text-[0.7rem] text-muted-foreground">
                Supports <code className="rounded bg-muted px-1 py-0.5 font-mono">{"{{name}}"}</code> auto-personalization
              </span>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {STARTER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="group overflow-hidden rounded-xl border bg-card text-left transition hover:border-primary/50 hover:bg-primary/[0.03] hover:shadow-sm"
                >
                  {preset.design?.heroImageUrl && (
                    <div className="h-14 w-full overflow-hidden bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={preset.design.heroImageUrl}
                        alt=""
                        className="size-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="p-2.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="truncate text-xs font-bold group-hover:text-primary">{preset.title}</span>
                      <Sparkles className="size-3 shrink-0 text-muted-foreground/60 transition group-hover:text-primary" />
                    </div>
                    <p className="mt-1 line-clamp-2 text-[0.66rem] leading-snug text-muted-foreground">
                      {preset.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-12">
            {/* Left: Composer */}
            <div className="space-y-5 xl:col-span-7">
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Users className="size-4 text-primary" /> 1. Choose Target Audience
                  </CardTitle>
                  <CardDescription>
                    Pick a segment, filter Stranger Trip attendees, and inspect or uncheck individual emails.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* 4 Audience Segment Cards */}
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {audienceCards.map((opt) => {
                      const Icon = opt.icon;
                      const active = audienceKind === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setAudienceKind(opt.id);
                            setExcludedEmails([]);
                          }}
                          className={cn(
                            "rounded-xl border p-3.5 text-left transition",
                            active
                              ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                              : "bg-card hover:bg-muted/40",
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 text-xs font-bold">
                              <Icon className={cn("size-4", opt.accent)} />
                              {opt.label}
                            </span>
                            <Badge variant={active ? "default" : "secondary"} className="font-mono text-[0.68rem]">
                              {opt.count}
                            </Badge>
                          </div>
                          <p className="mt-1.5 text-[0.7rem] leading-snug text-muted-foreground">{opt.desc}</p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Stranger Trip Departure Picker */}
                  {audienceKind === "departure" && (
                    <div className="space-y-3 rounded-xl border bg-muted/20 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-bold">Select Stranger Trip Departure</label>
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                          <input
                            type="checkbox"
                            checked={includeHeld}
                            onChange={(e) => {
                              setIncludeHeld(e.target.checked);
                              setExcludedEmails([]);
                            }}
                            className="size-3.5 rounded border-input accent-primary"
                          />
                          Include Seat Held bookings
                        </label>
                      </div>
                      <select
                        value={departureId}
                        onChange={(e) => {
                          setDepartureId(e.target.value);
                          setExcludedEmails([]);
                        }}
                        className="flex h-10 w-full rounded-lg border bg-background px-3 text-sm"
                      >
                        {(meta?.departures ?? []).length === 0 ? (
                          <option value="">No departures found</option>
                        ) : (
                          (meta?.departures ?? []).map((dep) => (
                            <option key={dep.id} value={dep.id}>
                              {dep.packageTitle} · {dep.startDate} ({dep.confirmedEmails} confirmed
                              {dep.heldEmails > 0 ? `, ${dep.heldEmails} held` : ""})
                            </option>
                          ))
                        )}
                      </select>
                      <p className="text-[0.68rem] text-muted-foreground">
                        {loadingRoster
                          ? "Loading trip roster…"
                          : includeHeld
                            ? `Targeting Confirmed, Paid, Completed & Seat Held travellers (${departureRoster.length} unique emails).`
                            : `Targeting Confirmed, Paid & Completed travellers only (${departureRoster.length} unique emails).`}
                      </p>
                    </div>
                  )}

                  {/* Newsletter & 14 Bulk Categories Multi-Filter */}
                  {audienceKind === "subscribers" && (
                    <div className="space-y-2.5 rounded-xl border bg-muted/20 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold">Filter by Category</span>
                          <span className="ml-2 text-[0.68rem] text-muted-foreground">
                            (Click 1 or more categories, or All)
                          </span>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-7 text-[0.7rem]"
                          onClick={() => {
                            setActiveTab("directory");
                            setDirSubTab("subscribers");
                            setShowDirBulkImporter(true);
                          }}
                        >
                          <Upload className="mr-1 size-3" /> Bulk Import CSV
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategories([]);
                            setExcludedEmails([]);
                          }}
                          className={cn(
                            "rounded-lg border px-2.5 py-1 text-xs font-semibold transition",
                            selectedCategories.length === 0
                              ? "border-primary bg-primary text-primary-foreground"
                              : "bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground",
                          )}
                        >
                          All Contacts ({meta?.audiences.subscribers.count ?? 0})
                        </button>
                        {categoryStats.map((cat) => {
                          const active = selectedCategories.some((c) => c.toLowerCase() === cat.name.toLowerCase());
                          return (
                            <button
                              key={cat.name}
                              type="button"
                              onClick={() => toggleComposerCategory(cat.name)}
                              className={cn(
                                "rounded-lg border px-2.5 py-1 text-xs font-semibold transition",
                                active
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : cat.count > 0
                                    ? "bg-background text-foreground hover:border-primary/50"
                                    : "bg-background/60 text-muted-foreground/70 hover:border-primary/30 hover:text-foreground",
                              )}
                            >
                              {cat.name}{" "}
                              <span className={cn("font-mono text-[0.68rem]", !active && "opacity-75")}>
                                ({cat.count})
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Custom Pick, Bulk CSV Upload & Directory Person Picker */}
                  {audienceKind === "custom" && (
                    <div className="space-y-3 rounded-xl border bg-muted/20 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-bold">Add Specific People or Bulk Email List</label>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant={showDirectoryPicker ? "default" : "outline"}
                            className="h-7 text-[0.7rem]"
                            onClick={() => {
                              setShowDirectoryPicker((v) => !v);
                              setShowComposerBulkImporter(false);
                            }}
                          >
                            <UserCheck className="mr-1 size-3" /> Pick People
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={showComposerBulkImporter ? "default" : "outline"}
                            className="h-7 text-[0.7rem]"
                            onClick={() => {
                              setShowComposerBulkImporter((v) => !v);
                              setShowDirectoryPicker(false);
                            }}
                          >
                            <FileSpreadsheet className="mr-1 size-3" /> Bulk / CSV
                          </Button>
                          {customRecipients.length > 0 && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="h-7 text-[0.7rem] text-destructive hover:text-destructive"
                              onClick={() => {
                                setCustomRecipients([]);
                                setExcludedEmails([]);
                              }}
                            >
                              Clear ({customRecipients.length})
                            </Button>
                          )}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Input
                          value={customInput}
                          onChange={(e) => setCustomInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddCustomEmails();
                            }
                          }}
                          placeholder="aarav@example.com, Priya <priya@example.com>"
                          className="bg-background text-xs"
                        />
                        <Button type="button" size="sm" variant="secondary" onClick={handleAddCustomEmails}>
                          <Plus className="mr-1 size-3.5" /> Add
                        </Button>
                      </div>

                      {/* Searchable Directory Person Picker */}
                      {showDirectoryPicker && (
                        <div className="space-y-2 rounded-xl border bg-background p-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="relative flex-1">
                              <Search className="pointer-events-none absolute left-2.5 top-2 size-3.5 text-muted-foreground" />
                              <Input
                                value={pickerSearch}
                                onChange={(e) => setPickerSearch(e.target.value)}
                                placeholder="Search users, subscribers, or groups to pick…"
                                className="h-8 pl-8 text-xs"
                              />
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="h-8 text-xs"
                              onClick={() => setShowDirectoryPicker(false)}
                            >
                              Done
                            </Button>
                          </div>
                          <div className="max-h-48 divide-y overflow-y-auto rounded-lg border">
                            {directoryPickerPool.length === 0 ? (
                              <p className="py-4 text-center text-xs text-muted-foreground">No matching contacts.</p>
                            ) : (
                              directoryPickerPool.slice(0, 100).map((person) => {
                                const picked = customEmailSet.has(person.email.toLowerCase());
                                return (
                                  <label
                                    key={person.email}
                                    className="flex cursor-pointer items-center justify-between gap-2 px-3 py-1.5 text-xs hover:bg-muted/30"
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={picked}
                                        onChange={() => toggleCustomRecipient(person)}
                                        className="size-3.5 rounded border-input accent-primary"
                                      />
                                      <div className="min-w-0">
                                        <span className="font-medium">{person.name || person.email}</span>
                                        {person.name && (
                                          <span className="ml-1.5 font-mono text-[0.68rem] text-muted-foreground">
                                            {person.email}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    {person.meta && (
                                      <Badge variant="outline" className="shrink-0 text-[0.62rem]">
                                        {person.meta}
                                      </Badge>
                                    )}
                                  </label>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}

                      {/* Inline Bulk CSV / Paste Importer */}
                      {showComposerBulkImporter && (
                        <BulkEmailImporter
                          mode="composer"
                          existingGroups={existingGroupNames}
                          onAddToComposer={(contacts, saved) => {
                            mergeIntoCustomRecipients(contacts);
                            setShowComposerBulkImporter(false);
                            if (saved) loadMeta();
                          }}
                          onClose={() => setShowComposerBulkImporter(false)}
                        />
                      )}

                      {customRecipients.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {customRecipients.slice(0, 18).map((r) => (
                            <Badge key={r.email} variant="secondary" className="gap-1 pr-1 text-[0.7rem]">
                              {r.name ? `${r.name} <${r.email}>` : r.email}
                              <button
                                type="button"
                                onClick={() =>
                                  setCustomRecipients((prev) => prev.filter((item) => item.email !== r.email))
                                }
                                className="ml-0.5 rounded-full p-0.5 hover:bg-muted-foreground/20"
                              >
                                <X className="size-3" />
                              </button>
                            </Badge>
                          ))}
                          {customRecipients.length > 18 && (
                            <button
                              type="button"
                              onClick={() => setInspectorOpen(true)}
                              className="rounded-full border bg-background px-2.5 py-0.5 font-mono text-[0.68rem] font-semibold text-primary hover:bg-primary/5"
                            >
                              +{customRecipients.length - 18} more (open inspector)
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Live Recipient Inspector */}
                  <div className="rounded-xl border bg-card">
                    <button
                      type="button"
                      onClick={() => setInspectorOpen((v) => !v)}
                      className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-semibold hover:bg-muted/30"
                    >
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="size-3.5 text-emerald-600" />
                        Sending to{" "}
                        <strong className="font-mono text-foreground">{selectedRecipients.length}</strong> of{" "}
                        <span className="font-mono">{activeRoster.length}</span> recipients
                        {excludedEmails.length > 0 && (
                          <Badge variant="outline" className="text-[0.65rem]">
                            {excludedEmails.length} unchecked
                          </Badge>
                        )}
                      </span>
                      <span className="flex items-center gap-1 text-muted-foreground">
                        {inspectorOpen ? "Hide list" : "Inspect & filter"}
                        {inspectorOpen ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                      </span>
                    </button>

                    {inspectorOpen && (
                      <div className="space-y-2.5 border-t p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="relative flex-1">
                            <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
                            <Input
                              value={inspectorSearch}
                              onChange={(e) => setInspectorSearch(e.target.value)}
                              placeholder="Search name or email…"
                              className="h-8 pl-8 text-xs"
                            />
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-8 text-xs"
                            onClick={() => setExcludedEmails([])}
                          >
                            Select All
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-8 text-xs"
                            onClick={() => setExcludedEmails(activeRoster.map((r) => r.email.toLowerCase()))}
                          >
                            Uncheck All
                          </Button>
                        </div>

                        {filteredInspectorRoster.length === 0 ? (
                          <p className="py-4 text-center text-xs text-muted-foreground">No recipients in this list.</p>
                        ) : (
                          <div className="max-h-52 divide-y overflow-y-auto rounded-lg border">
                            {filteredInspectorRoster.map((r) => {
                              const checked = !excludedSet.has(r.email.toLowerCase());
                              return (
                                <label
                                  key={r.email}
                                  className="flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-xs hover:bg-muted/30"
                                >
                                  <div className="flex min-w-0 items-center gap-2.5">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => toggleRecipientExcluded(r.email)}
                                      className="size-3.5 rounded border-input accent-primary"
                                    />
                                    <div className="min-w-0">
                                      <p className="truncate font-medium">
                                        {r.name || <span className="text-muted-foreground">No name</span>}
                                      </p>
                                      <p className="truncate font-mono text-[0.68rem] text-muted-foreground">
                                        {r.email}
                                      </p>
                                    </div>
                                  </div>
                                  {r.meta && (
                                    <Badge variant="outline" className="shrink-0 font-mono text-[0.62rem]">
                                      {r.meta}
                                    </Badge>
                                  )}
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Resend Quota Guardrail Alert */}
                  {exceedsDailyQuota && quota && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/60 bg-amber-50/90 p-3.5 text-xs text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100">
                      <div className="flex items-start gap-2.5">
                        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <div>
                          <p className="font-bold">Exceeds today&apos;s Resend Free Tier quota</p>
                          <p className="mt-0.5 text-[0.72rem] opacity-90">
                            You&apos;re targeting <strong>{selectedRecipients.length}</strong> recipients, but only{" "}
                            <strong>{quota.dailyRemaining}</strong> of {quota.dailyLimit} daily emails remain today.
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="border-amber-500/50 bg-background text-xs font-semibold"
                        onClick={() => {
                          setDeliveryMode("schedule");
                          setScheduledLocal(tomorrowAtHour(9));
                          toast.info("Switched to Schedule mode for tomorrow 9:00 AM IST");
                        }}
                      >
                        <CalendarClock className="mr-1.5 size-3.5" /> Schedule for Tomorrow 9 AM
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Step 2: Message Composer */}
              <Card>
                <CardHeader className="pb-4">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Mail className="size-4 text-primary" /> 2. Write Message &amp; Branded Blocks
                  </CardTitle>
                  <CardDescription>
                    Uses the Through Vacations Minimal Clean Swiss layout with circular logo &amp; Puducherry HQ footer.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="space-y-1.5 sm:col-span-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold">Email Subject</label>
                        <button
                          type="button"
                          onClick={() => setSubject((s) => `${s}${s ? " " : ""}{{name}}`)}
                          className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.65rem] font-semibold text-primary hover:bg-primary/10"
                        >
                          + {"{{name}}"}
                        </button>
                      </div>
                      <Input
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="e.g., Early Access for {{name}} — Manali Summer Batch!"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold">Badge Pill</label>
                      <Input
                        value={badgeText}
                        onChange={(e) => setBadgeText(e.target.value)}
                        placeholder="NEW UPDATE"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold">Headline</label>
                      <button
                        type="button"
                        onClick={() => setHeadline((h) => `${h}${h ? " " : ""}{{name}}`)}
                        className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.65rem] font-semibold text-primary hover:bg-primary/10"
                      >
                        + {"{{name}}"}
                      </button>
                    </div>
                    <Input
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      placeholder="e.g., Pack your bags for Himachal this May, {{name}}"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-bold">Message Body</label>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[0.65rem] text-muted-foreground">{message.length} chars</span>
                        <button
                          type="button"
                          onClick={() => setMessage((m) => `${m}${m ? " " : ""}**bold text**`)}
                          className="rounded bg-muted px-1.5 py-0.5 text-[0.65rem] font-bold hover:bg-primary/10"
                          title="Insert bold text"
                        >
                          B
                        </button>
                        <button
                          type="button"
                          onClick={() => setMessage((m) => `${m}${m ? " " : ""}*italic*`)}
                          className="rounded bg-muted px-1.5 py-0.5 text-[0.65rem] italic hover:bg-primary/10"
                          title="Insert italic text"
                        >
                          I
                        </button>
                        <button
                          type="button"
                          onClick={() => setMessage((m) => `${m}${m ? "\n\n" : ""}- First highlight\n- Second highlight`)}
                          className="rounded bg-muted px-1.5 py-0.5 text-[0.65rem] font-semibold hover:bg-primary/10"
                          title="Insert bullet list"
                        >
                          • List
                        </button>
                        <button
                          type="button"
                          onClick={() => setMessage((m) => `${m}${m ? " " : ""}{{name}}`)}
                          className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.65rem] font-semibold text-primary hover:bg-primary/10"
                        >
                          + {"{{name}}"}
                        </button>
                      </div>
                    </div>
                    <Textarea
                      rows={6}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Write your announcement here. Supports **bold**, *italic*, and - bullet lists. Use blank lines to separate paragraphs."
                    />
                  </div>

                  {/* Optional Highlight / Promo Callout Box */}
                  <div className="rounded-xl border bg-muted/20 p-3.5">
                    <label className="flex cursor-pointer items-center justify-between">
                      <span className="flex items-center gap-2 text-xs font-bold">
                        <Tag className="size-3.5 text-primary" /> Highlight / Offer Callout Box
                        <span className="font-normal text-muted-foreground">(Promo code, meeting point, or key dates)</span>
                      </span>
                      <input
                        type="checkbox"
                        checked={showHighlight}
                        onChange={(e) => setShowHighlight(e.target.checked)}
                        className="size-4 rounded border-input accent-primary"
                      />
                    </label>
                    {showHighlight && (
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <label className="space-y-1">
                          <span className="text-[0.7rem] font-semibold text-muted-foreground">Eyebrow Label</span>
                          <Input
                            value={highlightLabel}
                            onChange={(e) => setHighlightLabel(e.target.value)}
                            placeholder="e.g., EXCLUSIVE OFFER CODE"
                            className="h-9 text-xs"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[0.7rem] font-semibold text-muted-foreground">Main Value / Code</span>
                          <Input
                            value={highlightValue}
                            onChange={(e) => setHighlightValue(e.target.value)}
                            placeholder="e.g., INSIDER1500"
                            className="h-9 font-mono text-xs"
                          />
                        </label>
                        <label className="space-y-1 sm:col-span-2">
                          <span className="text-[0.7rem] font-semibold text-muted-foreground">Short Note (optional)</span>
                          <Input
                            value={highlightNote}
                            onChange={(e) => setHighlightNote(e.target.value)}
                            placeholder="e.g., Valid for 48 hours for newsletter subscribers only."
                            className="h-9 text-xs"
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1">
                      <span className="text-xs font-bold">CTA Button Label (optional)</span>
                      <Input value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} placeholder="Explore Trips" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-xs font-bold">CTA URL (optional)</span>
                      <Input
                        value={ctaUrl}
                        onChange={(e) => setCtaUrl(e.target.value)}
                        placeholder="https://throughvacations.com/upcoming"
                      />
                    </label>
                  </div>

                  {/* Rich Visual Studio: Themes, Photos, Gallery, Trip Cards, Checklist & WhatsApp */}
                  <div className="border-t pt-4">
                    <BroadcastDesignBuilder design={design} onChange={setDesign} />
                  </div>
                </CardContent>
              </Card>

              {/* Step 3: Delivery & Scheduling Bar */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <CalendarClock className="size-4 text-primary" /> 3. Delivery &amp; Scheduling
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setDeliveryMode("now")}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border p-3 text-left transition",
                        deliveryMode === "now"
                          ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                          : "hover:bg-muted/40",
                      )}
                    >
                      <Send className="size-4 text-primary" />
                      <div>
                        <p className="text-xs font-bold">Send Immediately</p>
                        <p className="text-[0.68rem] text-muted-foreground">Deliver right away via Resend batch</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeliveryMode("schedule")}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border p-3 text-left transition",
                        deliveryMode === "schedule"
                          ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                          : "hover:bg-muted/40",
                      )}
                    >
                      <Clock className="size-4 text-primary" />
                      <div>
                        <p className="text-xs font-bold">Schedule for Later</p>
                        <p className="text-[0.68rem] text-muted-foreground">Auto-dispatched by Cloudflare Cron (15m)</p>
                      </div>
                    </button>
                  </div>

                  {deliveryMode === "schedule" && (
                    <div className="space-y-2.5 rounded-xl border bg-muted/20 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="text-xs font-bold">Send Date &amp; Time (Local / IST)</label>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setScheduledLocal(hoursFromNow(2))}
                            className="rounded-md border bg-background px-2 py-0.5 text-[0.68rem] font-medium hover:border-primary"
                          >
                            +2 Hours
                          </button>
                          <button
                            type="button"
                            onClick={() => setScheduledLocal(tomorrowAtHour(9))}
                            className="rounded-md border bg-background px-2 py-0.5 text-[0.68rem] font-medium hover:border-primary"
                          >
                            Tomorrow 9 AM
                          </button>
                          <button
                            type="button"
                            onClick={() => setScheduledLocal(tomorrowAtHour(18))}
                            className="rounded-md border bg-background px-2 py-0.5 text-[0.68rem] font-medium hover:border-primary"
                          >
                            Tomorrow 6 PM
                          </button>
                        </div>
                      </div>
                      <Input
                        type="datetime-local"
                        value={scheduledLocal}
                        onChange={(e) => setScheduledLocal(e.target.value)}
                        className="max-w-xs"
                      />
                      <p className="text-[0.68rem] text-muted-foreground">
                        Queued in D1 and dispatched within 15 minutes of your chosen time. You can edit, send early, or
                        cancel anytime before it fires.
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button type="button" variant="outline" size="sm" onClick={() => void handleSaveDraft()} disabled={savingDraft}>
                      <FileText className="mr-1.5 size-3.5" /> {savingDraft ? "Saving…" : "Save Draft"}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleSendTest()}
                      disabled={sendingTest || !meta?.resendConfigured}
                    >
                      <TestTube2 className="mr-1.5 size-3.5" />
                      {sendingTest ? "Sending…" : `Send Test (${meta?.adminEmail || "Admin"})`}
                    </Button>
                    <Button
                      type="button"
                      onClick={() => void handleSubmitBroadcast()}
                      disabled={
                        submittingLive ||
                        (deliveryMode === "now" && !meta?.resendConfigured) ||
                        selectedRecipients.length === 0
                      }
                      className="ml-auto"
                    >
                      {deliveryMode === "schedule" ? (
                        <>
                          <CalendarClock className="mr-1.5 size-4" />
                          {submittingLive ? "Scheduling…" : `Schedule (${selectedRecipients.length})`}
                        </>
                      ) : (
                        <>
                          <Send className="mr-1.5 size-4" />
                          {submittingLive ? "Sending…" : `Send Broadcast (${selectedRecipients.length})`}
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right: Sticky Live Branded Preview */}
            <div className="xl:col-span-5">
              <Card className="xl:sticky xl:top-6">
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Sparkles className="size-4 text-primary" /> Live Email Preview
                    </CardTitle>
                    <CardDescription>Auto-updates as you type</CardDescription>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
                      <button
                        type="button"
                        onClick={() => setPreviewViewport("desktop")}
                        className={cn(
                          "rounded-md p-1.5 transition",
                          previewViewport === "desktop" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground",
                        )}
                        title="Desktop width"
                      >
                        <Monitor className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewViewport("mobile")}
                        className={cn(
                          "rounded-md p-1.5 transition",
                          previewViewport === "mobile" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground",
                        )}
                        title="Mobile width (375px)"
                      >
                        <Smartphone className="size-3.5" />
                      </button>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 px-2.5 text-xs"
                      onClick={() => void requestPreview(false)}
                      disabled={previewing}
                    >
                      <Eye className="mr-1 size-3.5" /> {previewing ? "…" : "Render"}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {previewSubject && (
                    <div className="rounded-lg border bg-muted/30 px-3 py-2 text-xs">
                      <span className="font-semibold text-muted-foreground">Subject: </span>
                      <span className="font-medium text-foreground">{previewSubject}</span>
                    </div>
                  )}

                  {previewHtml ? (
                    <div className="flex justify-center rounded-xl border bg-[#eef2f8] p-2">
                      <iframe
                        title="Broadcast Email Preview"
                        srcDoc={previewHtml}
                        sandbox=""
                        className={cn(
                          "h-[680px] rounded-lg border bg-white shadow-sm transition-all duration-300",
                          previewViewport === "mobile" ? "w-[375px] max-w-full" : "w-full",
                        )}
                      />
                    </div>
                  ) : (
                    <div className="flex h-[580px] flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 p-8 text-center">
                      <Mail className="size-9 text-muted-foreground/50" />
                      <p className="mt-3 text-sm font-semibold">Live Swiss Preview</p>
                      <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                        Pick a quick-start template above or fill in your subject, headline, and message to see the exact
                        email rendered for Gmail &amp; Apple Mail.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 2: SCHEDULED, DRAFTS & CAMPAIGN HISTORY                        */}
      {/* ================================================================== */}
      {activeTab === "campaigns" && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <History className="size-4 text-primary" /> Scheduled Queue, Drafts &amp; History
              </CardTitle>
              <CardDescription>Manage queued broadcasts, resume drafts, or duplicate past campaigns.</CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: `All (${meta?.campaigns.length ?? 0})` },
                  { id: "scheduled", label: `Scheduled (${scheduledCampaigns.length})` },
                  { id: "draft", label: `Drafts (${draftCampaigns.length})` },
                  { id: "sent", label: `Sent (${sentCampaigns.length})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCampaignFilter(f.id)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                    campaignFilter === f.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            {visibleCampaigns.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <CalendarClock className="size-8 text-muted-foreground/50" />
                <p className="mt-3 text-sm font-semibold">No campaigns in this view</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Compose a new broadcast or schedule an early-access drop from the Compose tab.
                </p>
                <Button size="sm" className="mt-4" onClick={() => setActiveTab("compose")}>
                  <Mail className="mr-1.5 size-3.5" /> Open Composer
                </Button>
              </div>
            ) : (
              <div className="divide-y">
                {visibleCampaigns.map((c) => {
                  const busy = busyCampaignId === c.id;
                  return (
                    <div key={c.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        {c.design?.heroImageUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={c.design.heroImageUrl}
                            alt=""
                            className="hidden h-12 w-20 shrink-0 rounded-lg border object-cover sm:block"
                          />
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {c.status === "scheduled" && (
                              <Badge className="gap-1 bg-blue-600 text-[0.65rem] text-white">
                                <Clock className="size-3" /> Scheduled
                              </Badge>
                            )}
                            {c.status === "draft" && (
                              <Badge variant="secondary" className="gap-1 text-[0.65rem]">
                                <FileText className="size-3" /> Draft
                              </Badge>
                            )}
                            {c.status === "sent" && (
                              <Badge
                                variant="outline"
                                className="gap-1 border-emerald-500/40 bg-emerald-500/10 text-[0.65rem] text-emerald-700 dark:text-emerald-300"
                              >
                                <Check className="size-3" /> Sent
                              </Badge>
                            )}
                            {c.status === "partial" && (
                              <Badge
                                variant="outline"
                                className="gap-1 border-amber-500/40 bg-amber-500/10 text-[0.65rem] text-amber-700 dark:text-amber-300"
                              >
                                <AlertTriangle className="size-3" /> Partial
                              </Badge>
                            )}
                            {c.status === "failed" && (
                              <Badge variant="destructive" className="gap-1 text-[0.65rem]">
                                <XCircle className="size-3" /> Failed
                              </Badge>
                            )}
                            {c.status === "cancelled" && (
                              <Badge variant="outline" className="text-[0.65rem] text-muted-foreground">
                                Cancelled
                              </Badge>
                            )}
                            {c.design?.theme && c.design.theme !== "royal" && (
                              <Badge variant="outline" className="text-[0.62rem] capitalize">
                                {c.design.theme}
                              </Badge>
                            )}
                            <span className="truncate text-sm font-bold">{c.subject}</span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            <span className="font-medium text-foreground/80">{c.audienceLabel}</span> ·{" "}
                            {c.status === "scheduled" && c.scheduledFor
                              ? `Fires ${formatIstDateTime(c.scheduledFor)}`
                              : c.sentAt
                                ? `Sent ${formatIstDateTime(c.sentAt)}`
                                : `Updated ${formatIstDateTime(c.updatedAt)}`}{" "}
                            · By {c.sentBy}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {c.status === "sent" || c.status === "partial" || c.status === "failed" ? (
                          <>
                            <Badge variant="secondary" className="font-mono text-xs">
                              {c.sentCount}/{c.recipientCount} delivered
                            </Badge>
                            {c.failedCount > 0 && (
                              <Badge variant="destructive" className="font-mono text-xs">
                                {c.failedCount} failed
                              </Badge>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs"
                              onClick={() => loadCampaignIntoComposer(c, true)}
                            >
                              <CopyPlus className="mr-1 size-3.5" /> Duplicate
                            </Button>
                          </>
                        ) : c.status === "scheduled" ? (
                          <>
                            <Badge variant="outline" className="font-mono text-xs">
                              {c.recipientCount} recipients
                            </Badge>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs"
                              disabled={busy}
                              onClick={() => loadCampaignIntoComposer(c, false)}
                            >
                              <Edit3 className="mr-1 size-3.5" /> Edit
                            </Button>
                            <Button
                              size="sm"
                              className="h-8 text-xs"
                              disabled={busy || !meta?.resendConfigured}
                              onClick={() => void handleCampaignAction("send_now", c)}
                            >
                              <Send className="mr-1 size-3.5" /> Send Now
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 text-xs text-destructive hover:text-destructive"
                              disabled={busy}
                              onClick={() => void handleCampaignAction("cancel", c)}
                            >
                              Cancel
                            </Button>
                          </>
                        ) : c.status === "draft" ? (
                          <>
                            <Badge variant="outline" className="font-mono text-xs">
                              {c.recipientCount} recipients
                            </Badge>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs"
                              disabled={busy}
                              onClick={() => loadCampaignIntoComposer(c, false)}
                            >
                              <Edit3 className="mr-1 size-3.5" /> Resume
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 text-xs text-destructive hover:text-destructive"
                              disabled={busy}
                              onClick={() => void handleCampaignAction("delete", c)}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs"
                              onClick={() => loadCampaignIntoComposer(c, true)}
                            >
                              <CopyPlus className="mr-1 size-3.5" /> Duplicate
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 text-xs text-destructive hover:text-destructive"
                              disabled={busy}
                              onClick={() => void handleCampaignAction("delete", c)}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ================================================================== */}
      {/* TAB 3: AUDIENCE DIRECTORY                                          */}
      {/* ================================================================== */}
      {activeTab === "directory" && (
        <Card>
          <CardHeader className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="size-4 text-primary" /> Audience Directory &amp; Trip Rosters
                </CardTitle>
                <CardDescription>
                  Inspect, search, export, or directly message any audience list.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: "subscribers", label: `Newsletter (${meta?.audiences.subscribers.count ?? 0})` },
                    { id: "users", label: `Registered Users (${meta?.audiences.users.count ?? 0})` },
                    { id: "departure", label: `Stranger Trips (${meta?.departures.length ?? 0})` },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setDirSubTab(sub.id);
                      setDirSearch("");
                      setDirSelectedEmails([]);
                    }}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                      dirSubTab === sub.id
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted/60 text-muted-foreground hover:bg-muted",
                    )}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Directory Toolbar */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted-foreground" />
                <Input
                  value={dirSearch}
                  onChange={(e) => setDirSearch(e.target.value)}
                  placeholder="Search by email or name…"
                  className="pl-9 text-sm"
                />
              </div>

              {dirSubTab === "subscribers" && (
                <>
                  <Button
                    size="sm"
                    variant={showDirBulkImporter ? "default" : "secondary"}
                    onClick={() => setShowDirBulkImporter((v) => !v)}
                  >
                    <Upload className="mr-1.5 size-3.5" /> Bulk Import / CSV
                  </Button>
                  <form onSubmit={(e) => void handleAddSubscriber(e)} className="flex flex-wrap items-center gap-1.5">
                    <Input
                      value={newSubscriberName}
                      onChange={(e) => setNewSubscriberName(e.target.value)}
                      placeholder="Name (optional)"
                      className="h-9 w-32 text-xs"
                    />
                    <Input
                      type="email"
                      value={newSubscriberEmail}
                      onChange={(e) => setNewSubscriberEmail(e.target.value)}
                      placeholder="Add person's email…"
                      className="h-9 w-44 text-xs"
                    />
                    <select
                      value={newSubscriberCategory}
                      onChange={(e) => setNewSubscriberCategory(e.target.value)}
                      aria-label="Category for new contact"
                      className="h-9 rounded-lg border bg-background px-2.5 text-xs font-medium"
                    >
                      <option value="">
                        {dirGroupFilter !== "__all__" && dirGroupFilter !== "__ungrouped__"
                          ? `Category: ${dirGroupFilter}`
                          : "Category (optional)"}
                      </option>
                      {BULK_EMAIL_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    <Button type="submit" size="sm" variant="secondary" disabled={addingSubscriber}>
                      <Plus className="mr-1 size-3.5" /> Add
                    </Button>
                  </form>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const emails = dirSubscribers.map((r) => r.email).join(", ");
                      void navigator.clipboard.writeText(emails);
                      toast.success(`Copied ${dirSubscribers.length} contact emails`);
                    }}
                  >
                    <Copy className="mr-1.5 size-3.5" /> Copy All
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      downloadCsv(
                        "through-vacations-newsletter-subscribers.csv",
                        ["Email", "Name", "Group", "Source", "Subscribed On"],
                        dirSubscribers.map((r) => [
                          r.email,
                          r.name,
                          r.groupName || "",
                          r.source || "website",
                          r.createdAt || "",
                        ]),
                      )
                    }
                  >
                    <Download className="mr-1.5 size-3.5" /> CSV
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      setAudienceKind("subscribers");
                      setSelectedCategories(
                        dirGroupFilter !== "__all__" && dirGroupFilter !== "__ungrouped__" ? [dirGroupFilter] : [],
                      );
                      setExcludedEmails([]);
                      setActiveTab("compose");
                    }}
                  >
                    <Mail className="mr-1.5 size-3.5" />
                    {dirGroupFilter !== "__all__" && dirGroupFilter !== "__ungrouped__"
                      ? `Email "${dirGroupFilter}"`
                      : "Email Subscribers"}
                  </Button>
                </>
              )}

              {dirSubTab === "users" && (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      downloadCsv(
                        "through-vacations-registered-users.csv",
                        ["Name", "Email", "Role", "Joined On"],
                        dirUsers.map((r) => [r.name, r.email, r.status || "traveler", r.createdAt || ""]),
                      )
                    }
                  >
                    <Download className="mr-1.5 size-3.5" /> CSV
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      setAudienceKind("users");
                      setExcludedEmails([]);
                      setActiveTab("compose");
                    }}
                  >
                    <Mail className="mr-1.5 size-3.5" /> Email All Users
                  </Button>
                </>
              )}

              {dirSubTab === "departure" && (
                <>
                  <select
                    value={dirDepartureId}
                    onChange={(e) => setDirDepartureId(e.target.value)}
                    className="h-9 rounded-lg border bg-background px-3 text-xs font-medium"
                  >
                    {(meta?.departures ?? []).map((dep) => (
                      <option key={dep.id} value={dep.id}>
                        {dep.packageTitle} · {dep.startDate} ({dep.confirmedEmails} confirmed
                        {dep.heldEmails > 0 ? `, ${dep.heldEmails} held` : ""})
                      </option>
                    ))}
                  </select>
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={dirIncludeHeld}
                      onChange={(e) => setDirIncludeHeld(e.target.checked)}
                      className="size-3.5 rounded accent-primary"
                    />
                    Include Held
                  </label>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      downloadCsv(
                        `stranger-trip-${dirDepartureId || "roster"}.csv`,
                        ["Name", "Email", "Status", "Seats", "Booked On"],
                        dirDepList.map((r) => [
                          r.name,
                          r.email,
                          r.status || "",
                          String(r.seats ?? 1),
                          r.createdAt || "",
                        ]),
                      )
                    }
                  >
                    <Download className="mr-1.5 size-3.5" /> CSV
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      setAudienceKind("departure");
                      setDepartureId(dirDepartureId);
                      setIncludeHeld(dirIncludeHeld);
                      setExcludedEmails([]);
                      setActiveTab("compose");
                    }}
                  >
                    <Mail className="mr-1.5 size-3.5" /> Message Group
                  </Button>
                </>
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Collapsible Bulk CSV / Drive / Sheets Importer */}
            {dirSubTab === "subscribers" && showDirBulkImporter && (
              <BulkEmailImporter
                mode="directory"
                existingGroups={existingGroupNames}
                initialGroupName={
                  dirGroupFilter !== "__all__" && dirGroupFilter !== "__ungrouped__" ? dirGroupFilter : ""
                }
                onSavedToDirectory={({ groupName: importedGroup, contacts, composeNow }) => {
                  setShowDirBulkImporter(false);
                  if (importedGroup) setDirGroupFilter(importedGroup);
                  loadMeta();
                  if (composeNow) {
                    if (importedGroup) {
                      setAudienceKind("subscribers");
                      setSelectedCategories([importedGroup]);
                      setExcludedEmails([]);
                      setActiveTab("compose");
                    } else {
                      startEmailToRecipients(
                        contacts.map((c) => ({
                          email: c.email,
                          name: c.name,
                          meta: c.groupName || "Bulk import",
                        })),
                      );
                    }
                  }
                }}
                onClose={() => setShowDirBulkImporter(false)}
              />
            )}

            {/* 14 Standard Bulk Categories + Custom Lists Filter Pills */}
            {dirSubTab === "subscribers" && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[0.7rem] font-bold uppercase tracking-wider text-muted-foreground">
                  Categories:
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDirGroupFilter("__all__");
                    setDirSelectedEmails([]);
                  }}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-xs font-semibold transition",
                    dirGroupFilter === "__all__"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  All ({meta?.audiences.subscribers.count ?? 0})
                </button>
                {categoryStats.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => {
                      setDirGroupFilter(cat.name);
                      setDirSelectedEmails([]);
                    }}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-xs font-semibold transition",
                      dirGroupFilter === cat.name
                        ? "border-primary bg-primary text-primary-foreground"
                        : cat.count > 0
                          ? "bg-muted/50 text-foreground hover:bg-muted"
                          : "bg-muted/20 text-muted-foreground/75 hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {cat.name} ({cat.count})
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setDirGroupFilter("__ungrouped__");
                    setDirSelectedEmails([]);
                  }}
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-xs font-semibold transition",
                    dirGroupFilter === "__ungrouped__"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  General / Uncategorized
                </button>
              </div>
            )}

            {/* Selection Action Bar for Selected People */}
            {selectedDirRecipients.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <Badge className="font-mono text-[0.7rem]">{selectedDirRecipients.length} selected</Badge>
                  <button
                    type="button"
                    onClick={() => setDirSelectedEmails([])}
                    className="text-[0.7rem] font-medium text-muted-foreground hover:text-foreground hover:underline"
                  >
                    Clear selection
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => startEmailToRecipients(selectedDirRecipients)}
                  >
                    <Mail className="mr-1.5 size-3.5" /> Email Selected ({selectedDirRecipients.length})
                  </Button>
                  {dirSubTab === "subscribers" && (
                    <>
                      <div className="flex items-center gap-1">
                        <select
                          value={bulkGroupInput}
                          onChange={(e) => setBulkGroupInput(e.target.value)}
                          aria-label="Assign category to selected contacts"
                          className="h-8 rounded-lg border bg-background px-2 text-xs font-medium"
                        >
                          <option value="">Clear category</option>
                          {BULK_EMAIL_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs"
                          disabled={dirBulkBusy}
                          onClick={() => void handleAssignGroupToSelected()}
                        >
                          <FolderPlus className="mr-1 size-3.5" /> Assign
                        </Button>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-8 text-xs text-destructive hover:text-destructive"
                        disabled={dirBulkBusy}
                        onClick={() => void handleBulkRemoveSubscribers()}
                      >
                        <Trash2 className="mr-1 size-3.5" /> Remove
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )}

            {dirSubTab === "subscribers" && (
              <div className="overflow-x-auto rounded-xl border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 text-[0.68rem] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="w-10 px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={allCurrentDirSelected}
                          onChange={(e) =>
                            setDirSelectedEmails(
                              e.target.checked ? dirSubscribers.map((r) => r.email.toLowerCase()) : [],
                            )
                          }
                          aria-label="Select all contacts"
                          className="size-3.5 rounded border-input accent-primary"
                        />
                      </th>
                      <th className="px-4 py-2.5">Email</th>
                      <th className="px-4 py-2.5">Name</th>
                      <th className="px-4 py-2.5">List / Group</th>
                      <th className="px-4 py-2.5">Added</th>
                      <th className="px-4 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {dirSubscribers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                          No contacts found. Use <strong>Bulk Import / CSV</strong> or add an email above.
                        </td>
                      </tr>
                    ) : (
                      dirSubscribers.map((r) => {
                        const checked = dirSelectedSet.has(r.email.toLowerCase());
                        return (
                          <tr key={r.email} className={cn("hover:bg-muted/20", checked && "bg-primary/[0.04]")}>
                            <td className="px-3 py-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleDirSelection(r.email)}
                                aria-label={`Select ${r.email}`}
                                className="size-3.5 rounded border-input accent-primary"
                              />
                            </td>
                            <td className="px-4 py-2.5 font-mono font-medium">{r.email}</td>
                            <td className="px-4 py-2.5 text-muted-foreground">{r.name || "—"}</td>
                            <td className="px-4 py-2.5">
                              {r.groupName ? (
                                <Badge variant="secondary" className="text-[0.65rem]">
                                  {r.groupName}
                                </Badge>
                              ) : (
                                <span className="text-muted-foreground/70">Newsletter</span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-muted-foreground">{r.createdAt || "—"}</td>
                            <td className="px-4 py-2.5 text-right">
                              <div className="inline-flex items-center gap-1">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 px-2 text-xs text-primary hover:text-primary"
                                  title={`Email ${r.email}`}
                                  onClick={() => startEmailToRecipients([r])}
                                >
                                  <Mail className="size-3.5" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                                  title={`Remove ${r.email}`}
                                  onClick={() => void handleRemoveSubscriber(r.email)}
                                >
                                  <Trash2 className="size-3.5" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {dirSubTab === "users" && (
              <div className="overflow-x-auto rounded-xl border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 text-[0.68rem] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="w-10 px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={allCurrentDirSelected}
                          onChange={(e) =>
                            setDirSelectedEmails(e.target.checked ? dirUsers.map((r) => r.email.toLowerCase()) : [])
                          }
                          aria-label="Select all users"
                          className="size-3.5 rounded border-input accent-primary"
                        />
                      </th>
                      <th className="px-4 py-2.5">Name</th>
                      <th className="px-4 py-2.5">Email</th>
                      <th className="px-4 py-2.5">Role</th>
                      <th className="px-4 py-2.5">Joined</th>
                      <th className="px-4 py-2.5 text-right">Email</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {dirUsers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                          No registered users found.
                        </td>
                      </tr>
                    ) : (
                      dirUsers.map((r) => {
                        const checked = dirSelectedSet.has(r.email.toLowerCase());
                        return (
                          <tr key={r.email} className={cn("hover:bg-muted/20", checked && "bg-primary/[0.04]")}>
                            <td className="px-3 py-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleDirSelection(r.email)}
                                aria-label={`Select ${r.email}`}
                                className="size-3.5 rounded border-input accent-primary"
                              />
                            </td>
                            <td className="px-4 py-2.5 font-semibold">{r.name || "—"}</td>
                            <td className="px-4 py-2.5 font-mono">{r.email}</td>
                            <td className="px-4 py-2.5">
                              <Badge variant={r.status === "admin" ? "default" : "secondary"} className="text-[0.65rem]">
                                {r.status || "traveler"}
                              </Badge>
                            </td>
                            <td className="px-4 py-2.5 font-mono text-muted-foreground">{r.createdAt || "—"}</td>
                            <td className="px-4 py-2.5 text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-xs text-primary hover:text-primary"
                                title={`Email ${r.email}`}
                                onClick={() => startEmailToRecipients([r])}
                              >
                                <Mail className="size-3.5" />
                              </Button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {dirSubTab === "departure" && (
              <div className="overflow-x-auto rounded-xl border">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted/50 text-[0.68rem] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="w-10 px-3 py-2.5">
                        <input
                          type="checkbox"
                          checked={allCurrentDirSelected}
                          onChange={(e) =>
                            setDirSelectedEmails(e.target.checked ? dirDepList.map((r) => r.email.toLowerCase()) : [])
                          }
                          aria-label="Select all attendees"
                          className="size-3.5 rounded border-input accent-primary"
                        />
                      </th>
                      <th className="px-4 py-2.5">Traveller</th>
                      <th className="px-4 py-2.5">Email</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Seats</th>
                      <th className="px-4 py-2.5">Booked On</th>
                      <th className="px-4 py-2.5 text-right">Email</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {loadingDirRoster ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                          Loading departure roster…
                        </td>
                      </tr>
                    ) : dirDepList.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                          No matching travellers for this departure.
                        </td>
                      </tr>
                    ) : (
                      dirDepList.map((r) => {
                        const checked = dirSelectedSet.has(r.email.toLowerCase());
                        return (
                          <tr key={r.email} className={cn("hover:bg-muted/20", checked && "bg-primary/[0.04]")}>
                            <td className="px-3 py-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleDirSelection(r.email)}
                                aria-label={`Select ${r.email}`}
                                className="size-3.5 rounded border-input accent-primary"
                              />
                            </td>
                            <td className="px-4 py-2.5 font-semibold">{r.name || "—"}</td>
                            <td className="px-4 py-2.5 font-mono">{r.email}</td>
                            <td className="px-4 py-2.5">
                              <Badge
                                variant={r.status === "paid" || r.status === "confirmed" ? "default" : "secondary"}
                                className="text-[0.65rem] uppercase"
                              >
                                {r.status || "confirmed"}
                              </Badge>
                            </td>
                            <td className="px-4 py-2.5 font-mono">{r.seats ?? 1}</td>
                            <td className="px-4 py-2.5 font-mono text-muted-foreground">{r.createdAt || "—"}</td>
                            <td className="px-4 py-2.5 text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 px-2 text-xs text-primary hover:text-primary"
                                title={`Email ${r.email}`}
                                onClick={() => startEmailToRecipients([r])}
                              >
                                <Mail className="size-3.5" />
                              </Button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
