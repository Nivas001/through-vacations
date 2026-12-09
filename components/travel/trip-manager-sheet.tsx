"use client";
import { useMemo, useState, type ReactNode } from "react";
import {
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Circle,
  Compass,
  Copy,
  FileText,
  IndianRupee,
  Link2,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plane,
  Plus,
  Printer,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { IndiaPhoneInput } from "@/components/ui/india-phone-input";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { INDIA_PHONE_ERROR, isValidIndianMobile, toCanonicalIndianPhone, toWhatsAppDigits } from "@/lib/phone";
import { formatINR } from "@/lib/site";
import { postTravel, travelApi } from "@/lib/travel/client";
import {
  bookingStates,
  DEFAULT_STRANGER_TRIP_RULES,
  emptyTripDetails,
  quoteStates,
  requestStatusLabels,
  type ConfirmedTripDetails,
  type ConfirmedVoucher,
  type RequestPayment,
  type TravelRequest,
} from "@/lib/travel/types";
import type { PaymentMethod, TravelPackage } from "@/lib/types";
import { cn } from "@/lib/utils";

type TabId = "overview" | "logistics" | "itinerary" | "notes";

const STATUS_PILL_STYLES: Record<string, { active: string; idle: string; dot: string }> = {
  held: {
    active: "border-amber-500 bg-amber-50 text-amber-900 ring-2 ring-amber-500/20 dark:bg-amber-950/60 dark:text-amber-200",
    idle: "border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:bg-amber-50/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300",
    dot: "bg-amber-500",
  },
  new: {
    active: "border-sky-500 bg-sky-50 text-sky-900 ring-2 ring-sky-500/20 dark:bg-sky-950/60 dark:text-sky-200",
    idle: "border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:bg-sky-50/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300",
    dot: "bg-sky-500",
  },
  contacted: {
    active: "border-indigo-500 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-500/20 dark:bg-indigo-950/60 dark:text-indigo-200",
    idle: "border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300",
    dot: "bg-indigo-500",
  },
  quoted: {
    active: "border-violet-500 bg-violet-50 text-violet-900 ring-2 ring-violet-500/20 dark:bg-violet-950/60 dark:text-violet-200",
    idle: "border-slate-200 bg-white text-slate-600 hover:border-violet-300 hover:bg-violet-50/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300",
    dot: "bg-violet-500",
  },
  confirmed: {
    active: "border-blue-600 bg-blue-50 text-blue-950 ring-2 ring-blue-600/20 dark:bg-blue-950/60 dark:text-blue-200",
    idle: "border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300",
    dot: "bg-blue-600",
  },
  won: {
    active: "border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-200",
    idle: "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300",
    dot: "bg-emerald-600",
  },
  paid: {
    active: "border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-600/20 dark:bg-emerald-950/60 dark:text-emerald-200",
    idle: "border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300",
    dot: "bg-emerald-600",
  },
  completed: {
    active: "border-teal-600 bg-teal-50 text-teal-950 ring-2 ring-teal-600/20 dark:bg-teal-950/60 dark:text-teal-200",
    idle: "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-teal-50/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300",
    dot: "bg-teal-600",
  },
  cancelled: {
    active: "border-rose-600 bg-rose-50 text-rose-950 ring-2 ring-rose-600/20 dark:bg-rose-950/60 dark:text-rose-200",
    idle: "border-slate-200 bg-white text-slate-600 hover:border-rose-300 hover:bg-rose-50/50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300",
    dot: "bg-rose-600",
  },
  closed: {
    active: "border-slate-600 bg-slate-100 text-slate-900 ring-2 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-100",
    idle: "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300",
    dot: "bg-slate-500",
  },
};

const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "upi", label: "UPI" },
  { value: "bank", label: "Bank" },
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
];

const VOUCHER_CATEGORIES: { value: ConfirmedVoucher["category"]; label: string }[] = [
  { value: "ticket", label: "Ticket" },
  { value: "hotel", label: "Hotel" },
  { value: "itinerary", label: "Itinerary" },
  { value: "invoice", label: "Invoice" },
  { value: "other", label: "Other" },
];

const FIELD_INPUT =
  "h-10 rounded-xl border-slate-200 bg-slate-50/70 px-3 text-sm text-slate-900 shadow-none transition focus-visible:border-blue-500 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus-visible:bg-slate-950";
const FIELD_TEXTAREA =
  "rounded-xl border-slate-200 bg-slate-50/70 px-3 py-2.5 text-sm text-slate-900 shadow-none transition focus-visible:border-blue-500 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus-visible:bg-slate-950";

function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
        <span>{label}</span>
        {hint && <span className="font-normal text-slate-400 dark:text-slate-500">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "TV";
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function TripManagerSheet({
  request,
  packages,
  onUpdated,
  onClose,
}: {
  request: TravelRequest;
  packages: TravelPackage[];
  onUpdated: (next: TravelRequest) => void;
  onClose: () => void;
}) {
  const isBooking = request.kind === "booking";
  const states = isBooking ? bookingStates : quoteStates;
  const pkg = isBooking ? packages.find((p) => p.slug === request.row.packageSlug) : null;
  const contact = isBooking ? request.row.lead : request.row;
  const tripTitle = isBooking ? request.row.packageTitle : request.row.destinations;
  const customerCity = isBooking ? request.row.lead.city : request.row.departureCity;
  const customerNotes = request.row.notes?.trim() ?? "";

  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [copiedRef, setCopiedRef] = useState(false);

  const initialDetails = useMemo<ConfirmedTripDetails>(
    () => request.tripDetails ?? { ...emptyTripDetails(), publishedToProfile: true },
    [request.tripDetails]
  );

  const [status, setStatus] = useState(request.row.status);
  const estimate = isBooking ? request.row.estimate : null;
  const [confirmedTotal, setConfirmedTotal] = useState(String(request.confirmedTotal ?? ""));
  const [internalNotes, setInternalNotes] = useState(request.internalNotes ?? "");
  const [details, setDetails] = useState<ConfirmedTripDetails>(initialDetails);
  const [rulesText, setRulesText] = useState((request.tripDetails?.rulesAndNotes ?? []).join("\n"));
  const [packingText, setPackingText] = useState((request.tripDetails?.packingChecklist ?? []).join("\n"));
  const [notifyCustomer, setNotifyCustomer] = useState(false);
  const [includeInvoice, setIncludeInvoice] = useState(true);
  const [sendingInvoice, setSendingInvoice] = useState(false);
  const [saving, setSaving] = useState(false);

  // Payment entry state
  const [payments, setPayments] = useState<RequestPayment[]>(request.payments ?? []);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("upi");
  const [payNote, setPayNote] = useState("Advance payment");
  const canConfirm = isBooking && ["held", "new", "contacted"].includes(request.row.status);
  const [confirmWithPayment, setConfirmWithPayment] = useState(true);
  const [paying, setPaying] = useState(false);

  const totalPaid = payments.reduce((n, p) => n + p.amount, 0);
  const numericTotal = confirmedTotal.trim() ? Number(confirmedTotal) : null;
  const totalChanged = numericTotal !== (request.confirmedTotal ?? null);
  const validTotal = numericTotal === null || (Number.isInteger(numericTotal) && numericTotal >= 0 && numericTotal <= 100_000_000);
  const displayTotal = numericTotal ?? estimate;
  const balance = displayTotal !== null && validTotal ? Math.max(0, displayTotal - totalPaid) : null;
  const isPaidInFull = displayTotal !== null && displayTotal > 0 && validTotal && totalPaid >= displayTotal;
  const overpaidAmount = displayTotal !== null && validTotal && totalPaid > displayTotal ? totalPaid - displayTotal : 0;
  const paidPct = displayTotal && displayTotal > 0 ? Math.min(100, Math.round((totalPaid / displayTotal) * 100)) : 0;
  const busy = saving || paying || sendingInvoice;

  // Unsaved changes tracking
  const isDirty = useMemo(() => {
    if (status !== request.row.status) return true;
    if (totalChanged) return true;
    if (internalNotes !== (request.internalNotes ?? "")) return true;
    if (rulesText !== (request.tripDetails?.rulesAndNotes ?? []).join("\n")) return true;
    if (packingText !== (request.tripDetails?.packingChecklist ?? []).join("\n")) return true;
    return JSON.stringify(details) !== JSON.stringify(initialDetails);
  }, [status, request.row.status, totalChanged, internalNotes, request.internalNotes, rulesText, packingText, request.tripDetails, details, initialDetails]);

  // Readiness checklist
  const filledHotels = details.hotels.filter((h) => h.name.trim() || h.city.trim()).length;
  const filledTransport = details.transport.filter((t) => t.mode.trim() || t.pickupPoint.trim()).length;
  const hasCoordinator = Boolean(details.coordinator.name.trim() || details.coordinator.phone.trim());
  const filledItinerary = details.finalItinerary.filter((d) => d.title.trim() || d.description.trim()).length;
  const hasWelcome = Boolean(details.welcomeNote.trim());
  const filledVouchers = details.vouchers.filter((v) => v.label.trim() || v.url.trim()).length;

  const readinessItems: { label: string; done: boolean; meta: string; tab: TabId }[] = [
    { label: "Customer message", done: hasWelcome, meta: hasWelcome ? "Added" : "Optional", tab: "overview" },
    { label: "Confirmed hotels", done: filledHotels > 0, meta: filledHotels > 0 ? `${filledHotels} added` : "None yet", tab: "logistics" },
    { label: "Transport & pickup", done: filledTransport > 0, meta: filledTransport > 0 ? `${filledTransport} added` : "None yet", tab: "logistics" },
    { label: "Trip coordinator", done: hasCoordinator, meta: hasCoordinator ? details.coordinator.name || "Set" : "Optional", tab: "itinerary" },
    { label: "Final itinerary", done: filledItinerary > 0, meta: filledItinerary > 0 ? `${filledItinerary} days` : "Optional", tab: "itinerary" },
  ];
  const readinessScore = readinessItems.filter((item) => item.done).length;

  // Customer WhatsApp URL with pre-filled booking summary
  const waDigits = toWhatsAppDigits(contact.phone || "");
  const whatsappUrl = useMemo(() => {
    if (!waDigits) return null;
    const lines = [
      `Hi ${contact.name || "there"}, greetings from Through Vacations!`,
      `Trip: ${tripTitle}`,
      `Reference: ${request.row.reference}`,
      `Status: ${requestStatusLabels[status]}`,
    ];
    if (displayTotal !== null) {
      lines.push(`Total: ${formatINR(displayTotal)} · Paid: ${formatINR(totalPaid)} · Balance: ${formatINR(balance ?? 0)}`);
    }
    return `https://wa.me/${waDigits}?text=${encodeURIComponent(lines.join("\n"))}`;
  }, [waDigits, contact.name, tripTitle, request.row.reference, status, displayTotal, totalPaid, balance]);

  const messageTemplates = [
    {
      label: "Booking Confirmed",
      text: `Hi ${contact.name || "there"}! Your booking for ${tripTitle} (${request.row.reference}) is confirmed. Your hotel, pickup, and trip details are now live in your Through Vacations profile.`,
    },
    {
      label: "Balance Reminder",
      text: `Hi ${contact.name || "there"}, thank you for booking ${tripTitle} (${request.row.reference}). ${balance && balance > 0 ? `Your remaining balance of ${formatINR(balance)} can be settled before departure.` : "Please reach out if you need any assistance before departure."}`,
    },
    {
      label: "Final Departure Brief",
      text: `All set for ${tripTitle}! Please check your pickup point, reporting time, and coordinator contact below. Carry your original photo ID and reach 30 minutes before departure.`,
    },
  ];

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(request.row.reference);
      setCopiedRef(true);
      toast.success(`Copied ${request.row.reference}`);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      toast.error("Could not copy reference.");
    }
  }

  function applyPaymentPreset(kind: "full" | "half" | "quarter") {
    if (displayTotal === null || displayTotal <= 0) {
      toast.error("Enter a trip total first to use quick-fill presets.");
      return;
    }
    if (kind === "full") {
      const amt = balance !== null && balance > 0 ? balance : displayTotal;
      setPayAmount(String(amt));
      setPayNote(totalPaid > 0 ? "Balance settlement" : "Full payment");
    } else if (kind === "half") {
      setPayAmount(String(Math.round(displayTotal * 0.5)));
      setPayNote("50% advance payment");
    } else {
      setPayAmount(String(Math.round(displayTotal * 0.25)));
      setPayNote("25% booking deposit");
    }
  }

  function autofillItinerary() {
    if (!pkg?.itinerary.length) {
      toast.error("No base itinerary found on this package.");
      return;
    }
    setDetails((cur) => ({
      ...cur,
      finalItinerary: pkg.itinerary.map((d, i) => ({
        day: i + 1,
        title: d.title,
        description: d.description,
        meals: "",
        overnight: d.overnight ?? "",
      })),
    }));
    toast.success(`Loaded ${pkg.itinerary.length} days from ${pkg.title}`);
  }

  function loadDefaultRules() {
    setRulesText(DEFAULT_STRANGER_TRIP_RULES.join("\n"));
    toast.success("Loaded default trip rules");
  }

  async function handleAddPayment(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (isPaidInFull) return toast.error("This booking is already paid in full.");
    const amt = Number(payAmount);
    if (!Number.isInteger(amt) || amt <= 0 || amt > 100_000_000) return toast.error("Enter a valid payment amount in whole rupees.");
    if (!validTotal) return toast.error("Enter a valid trip total in whole rupees.");
    if (balance !== null && amt > balance) {
      return toast.error(`Payment exceeds remaining balance of ${formatINR(balance)}.`);
    }
    const confirmBooking = canConfirm && confirmWithPayment;
    setPaying(true);
    try {
      const res = await postTravel<{ payment: RequestPayment; request: TravelRequest }>("payments", {
        reference: request.row.reference,
        amount: amt,
        method: payMethod,
        note: payNote.trim(),
        confirmBooking,
        ...(totalChanged ? { confirmedTotal: numericTotal } : {}),
      });
      setPayments(res.request.payments ?? [...payments, res.payment]);
      setStatus(res.request.row.status);
      setPayAmount("");
      setPayNote("");
      onUpdated(res.request);
      if (res.request.row.status === "paid") {
        toast.success("Paid in full! Status updated to Paid · Ready for the trip");
      } else {
        toast.success(confirmBooking ? "Payment recorded and booking confirmed" : "Payment recorded");
      }
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not record payment.");
    } finally {
      setPaying(false);
    }
  }

  async function handleSendPaidInvoice() {
    if (busy) return;
    if (!contact.email) return toast.error("Customer has no email address on file.");
    setSendingInvoice(true);
    try {
      await postTravel<{ ok: boolean }>("send-invoice", { reference: request.row.reference });
      toast.success(`Paid invoice sent to ${contact.email}`);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not send paid invoice email.");
    } finally {
      setSendingInvoice(false);
    }
  }

  async function handleDeletePayment(id: string) {
    if (busy) return;
    setPaying(true);
    try {
      await travelApi(`payments?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      const nextPayments = payments.filter((p) => p.id !== id);
      setPayments(nextPayments);
      onUpdated({ ...request, payments: nextPayments });
      toast.success("Payment entry removed");
    } catch {
      toast.error("Could not delete payment.");
    } finally {
      setPaying(false);
    }
  }

  async function handleSaveStatus() {
    if (busy) return;
    setSaving(true);
    try {
      const updated = await postTravel<TravelRequest>("trip-details", {
        reference: request.row.reference,
        status,
      });
      onUpdated(updated);
      toast.success(`Status updated to ${requestStatusLabels[status]}`);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not save status.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveAll(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!validTotal) return toast.error("Enter a valid trip total in whole rupees.");
    if (details.coordinator.phone.trim() && !isValidIndianMobile(details.coordinator.phone)) {
      toast.error(`Coordinator phone: ${INDIA_PHONE_ERROR}`);
      setActiveTab("itinerary");
      return;
    }
    if (details.coordinator.whatsapp.trim() && !isValidIndianMobile(details.coordinator.whatsapp)) {
      toast.error(`Coordinator WhatsApp: ${INDIA_PHONE_ERROR}`);
      setActiveTab("itinerary");
      return;
    }
    setSaving(true);
    try {
      const payloadDetails: ConfirmedTripDetails = {
        ...details,
        hotels: details.hotels.filter((hotel) => Object.values(hotel).some((value) => value?.trim())),
        transport: details.transport.filter((ride) => Object.values(ride).some((value) => value?.trim())),
        finalItinerary: details.finalItinerary.filter(({ title, description, meals, overnight }) =>
          [title, description, meals, overnight].some((value) => value?.trim())
        ),
        vouchers: details.vouchers.filter(({ label, url }) => label.trim() || url.trim()),
        coordinator: {
          ...details.coordinator,
          phone: details.coordinator.phone.trim() ? toCanonicalIndianPhone(details.coordinator.phone) : "",
          whatsapp: details.coordinator.whatsapp.trim() ? toWhatsAppDigits(details.coordinator.whatsapp) : "",
        },
        rulesAndNotes: rulesText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        packingChecklist: packingText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        updatedAt: new Date().toISOString(),
      };
      const updated = await postTravel<TravelRequest>("trip-details", {
        reference: request.row.reference,
        ...(status !== request.row.status ? { status } : {}),
        ...(totalChanged ? { confirmedTotal: numericTotal } : {}),
        internalNotes: internalNotes.trim(),
        tripDetails: payloadDetails,
        notifyCustomer,
        includeInvoice: notifyCustomer && isPaidInFull && includeInvoice,
      });
      onUpdated(updated);
      toast.success("Booking changes saved");
      onClose();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not save trip details.");
    } finally {
      setSaving(false);
    }
  }

  const tabs: { id: TabId; label: string; count?: number; icon: ReactNode }[] = [
    { id: "overview", label: "Overview & Payments", count: payments.length || undefined, icon: <Wallet className="size-4" /> },
    { id: "logistics", label: "Hotels & Transport", count: filledHotels + filledTransport || undefined, icon: <Building2 className="size-4" /> },
    { id: "itinerary", label: "Itinerary & Vouchers", count: filledItinerary + filledVouchers || undefined, icon: <Compass className="size-4" /> },
    { id: "notes", label: "Notes & Rules", count: internalNotes.trim() ? 1 : undefined, icon: <FileText className="size-4" /> },
  ];

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-100/90 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* ─── Deep-Navy Branded Hero Header ─────────────────────────────────── */}
      <header className="relative shrink-0 overflow-hidden border-b border-white/10 bg-gradient-to-r from-slate-950 via-[#0f1d3d] to-[#142d63] text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-12 h-56 w-80 rounded-full bg-sky-400/15 blur-3xl"
        />
        <div className="relative mx-auto flex w-full max-w-[1380px] flex-wrap items-start justify-between gap-4 px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/15 px-2.5 py-0.5 font-semibold tracking-wide text-sky-200 uppercase">
                {request.departureId ? "Stranger Trip" : isBooking ? "Package Booking" : "Custom Enquiry"}
              </span>
              <button
                type="button"
                onClick={copyReference}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-white/90 transition hover:bg-white/20"
              >
                {copiedRef ? <Check className="size-3 text-emerald-300" /> : <Copy className="size-3 text-white/70" />}
                {request.row.reference}
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 font-semibold text-white">
                <span className={cn("size-2 rounded-full", STATUS_PILL_STYLES[status]?.dot ?? "bg-sky-400")} />
                {requestStatusLabels[status]}
              </span>
            </div>

            <div>
              <SheetTitle className="font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                {tripTitle}
              </SheetTitle>
              <SheetDescription className="sr-only">
                Manage booking {request.row.reference} for {contact.name}
              </SheetDescription>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-3.5 text-sky-300" />
                {isBooking
                  ? request.row.startDate
                    ? new Date(`${request.row.startDate}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
                    : "Flexible date"
                  : request.row.dates || "Flexible dates"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-3.5 text-sky-300" />
                {isBooking
                  ? `${request.row.adults} adult${request.row.adults === 1 ? "" : "s"}${request.row.children ? ` + ${request.row.children} child` : ""}${request.row.rooms ? ` · ${request.row.rooms} room${request.row.rooms === 1 ? "" : "s"}` : ""}`
                  : `${request.row.travellers} traveller${request.row.travellers === 1 ? "" : "s"}`}
              </span>
              {isBooking && request.row.selectedDuration && (
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-white/90">{request.row.selectedDuration}</span>
              )}
              {isBooking && request.row.travellerType && (
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-white/90">{request.row.travellerType}</span>
              )}
              {isBooking && request.row.sharingPreference && (
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-white/90">{request.row.sharingPreference}</span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={`/admin/invoice/${encodeURIComponent(request.row.reference)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              <Printer className="size-3.5" /> Print / PDF
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close booking manager"
              className="inline-flex size-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white/85 transition hover:bg-white/20 hover:text-white"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      </header>

      {/* ─── Scrollable 2-Column Workspace ─────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto grid w-full max-w-[1380px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[336px_minmax(0,1fr)] lg:items-start lg:px-8">
          {/* ─── LEFT STICKY SUMMARY RAIL ──────────────────────────────────── */}
          <aside className="space-y-4 lg:sticky lg:top-6">
            {/* Customer Profile & Quick Actions */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start gap-3">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-sm font-bold text-white shadow-xs">
                  {getInitials(contact.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-base font-bold text-slate-900 dark:text-white">{contact.name}</p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">{contact.phone || "No phone"}</p>
                  {contact.email && (
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{contact.email}</p>
                  )}
                  {customerCity && (
                    <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      <MapPin className="size-3 text-slate-400" /> {customerCity}
                    </p>
                  )}
                </div>
              </div>

              {customerNotes && (
                <div className="mt-3.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                  <p className="mb-0.5 text-[10px] font-bold tracking-wide text-slate-400 uppercase">Customer note</p>
                  <p className="leading-relaxed">{customerNotes}</p>
                </div>
              )}

              {/* 1-Click Customer Action Bar */}
              <div className="mt-4 grid grid-cols-2 gap-2">
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
                  >
                    <MessageCircle className="size-3.5" /> WhatsApp
                  </a>
                ) : (
                  <span className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-400">
                    <MessageCircle className="size-3.5" /> No WhatsApp
                  </span>
                )}
                {contact.phone ? (
                  <a
                    href={`tel:${contact.phone}`}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Phone className="size-3.5 text-blue-600" /> Call
                  </a>
                ) : (
                  <span className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-400">
                    <Phone className="size-3.5" /> No phone
                  </span>
                )}
                {contact.email ? (
                  <a
                    href={`mailto:${contact.email}?subject=${encodeURIComponent(`Through Vacations · ${tripTitle} (${request.row.reference})`)}`}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Mail className="size-3.5 text-indigo-600" /> Email
                  </a>
                ) : (
                  <span className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-400">
                    <Mail className="size-3.5" /> No email
                  </span>
                )}
                <button
                  type="button"
                  onClick={copyReference}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {copiedRef ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5 text-slate-500" />}
                  {copiedRef ? "Copied" : "Copy Ref"}
                </button>
              </div>
            </div>

            {/* Payment Progress Summary Card */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  <Wallet className="size-3.5 text-blue-600" /> Payment Summary
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
                    paidPct >= 100
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : paidPct > 0
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                        : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  )}
                >
                  {displayTotal ? `${paidPct}% paid` : "No total"}
                </span>
              </div>

              <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-300",
                    paidPct >= 100 ? "bg-emerald-500" : "bg-gradient-to-r from-blue-600 to-sky-500"
                  )}
                  style={{ width: `${paidPct}%` }}
                />
              </div>

              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">
                    {numericTotal === null && estimate !== null ? "Estimated total" : "Confirmed total"}
                  </dt>
                  <dd className="font-bold tabular-nums text-slate-900 dark:text-white">
                    {displayTotal === null ? "Not set" : formatINR(displayTotal)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-xs text-slate-500 dark:text-slate-400">Received ({payments.length})</dt>
                  <dd className="font-bold tabular-nums text-emerald-700 dark:text-emerald-400">{formatINR(totalPaid)}</dd>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 dark:border-slate-800">
                  <dt className="text-xs font-semibold text-slate-700 dark:text-slate-300">Balance due</dt>
                  <dd
                    className={cn(
                      "text-base font-extrabold tabular-nums",
                      balance === 0 && displayTotal !== null
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-slate-900 dark:text-white"
                    )}
                  >
                    {balance === null ? "Awaiting total" : balance === 0 ? "Settled" : formatINR(balance)}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Profile Visibility & Live Readiness Checklist */}
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">Customer Profile</p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {details.publishedToProfile ? "Visible in traveller's My Trip" : "Hidden from traveller"}
                  </p>
                </div>
                <Switch
                  checked={details.publishedToProfile}
                  onCheckedChange={(v) => setDetails((c) => ({ ...c, publishedToProfile: v }))}
                />
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                <div className="mb-2.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Profile readiness</span>
                  <span className="font-bold text-blue-600 tabular-nums dark:text-sky-400">
                    {readinessScore}/{readinessItems.length}
                  </span>
                </div>
                <ul className="space-y-1">
                  {readinessItems.map((item) => (
                    <li key={item.label}>
                      <button
                        type="button"
                        onClick={() => setActiveTab(item.tab)}
                        className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs transition hover:bg-slate-50 dark:hover:bg-slate-800/70"
                      >
                        <span className="inline-flex items-center gap-2 font-medium text-slate-700 dark:text-slate-300">
                          {item.done ? (
                            <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                          ) : (
                            <Circle className="size-3.5 shrink-0 text-slate-300 dark:text-slate-600" />
                          )}
                          {item.label}
                        </span>
                        <span className={cn("text-[11px]", item.done ? "font-semibold text-emerald-700 dark:text-emerald-400" : "text-slate-400")}>
                          {item.meta}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </aside>

          {/* ─── RIGHT MAIN WORKSPACE ──────────────────────────────────────── */}
          <main className="min-w-0 space-y-5">
            {/* Smart Status Pipeline */}
            <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                    {isBooking ? "Booking Status Pipeline" : "Enquiry Status Pipeline"}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Click a stage to update status immediately or save together with trip details below.
                  </p>
                </div>
                {status !== request.row.status && (
                  <Button type="button" size="sm" onClick={handleSaveStatus} disabled={busy} className="rounded-xl bg-blue-600 text-white hover:bg-blue-700 hover:text-white">
                    <Check className="size-3.5" /> Save status now
                  </Button>
                )}
              </div>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {states.map((s) => {
                  const active = status === s;
                  const style = STATUS_PILL_STYLES[s] ?? STATUS_PILL_STYLES.confirmed;
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStatus(s)}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition",
                        active ? style.active : style.idle
                      )}
                    >
                      <span className={cn("size-2 rounded-full", style.dot)} />
                      {requestStatusLabels[s]}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Segmented Tab Bar */}
            <nav
              aria-label="Booking sections"
              className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={cn(
                      "inline-flex shrink-0 flex-1 items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition sm:text-sm",
                      active
                        ? "bg-slate-900 text-white shadow-xs dark:bg-blue-600"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    )}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                    {tab.count !== undefined && (
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                          active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        )}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* ─── TAB 1: OVERVIEW & PAYMENTS ──────────────────────────────── */}
            {activeTab === "overview" && (
              <div className="space-y-5">
                {/* Payments & Confirmed Total Card */}
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
                    <div>
                      <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                        <Wallet className="size-4.5 text-blue-600" /> Payments &amp; Confirmed Total
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Set the final agreed price and log UPI, bank, cash, or card receipts as they arrive.
                      </p>
                    </div>
                  </div>

                  {/* Final Trip Total */}
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <Field
                      label="Final trip total (INR)"
                      hint={estimate !== null ? `Estimate ${formatINR(estimate)}` : "Optional"}
                    >
                      <div className="relative">
                        <IndianRupee className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                        <Input
                          inputMode="numeric"
                          placeholder={estimate === null ? "e.g. 17998" : String(estimate)}
                          value={confirmedTotal}
                          onChange={(e) => setConfirmedTotal(e.target.value)}
                          className={cn(FIELD_INPUT, "pl-9 font-semibold tabular-nums")}
                        />
                      </div>
                    </Field>

                    <div className="flex items-end">
                      <div className="w-full rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                        {validTotal ? (
                          <span>
                            {numericTotal !== null
                              ? `Confirmed total set to ${formatINR(numericTotal)}.`
                              : estimate !== null
                                ? `Using package estimate (${formatINR(estimate)}) until a final total is entered.`
                                : "Enter the final quoted total once confirmed with the customer."}
                          </span>
                        ) : (
                          <span className="font-semibold text-rose-600">Enter whole rupees only (no decimals or commas).</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Paid-in-Full Lock Banner OR Record Payment Form */}
                  {isPaidInFull ? (
                    <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                            <CheckCircle2 className="size-5" />
                          </span>
                          <div>
                            <p className="font-display text-base font-extrabold text-emerald-950 dark:text-emerald-200">
                              Paid in Full · Ready for the trip
                            </p>
                            <p className="mt-0.5 text-xs text-emerald-800/85 dark:text-emerald-300/85">
                              {formatINR(totalPaid)} received across {payments.length} receipt{payments.length === 1 ? "" : "s"}.
                              {overpaidAmount > 0 && (
                                <span className="ml-1.5 font-bold text-amber-800 dark:text-amber-300">
                                  (Exceeds trip total by {formatINR(overpaidAmount)} — remove duplicate receipt below if unintentional.)
                                </span>
                              )}
                            </p>
                            <p className="mt-1 text-[11px] text-emerald-700/80 dark:text-emerald-400/80">
                              The paid invoice is now unlocked in the customer&apos;s Profile. Raise Final Trip Total or remove a receipt below to record another payment.
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={`/admin/invoice/${encodeURIComponent(request.row.reference)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3.5 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100/70 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-200"
                          >
                            <Printer className="size-3.5" /> View Paid Invoice
                          </a>
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy || !contact.email}
                            onClick={handleSendPaidInvoice}
                            className="h-9 rounded-xl bg-emerald-600 px-3.5 text-xs font-bold text-white hover:bg-emerald-700 hover:text-white"
                          >
                            <Send className="size-3.5" /> {sendingInvoice ? "Sending…" : "Email Paid Invoice"}
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleAddPayment}
                      className="mt-5 space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/50"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold tracking-wide text-slate-700 uppercase dark:text-slate-300">
                          Record a payment
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] text-slate-400">Quick fill:</span>
                          <button
                            type="button"
                            onClick={() => applyPaymentPreset("full")}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                          >
                            Full balance
                          </button>
                          <button
                            type="button"
                            onClick={() => applyPaymentPreset("half")}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                          >
                            50% advance
                          </button>
                          <button
                            type="button"
                            onClick={() => applyPaymentPreset("quarter")}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                          >
                            25% deposit
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-12">
                        <Field label="Amount received" className="sm:col-span-4">
                          <div className="relative">
                            <IndianRupee className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                            <Input
                              inputMode="numeric"
                              aria-label="Payment amount in rupees"
                              placeholder="0"
                              value={payAmount}
                              onChange={(e) => setPayAmount(e.target.value)}
                              className={cn(FIELD_INPUT, "bg-white pl-9 font-semibold tabular-nums dark:bg-slate-900")}
                            />
                          </div>
                        </Field>

                        <Field label="Method" className="sm:col-span-4">
                          <div className="grid h-10 grid-cols-4 gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
                            {PAYMENT_METHODS.map((m) => (
                              <button
                                key={m.value}
                                type="button"
                                onClick={() => setPayMethod(m.value)}
                                className={cn(
                                  "rounded-lg text-xs font-semibold transition",
                                  payMethod === m.value
                                    ? "bg-blue-600 text-white shadow-xs"
                                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                                )}
                              >
                                {m.label}
                              </button>
                            ))}
                          </div>
                        </Field>

                        <Field label="Reference / Note" className="sm:col-span-4">
                          <Input
                            aria-label="Payment note"
                            placeholder="e.g. Advance via GPay"
                            value={payNote}
                            onChange={(e) => setPayNote(e.target.value)}
                            className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                          />
                        </Field>
                      </div>

                      {canConfirm && (
                        <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/70 px-3.5 py-2.5 text-xs font-semibold text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-200">
                          <input
                            type="checkbox"
                            checked={confirmWithPayment}
                            onChange={(e) => setConfirmWithPayment(e.target.checked)}
                            className="size-4 rounded accent-blue-600"
                          />
                          {request.departureId
                            ? "Also confirm booking and lock seats when recording this payment"
                            : "Also mark booking as Confirmed when recording this payment"}
                        </label>
                      )}

                      <div className="flex justify-end">
                        <Button
                          type="submit"
                          disabled={busy}
                          className="h-10 rounded-xl bg-blue-600 px-5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 hover:text-white"
                        >
                          <Plus className="size-4" />
                          {paying
                            ? "Recording…"
                            : canConfirm && confirmWithPayment
                              ? "Record payment & confirm"
                              : "Record payment"}
                        </Button>
                      </div>
                    </form>
                  )}

                  {/* Payment Receipt Timeline */}
                  <div className="mt-5">
                    <p className="mb-2.5 text-xs font-bold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                      Receipt history ({payments.length})
                    </p>
                    {payments.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400 dark:border-slate-800">
                        No payments recorded yet. Use the form above to log an advance or full settlement.
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/40">
                        {payments.map((p) => (
                          <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                                ₹
                              </span>
                              <div className="min-w-0">
                                <p className="flex flex-wrap items-center gap-2">
                                  <strong className="text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                                    {formatINR(p.amount)}
                                  </strong>
                                  <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                    {p.method}
                                  </span>
                                  {p.note && <span className="truncate text-slate-600 dark:text-slate-300">{p.note}</span>}
                                </p>
                                <p className="mt-0.5 text-[11px] text-slate-400">
                                  Recorded {new Date(p.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeletePayment(p.id)}
                              disabled={busy}
                              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                              aria-label="Delete payment"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              </div>
            )}

            {/* ─── MAIN FORM (wraps customer message + tabs 2, 3, 4) ───────── */}
            <form id="trip-manager-form" onSubmit={handleSaveAll} className="space-y-5">
              {/* Customer Message Card (shown on Overview tab) */}
              {activeTab === "overview" && (
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">Message for the customer</h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        Displayed prominently on the customer&apos;s My Trip card when profile details are visible.
                      </p>
                    </div>
                  </div>

                  {/* Quick Message Templates */}
                  <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-400">Templates:</span>
                    {messageTemplates.map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        onClick={() => {
                          setDetails((c) => ({ ...c, welcomeNote: tpl.text }));
                          toast.success(`Inserted "${tpl.label}" template`);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      >
                        <Sparkles className="size-3 text-blue-500" /> {tpl.label}
                      </button>
                    ))}
                  </div>

                  <div className="mt-3">
                    <Textarea
                      rows={3}
                      className={FIELD_TEXTAREA}
                      placeholder="Booking confirmed! Here are your final hotel, pickup, and itinerary details."
                      value={details.welcomeNote}
                      onChange={(e) => setDetails((c) => ({ ...c, welcomeNote: e.target.value }))}
                    />
                  </div>
                </section>
              )}

              {/* ─── TAB 2: HOTELS & TRANSPORT ─────────────────────────────── */}
              {activeTab === "logistics" && (
                <div className="space-y-5">
                  {/* Hotels */}
                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
                      <div>
                        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                          <Building2 className="size-4.5 text-blue-600" /> Confirmed Hotels ({details.hotels.length})
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          Add stay details, check-in/out timings, room category, and Google Maps pin.
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="rounded-xl"
                        onClick={() =>
                          setDetails((c) => ({
                            ...c,
                            hotels: [...c.hotels, { name: "", city: "", checkIn: "", checkOut: "", roomType: "", confirmationNo: "", mapUrl: "" }],
                          }))
                        }
                      >
                        <Plus className="size-3.5" /> Add hotel
                      </Button>
                    </div>

                    {details.hotels.length === 0 ? (
                      <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-8 text-center dark:border-slate-800 dark:bg-slate-950/40">
                        <Building2 className="size-7 text-slate-300 dark:text-slate-700" />
                        <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">No hotels added yet</p>
                        <p className="mt-0.5 text-xs text-slate-400">Add hotel vouchers as soon as rooms are confirmed.</p>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="mt-3 rounded-xl bg-white"
                          onClick={() =>
                            setDetails((c) => ({
                              ...c,
                              hotels: [{ name: "", city: "", checkIn: "", checkOut: "", roomType: "", confirmationNo: "", mapUrl: "" }],
                            }))
                          }
                        >
                          <Plus className="size-3.5" /> Add first hotel
                        </Button>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-4">
                        {details.hotels.map((h, i) => (
                          <div key={i} className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                            <div className="mb-3 flex items-center justify-between">
                              <span className="rounded-lg bg-blue-600/10 px-2.5 py-1 text-xs font-bold text-blue-700 dark:text-sky-300">
                                Hotel #{i + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => setDetails((c) => ({ ...c, hotels: c.hotels.filter((_, idx) => idx !== i) }))}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="size-3.5" /> Remove
                              </button>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <Field label="Hotel name">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder="e.g. Snow Valley Resorts"
                                  value={h.name}
                                  onChange={(e) => setDetails((c) => ({ ...c, hotels: c.hotels.map((x, idx) => (idx === i ? { ...x, name: e.target.value } : x)) }))}
                                />
                              </Field>
                              <Field label="City / Area">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder="e.g. Old Manali"
                                  value={h.city}
                                  onChange={(e) => setDetails((c) => ({ ...c, hotels: c.hotels.map((x, idx) => (idx === i ? { ...x, city: e.target.value } : x)) }))}
                                />
                              </Field>
                              <Field label="Check-in">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder="e.g. 14 Dec, 12:00 PM"
                                  value={h.checkIn}
                                  onChange={(e) => setDetails((c) => ({ ...c, hotels: c.hotels.map((x, idx) => (idx === i ? { ...x, checkIn: e.target.value } : x)) }))}
                                />
                              </Field>
                              <Field label="Check-out">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder="e.g. 16 Dec, 11:00 AM"
                                  value={h.checkOut}
                                  onChange={(e) => setDetails((c) => ({ ...c, hotels: c.hotels.map((x, idx) => (idx === i ? { ...x, checkOut: e.target.value } : x)) }))}
                                />
                              </Field>
                              <Field label="Room type">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder="e.g. Deluxe Double / Twin"
                                  value={h.roomType}
                                  onChange={(e) => setDetails((c) => ({ ...c, hotels: c.hotels.map((x, idx) => (idx === i ? { ...x, roomType: e.target.value } : x)) }))}
                                />
                              </Field>
                              <Field label="Confirmation ID" hint="Optional">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder="e.g. BK-88412"
                                  value={h.confirmationNo ?? ""}
                                  onChange={(e) => setDetails((c) => ({ ...c, hotels: c.hotels.map((x, idx) => (idx === i ? { ...x, confirmationNo: e.target.value } : x)) }))}
                                />
                              </Field>
                              <Field label="Google Maps link" hint="Optional" className="sm:col-span-2">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder="https://maps.google.com/..."
                                  value={h.mapUrl ?? ""}
                                  onChange={(e) => setDetails((c) => ({ ...c, hotels: c.hotels.map((x, idx) => (idx === i ? { ...x, mapUrl: e.target.value } : x)) }))}
                                />
                              </Field>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Transport & Pickup */}
                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
                      <div>
                        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                          <Plane className="size-4.5 text-blue-600" /> Transport, Flights &amp; Pickup ({details.transport.length})
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          Flights, Volvo buses, Tempo Travellers, airport transfers, and reporting points.
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="rounded-xl"
                        onClick={() =>
                          setDetails((c) => ({
                            ...c,
                            transport: [...c.transport, { mode: "", pickupPoint: "", reportingTime: "", details: "", flightOrTrainNo: "" }],
                          }))
                        }
                      >
                        <Plus className="size-3.5" /> Add transport
                      </Button>
                    </div>

                    {details.transport.length === 0 ? (
                      <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-8 text-center dark:border-slate-800 dark:bg-slate-950/40">
                        <Plane className="size-7 text-slate-300 dark:text-slate-700" />
                        <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">No transport added yet</p>
                        <p className="mt-0.5 text-xs text-slate-400">Add flight numbers, cab pickup points, or boarding times.</p>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="mt-3 rounded-xl bg-white"
                          onClick={() =>
                            setDetails((c) => ({
                              ...c,
                              transport: [{ mode: "", pickupPoint: "", reportingTime: "", details: "", flightOrTrainNo: "" }],
                            }))
                          }
                        >
                          <Plus className="size-3.5" /> Add first transport
                        </Button>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-4">
                        {details.transport.map((t, i) => (
                          <div key={i} className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                            <div className="mb-3 flex items-center justify-between">
                              <span className="rounded-lg bg-indigo-600/10 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                                Transfer #{i + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => setDetails((c) => ({ ...c, transport: c.transport.filter((_, idx) => idx !== i) }))}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="size-3.5" /> Remove
                              </button>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <Field label="Transport mode">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder="e.g. Volvo Bus / Flight / Private Cab"
                                  value={t.mode}
                                  onChange={(e) => setDetails((c) => ({ ...c, transport: c.transport.map((x, idx) => (idx === i ? { ...x, mode: e.target.value } : x)) }))}
                                />
                              </Field>
                              <Field label="Flight / Train / Vehicle No." hint="Optional">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder="e.g. 6E 2041 or HP 01 4421"
                                  value={t.flightOrTrainNo ?? ""}
                                  onChange={(e) => setDetails((c) => ({ ...c, transport: c.transport.map((x, idx) => (idx === i ? { ...x, flightOrTrainNo: e.target.value } : x)) }))}
                                />
                              </Field>
                              <Field label="Pickup / Departure point">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder="e.g. Majnu Ka Tila Gate 2"
                                  value={t.pickupPoint}
                                  onChange={(e) => setDetails((c) => ({ ...c, transport: c.transport.map((x, idx) => (idx === i ? { ...x, pickupPoint: e.target.value } : x)) }))}
                                />
                              </Field>
                              <Field label="Reporting time">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder="e.g. 13 Dec, 6:30 PM"
                                  value={t.reportingTime}
                                  onChange={(e) => setDetails((c) => ({ ...c, transport: c.transport.map((x, idx) => (idx === i ? { ...x, reportingTime: e.target.value } : x)) }))}
                                />
                              </Field>
                              <Field label="Driver / boarding notes" className="sm:col-span-2">
                                <Textarea
                                  rows={2}
                                  className={cn(FIELD_TEXTAREA, "bg-white dark:bg-slate-900")}
                                  placeholder="Seat numbers, driver name, luggage instructions…"
                                  value={t.details}
                                  onChange={(e) => setDetails((c) => ({ ...c, transport: c.transport.map((x, idx) => (idx === i ? { ...x, details: e.target.value } : x)) }))}
                                />
                              </Field>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* ─── TAB 3: ITINERARY & VOUCHERS ───────────────────────────── */}
              {activeTab === "itinerary" && (
                <div className="space-y-5">
                  {/* Coordinator Contact */}
                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    <div className="border-b border-slate-100 pb-4 dark:border-slate-800">
                      <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                        <UserCheck className="size-4.5 text-blue-600" /> Trip Coordinator / Captain
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        On-ground point of contact shown to the traveller for calls and WhatsApp support.
                      </p>
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <Field label="Coordinator name">
                        <Input
                          className={FIELD_INPUT}
                          placeholder="e.g. Karthik R."
                          value={details.coordinator.name}
                          onChange={(e) => setDetails((c) => ({ ...c, coordinator: { ...c.coordinator, name: e.target.value } }))}
                        />
                      </Field>
                      <Field label="Role" hint="Optional">
                        <Input
                          className={FIELD_INPUT}
                          placeholder="e.g. Trip Captain / Ground Lead"
                          value={details.coordinator.role ?? ""}
                          onChange={(e) => setDetails((c) => ({ ...c, coordinator: { ...c.coordinator, role: e.target.value } }))}
                        />
                      </Field>
                      <Field label="Mobile number">
                        <IndiaPhoneInput
                          className="h-10 rounded-xl"
                          placeholder="98765 43210"
                          value={details.coordinator.phone}
                          onChange={(val) => setDetails((c) => ({ ...c, coordinator: { ...c.coordinator, phone: val } }))}
                        />
                      </Field>
                      <Field label="WhatsApp number">
                        <IndiaPhoneInput
                          className="h-10 rounded-xl"
                          placeholder="98765 43210"
                          value={details.coordinator.whatsapp}
                          onChange={(val) => setDetails((c) => ({ ...c, coordinator: { ...c.coordinator, whatsapp: val } }))}
                        />
                      </Field>
                    </div>
                  </section>

                  {/* Confirmed Itinerary */}
                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
                      <div>
                        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                          <Compass className="size-4.5 text-blue-600" /> Confirmed Day-by-Day Itinerary ({details.finalItinerary.length} days)
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          Customised schedule for this booking. Auto-fill from the base package to save time.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {pkg && (
                          <Button type="button" size="sm" variant="secondary" className="rounded-xl" onClick={autofillItinerary}>
                            <Sparkles className="size-3.5 text-blue-600" /> Auto-fill from package
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="rounded-xl"
                          onClick={() =>
                            setDetails((c) => ({
                              ...c,
                              finalItinerary: [...c.finalItinerary, { day: c.finalItinerary.length + 1, title: "", description: "", meals: "", overnight: "" }],
                            }))
                          }
                        >
                          <Plus className="size-3.5" /> Add day
                        </Button>
                      </div>
                    </div>

                    {details.finalItinerary.length === 0 ? (
                      <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 py-8 text-center dark:border-slate-800 dark:bg-slate-950/40">
                        <Compass className="size-7 text-slate-300 dark:text-slate-700" />
                        <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">No custom itinerary days yet</p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {pkg ? "Click Auto-fill to import days from the package, or add a day manually." : "Add day-by-day plans for this trip."}
                        </p>
                      </div>
                    ) : (
                      <div className="mt-4 space-y-4">
                        {details.finalItinerary.map((d, i) => (
                          <div key={i} className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                            <div className="mb-3 flex items-center justify-between">
                              <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white dark:bg-blue-600">
                                Day {i + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => setDetails((c) => ({ ...c, finalItinerary: c.finalItinerary.filter((_, idx) => idx !== i) }))}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="size-3.5" /> Remove
                              </button>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <Field label="Day title" className="sm:col-span-2">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder={`e.g. Arrival & Solang Valley Snow Point`}
                                  value={d.title}
                                  onChange={(e) => setDetails((c) => ({ ...c, finalItinerary: c.finalItinerary.map((x, idx) => (idx === i ? { ...x, title: e.target.value } : x)) }))}
                                />
                              </Field>
                              <Field label="Schedule & timings" className="sm:col-span-2">
                                <Textarea
                                  rows={2}
                                  className={cn(FIELD_TEXTAREA, "bg-white dark:bg-slate-900")}
                                  placeholder="Key stops, sightseeing windows, and activity timings…"
                                  value={d.description}
                                  onChange={(e) => setDetails((c) => ({ ...c, finalItinerary: c.finalItinerary.map((x, idx) => (idx === i ? { ...x, description: e.target.value } : x)) }))}
                                />
                              </Field>
                              <Field label="Meals included" hint="Optional">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder="e.g. Breakfast & Dinner"
                                  value={d.meals ?? ""}
                                  onChange={(e) => setDetails((c) => ({ ...c, finalItinerary: c.finalItinerary.map((x, idx) => (idx === i ? { ...x, meals: e.target.value } : x)) }))}
                                />
                              </Field>
                              <Field label="Overnight stay" hint="Optional">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder="e.g. Manali Resort"
                                  value={d.overnight ?? ""}
                                  onChange={(e) => setDetails((c) => ({ ...c, finalItinerary: c.finalItinerary.map((x, idx) => (idx === i ? { ...x, overnight: e.target.value } : x)) }))}
                                />
                              </Field>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Vouchers & Document Links */}
                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
                      <div>
                        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                          <Link2 className="size-4.5 text-blue-600" /> Vouchers &amp; Document Links ({details.vouchers.length})
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          Share flight tickets, hotel vouchers, or Google Drive PDF links directly in the traveller&apos;s profile.
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="rounded-xl"
                        onClick={() => setDetails((c) => ({ ...c, vouchers: [...c.vouchers, { label: "", url: "", category: "ticket" }] }))}
                      >
                        <Plus className="size-3.5" /> Add link
                      </Button>
                    </div>

                    {details.vouchers.length === 0 ? (
                      <div className="mt-4 rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400 dark:border-slate-800">
                        No voucher links added yet.
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {details.vouchers.map((v, i) => (
                          <div key={i} className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                            <div className="mb-3 flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Document #{i + 1}</span>
                              <button
                                type="button"
                                onClick={() => setDetails((c) => ({ ...c, vouchers: c.vouchers.filter((_, idx) => idx !== i) }))}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="size-3.5" /> Remove
                              </button>
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                              <Field label="Document label">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder="e.g. Hotel Voucher PDF"
                                  value={v.label}
                                  onChange={(e) => setDetails((c) => ({ ...c, vouchers: c.vouchers.map((x, idx) => (idx === i ? { ...x, label: e.target.value } : x)) }))}
                                />
                              </Field>
                              <Field label="Category">
                                <div className="flex flex-wrap gap-1 pt-0.5">
                                  {VOUCHER_CATEGORIES.map((cat) => (
                                    <button
                                      key={cat.value}
                                      type="button"
                                      onClick={() => setDetails((c) => ({ ...c, vouchers: c.vouchers.map((x, idx) => (idx === i ? { ...x, category: cat.value } : x)) }))}
                                      className={cn(
                                        "rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition",
                                        v.category === cat.value
                                          ? "border-blue-600 bg-blue-600 text-white"
                                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                                      )}
                                    >
                                      {cat.label}
                                    </button>
                                  ))}
                                </div>
                              </Field>
                              <Field label="URL" className="sm:col-span-2">
                                <Input
                                  className={cn(FIELD_INPUT, "bg-white dark:bg-slate-900")}
                                  placeholder="https://drive.google.com/..."
                                  value={v.url}
                                  onChange={(e) => setDetails((c) => ({ ...c, vouchers: c.vouchers.map((x, idx) => (idx === i ? { ...x, url: e.target.value } : x)) }))}
                                />
                              </Field>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* ─── TAB 4: NOTES & RULES ──────────────────────────────────── */}
              {activeTab === "notes" && (
                <div className="space-y-5">
                  <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
                      <div>
                        <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                          <ShieldCheck className="size-4.5 text-blue-600" /> Traveller Guidelines &amp; Packing List
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          Shown to the customer in their trip profile. Write one bullet item per line.
                        </p>
                      </div>
                      <Button type="button" size="sm" variant="secondary" className="rounded-xl" onClick={loadDefaultRules}>
                        <Sparkles className="size-3.5 text-blue-600" /> Load default rules
                      </Button>
                    </div>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <Field label="Important instructions" hint="1 per line">
                        <Textarea
                          rows={6}
                          className={FIELD_TEXTAREA}
                          value={rulesText}
                          onChange={(e) => setRulesText(e.target.value)}
                          placeholder={"Report 30 mins early\nCarry original Aadhaar / Passport"}
                        />
                      </Field>
                      <Field label="Packing checklist" hint="1 per line">
                        <Textarea
                          rows={6}
                          className={FIELD_TEXTAREA}
                          value={packingText}
                          onChange={(e) => setPackingText(e.target.value)}
                          placeholder={"Photo ID\nWarm jacket\nPower bank"}
                        />
                      </Field>
                    </div>
                  </section>

                  {/* Private Staff Notes */}
                  <section className="rounded-2xl border border-amber-200/90 bg-amber-50/50 p-5 shadow-xs sm:p-6 dark:border-amber-900/60 dark:bg-amber-950/20">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="flex items-center gap-2 font-display text-base font-bold text-amber-950 dark:text-amber-200">
                        <Lock className="size-4 text-amber-600" /> Internal Staff Notes
                      </h3>
                      <span className="rounded-full bg-amber-200/70 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-amber-900 uppercase dark:bg-amber-900/60 dark:text-amber-200">
                        Private · Never shown to customer
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-amber-900/75 dark:text-amber-300/80">
                      Use for supplier quotes, room-block holds, margin notes, or follow-up reminders.
                    </p>
                    <Textarea
                      rows={4}
                      value={internalNotes}
                      onChange={(e) => setInternalNotes(e.target.value)}
                      placeholder="Supplier quote, room block notes, follow-up reminder…"
                      className="mt-3 rounded-xl border-amber-200 bg-white/90 px-3 py-2.5 text-sm text-slate-900 shadow-none focus-visible:border-amber-500 focus-visible:ring-2 focus-visible:ring-amber-500/20 dark:border-amber-900/60 dark:bg-slate-950/70 dark:text-slate-100"
                    />
                  </section>
                </div>
              )}
            </form>
          </main>
        </div>
      </div>

      {/* ─── Sticky Bottom Save Bar ────────────────────────────────────────── */}
      <footer className="shrink-0 border-t border-slate-200/90 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto flex w-full max-w-[1380px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                isDirty
                  ? "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"
                  : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
              )}
            >
              <span className={cn("size-2 rounded-full", isDirty ? "animate-pulse bg-amber-500" : "bg-emerald-500")} />
              {isDirty ? "Unsaved changes" : "All changes saved"}
            </span>

            <label
              className={cn(
                "inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition",
                contact.email
                  ? "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  : "cursor-not-allowed border-slate-200/60 bg-slate-50/50 text-slate-400"
              )}
            >
              <input
                type="checkbox"
                checked={notifyCustomer}
                disabled={!contact.email}
                onChange={(e) => setNotifyCustomer(e.target.checked)}
                className="size-3.5 rounded accent-blue-600"
              />
              <Send className="size-3.5 text-blue-600" />
              <span>Email update to {contact.email || "customer (no email)"}</span>
            </label>

            {notifyCustomer && isPaidInFull && contact.email && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 transition hover:bg-emerald-100/70 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                <input
                  type="checkbox"
                  checked={includeInvoice}
                  onChange={(e) => setIncludeInvoice(e.target.checked)}
                  className="size-3.5 rounded accent-emerald-600"
                />
                <FileText className="size-3.5 text-emerald-600" />
                <span>Include Paid Invoice</span>
              </label>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={onClose} className="h-10 rounded-xl px-4 text-xs font-semibold">
              Cancel
            </Button>
            <Button
              type="submit"
              form="trip-manager-form"
              disabled={busy}
              className="h-10 rounded-xl bg-blue-600 px-5 text-xs font-bold text-white shadow-xs hover:bg-blue-700 hover:text-white"
            >
              {saving ? "Saving changes…" : "Save changes"}
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
}
