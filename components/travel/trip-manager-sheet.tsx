"use client";
import { useState } from "react";
import { Plus, Printer, Trash2, Wallet, Sparkles, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { IndiaPhoneInput } from "@/components/ui/india-phone-input";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { INDIA_PHONE_ERROR, isValidIndianMobile, toCanonicalIndianPhone, toWhatsAppDigits } from "@/lib/phone";
import { formatINR } from "@/lib/site";
import { postTravel, travelApi } from "@/lib/travel/client";
import {
  bookingStates, emptyTripDetails, quoteStates, requestStatusLabels,
  type ConfirmedTripDetails, type RequestPayment, type TravelRequest,
} from "@/lib/travel/types";
import type { PaymentMethod, TravelPackage } from "@/lib/types";

export function TripManagerSheet({
  request, packages, onUpdated, onClose,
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

  const [status, setStatus] = useState(request.row.status);
  const estimate = isBooking ? request.row.estimate : null;
  const [confirmedTotal, setConfirmedTotal] = useState(String(request.confirmedTotal ?? ""));
  const [internalNotes, setInternalNotes] = useState(request.internalNotes ?? "");
  const [details, setDetails] = useState<ConfirmedTripDetails>(() => request.tripDetails ?? { ...emptyTripDetails(), publishedToProfile: true });
  const [rulesText, setRulesText] = useState((request.tripDetails?.rulesAndNotes ?? []).join("\n"));
  const [packingText, setPackingText] = useState((request.tripDetails?.packingChecklist ?? []).join("\n"));
  const [notifyCustomer, setNotifyCustomer] = useState(false);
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
  const busy = saving || paying;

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

  async function handleAddPayment(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const amt = Number(payAmount);
    if (!Number.isInteger(amt) || amt <= 0 || amt > 100_000_000) return toast.error("Enter a valid payment amount in whole rupees.");
    if (!validTotal) return toast.error("Enter a valid trip total in whole rupees.");
    const confirmBooking = canConfirm && confirmWithPayment;
    setPaying(true);
    try {
      const res = await postTravel<{ payment: RequestPayment; request: TravelRequest }>("payments", {
        reference: request.row.reference,
        amount: amt,
        method: payMethod,
        note: payNote.trim(),
        confirmBooking,
        // Keep the estimate separate from the final total.
        ...(totalChanged ? { confirmedTotal: numericTotal } : {}),
      });
      setPayments(res.request.payments ?? [...payments, res.payment]);
      if (confirmBooking) setStatus(res.request.row.status);
      setPayAmount("");
      setPayNote("");
      onUpdated(res.request);
      toast.success(confirmBooking ? "Payment recorded and booking confirmed" : "Payment recorded");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Could not record payment.");
    } finally {
      setPaying(false);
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
      toast.success("Status saved");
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
      return;
    }
    if (details.coordinator.whatsapp.trim() && !isValidIndianMobile(details.coordinator.whatsapp)) {
      toast.error(`Coordinator WhatsApp: ${INDIA_PHONE_ERROR}`);
      return;
    }
    setSaving(true);
    try {
      const payloadDetails: ConfirmedTripDetails = {
        ...details,
        hotels: details.hotels.filter((hotel) => Object.values(hotel).some((value) => value?.trim())),
        transport: details.transport.filter((ride) => Object.values(ride).some((value) => value?.trim())),
        finalItinerary: details.finalItinerary.filter(({ title, description, meals, overnight }) => [title, description, meals, overnight].some((value) => value?.trim())),
        vouchers: details.vouchers.filter(({ label, url }) => label.trim() || url.trim()),
        coordinator: {
          ...details.coordinator,
          phone: details.coordinator.phone.trim() ? toCanonicalIndianPhone(details.coordinator.phone) : "",
          whatsapp: details.coordinator.whatsapp.trim() ? toWhatsAppDigits(details.coordinator.whatsapp) : "",
        },
        rulesAndNotes: rulesText.split("\n").map((s) => s.trim()).filter(Boolean),
        packingChecklist: packingText.split("\n").map((s) => s.trim()).filter(Boolean),
        updatedAt: new Date().toISOString(),
      };
      const updated = await postTravel<TravelRequest>("trip-details", {
        reference: request.row.reference,
        ...(status !== request.row.status ? { status } : {}),
        ...(totalChanged ? { confirmedTotal: numericTotal } : {}),
        internalNotes: internalNotes.trim(),
        tripDetails: payloadDetails,
        notifyCustomer,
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

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 pb-12 sm:px-8">
      <SheetHeader className="px-0 pr-10 sm:pr-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <SheetTitle className="font-display text-2xl font-extrabold">
              {isBooking ? request.row.packageTitle : request.row.destinations}
            </SheetTitle>
            <SheetDescription>
              {request.row.reference} · {contact.name} ({contact.phone}{contact.email ? ` · ${contact.email}` : ""})
            </SheetDescription>
          </div>
          <a
            href={`/admin/invoice/${encodeURIComponent(request.row.reference)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold hover:bg-muted"
          >
            <Printer className="size-3.5" /> Print / PDF
          </a>
        </div>
      </SheetHeader>

      <section className="flex flex-wrap items-end gap-3 border-b pb-5">
        <label className="block w-full space-y-1 sm:w-72">
          <span className="text-sm font-semibold">{isBooking ? "Booking status" : "Enquiry status"}</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            className="h-10 w-full rounded-xl border bg-background px-3 text-sm font-semibold"
          >
            {states.map((s) => <option key={s} value={s}>{requestStatusLabels[s]}</option>)}
          </select>
        </label>
        <Button type="button" onClick={handleSaveStatus} disabled={busy || status === request.row.status} variant="outline">Save status</Button>
      </section>

      {/* Section 1: Payments Ledger (Live D1) */}
      <section className="rounded-2xl border bg-muted/30 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-display text-lg font-extrabold"><Wallet className="size-4 text-brand" /> Payments &amp; Confirmed Total</h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-muted-foreground">Final trip total (₹, optional)</span>
            <Input inputMode="numeric" placeholder={estimate === null ? "e.g. 17998" : String(estimate)} value={confirmedTotal} onChange={(e) => setConfirmedTotal(e.target.value)} />
            {estimate !== null && numericTotal === null && <p className="text-xs text-muted-foreground">Trip estimate {formatINR(estimate)}</p>}
          </label>
          <div className="rounded-xl border bg-background px-3 py-2">
            <p className="text-xs text-muted-foreground">Received</p>
            <p className="font-bold text-emerald-700 tabular-nums dark:text-emerald-300">{formatINR(totalPaid)}</p>
          </div>
          <div className="rounded-xl border bg-background px-3 py-2">
            <p className="text-xs text-muted-foreground">{numericTotal === null && estimate !== null ? "Estimated balance" : "Balance due"}</p>
            <p className="font-bold tabular-nums">{balance === null ? "Awaiting total" : formatINR(balance)}</p>
          </div>
        </div>

        {payments.length > 0 && (
          <ul className="divide-y rounded-xl border bg-background px-3 text-xs">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                <span>
                  <strong>{formatINR(p.amount)}</strong> · <span className="uppercase">{p.method}</span>
                  {p.note ? ` · ${p.note}` : ""} ({new Date(p.createdAt).toLocaleDateString("en-IN")})
                </span>
                <button type="button" onClick={() => handleDeletePayment(p.id)} disabled={busy} className="text-muted-foreground hover:text-destructive" aria-label="Delete payment">
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleAddPayment} className="grid gap-2 border-t pt-3 sm:grid-cols-[1fr_1fr_2fr]">
          <Input inputMode="numeric" aria-label="Payment amount in rupees" placeholder="Amount (₹)" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
          <select aria-label="Payment method" value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)} className="h-9 rounded-lg border bg-background px-2.5 text-sm">
            <option value="upi">UPI</option>
            <option value="bank">Bank transfer</option>
            <option value="cash">Cash</option>
            <option value="card">Card</option>
          </select>
          <Input aria-label="Payment note" placeholder="Payment note (optional)" value={payNote} onChange={(e) => setPayNote(e.target.value)} />
          {canConfirm && (
            <label className="flex items-center gap-2 text-sm sm:col-span-3">
              <input type="checkbox" checked={confirmWithPayment} onChange={(e) => setConfirmWithPayment(e.target.checked)} />
              {request.departureId ? "Confirm booking and reserve seats when recording this payment" : "Confirm booking when recording this payment"}
            </label>
          )}
          <Button type="submit" size="sm" disabled={busy} className="justify-self-start sm:col-span-3">
            <Plus className="size-4" /> {paying ? "Recording…" : canConfirm && confirmWithPayment ? "Record payment and confirm" : "Record payment"}
          </Button>
        </form>
      </section>

      {/* Section 2: Main Status + Confirmed Profile Details Form */}
      <form onSubmit={handleSaveAll} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-extrabold">Trip details</h3>
            <p className="text-sm text-muted-foreground">Optional. Add hotels and transport as soon as they are ready.</p>
          </div>
          <label className="flex items-center gap-3 rounded-xl border px-3 py-2 text-sm font-semibold">
            Show details in customer profile
            <Switch checked={details.publishedToProfile} onCheckedChange={(v) => setDetails((c) => ({ ...c, publishedToProfile: v }))} />
          </label>
        </div>

        <label className="block space-y-1">
          <span className="text-sm font-semibold">Message for the customer</span>
          <Textarea rows={2} placeholder="Booking confirmed! Here are your final hotel, pickup, and itinerary details." value={details.welcomeNote} onChange={(e) => setDetails((c) => ({ ...c, welcomeNote: e.target.value }))} />
        </label>

        {/* Hotels */}
        <div className="rounded-2xl border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold uppercase text-brand">Confirmed Hotels ({details.hotels.length})</p>
            <Button type="button" size="sm" variant="outline" onClick={() => setDetails((c) => ({ ...c, hotels: [...c.hotels, { name: "", city: "", checkIn: "", checkOut: "", roomType: "", confirmationNo: "", mapUrl: "" }] }))}>
              <Plus className="size-3.5" /> Add hotel
            </Button>
          </div>
          {details.hotels.map((h, i) => (
            <div key={i} className="grid gap-2 rounded-xl bg-muted/40 p-3 sm:grid-cols-2">
              <Input placeholder="Hotel name" value={h.name} onChange={(e) => setDetails((c) => ({ ...c, hotels: c.hotels.map((x, idx) => idx === i ? { ...x, name: e.target.value } : x) }))} />
              <Input placeholder="City / Location" value={h.city} onChange={(e) => setDetails((c) => ({ ...c, hotels: c.hotels.map((x, idx) => idx === i ? { ...x, city: e.target.value } : x) }))} />
              <Input placeholder="Check-in (e.g. 14 Dec, 12 PM)" value={h.checkIn} onChange={(e) => setDetails((c) => ({ ...c, hotels: c.hotels.map((x, idx) => idx === i ? { ...x, checkIn: e.target.value } : x) }))} />
              <Input placeholder="Check-out (e.g. 16 Dec, 11 AM)" value={h.checkOut} onChange={(e) => setDetails((c) => ({ ...c, hotels: c.hotels.map((x, idx) => idx === i ? { ...x, checkOut: e.target.value } : x) }))} />
              <Input placeholder="Room type (e.g. Deluxe Double)" value={h.roomType} onChange={(e) => setDetails((c) => ({ ...c, hotels: c.hotels.map((x, idx) => idx === i ? { ...x, roomType: e.target.value } : x) }))} />
              <Input placeholder="Confirmation ID (optional)" value={h.confirmationNo ?? ""} onChange={(e) => setDetails((c) => ({ ...c, hotels: c.hotels.map((x, idx) => idx === i ? { ...x, confirmationNo: e.target.value } : x) }))} />
              <Input className="sm:col-span-2" placeholder="Google Maps URL (optional)" value={h.mapUrl ?? ""} onChange={(e) => setDetails((c) => ({ ...c, hotels: c.hotels.map((x, idx) => idx === i ? { ...x, mapUrl: e.target.value } : x) }))} />
              <button type="button" onClick={() => setDetails((c) => ({ ...c, hotels: c.hotels.filter((_, idx) => idx !== i) }))} className="text-left text-xs font-bold text-destructive hover:underline">Remove hotel</button>
            </div>
          ))}
        </div>

        {/* Transport & Pickup */}
        <div className="rounded-2xl border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold uppercase text-brand">Transport, Flights &amp; Pickup ({details.transport.length})</p>
            <Button type="button" size="sm" variant="outline" onClick={() => setDetails((c) => ({ ...c, transport: [...c.transport, { mode: "", pickupPoint: "", reportingTime: "", details: "", flightOrTrainNo: "" }] }))}>
              <Plus className="size-3.5" /> Add transport
            </Button>
          </div>
          {details.transport.map((t, i) => (
            <div key={i} className="grid gap-2 rounded-xl bg-muted/40 p-3 sm:grid-cols-2">
              <Input placeholder="Mode (Flight / Bus / Cab)" value={t.mode} onChange={(e) => setDetails((c) => ({ ...c, transport: c.transport.map((x, idx) => idx === i ? { ...x, mode: e.target.value } : x) }))} />
              <Input placeholder="Flight / Vehicle No." value={t.flightOrTrainNo ?? ""} onChange={(e) => setDetails((c) => ({ ...c, transport: c.transport.map((x, idx) => idx === i ? { ...x, flightOrTrainNo: e.target.value } : x) }))} />
              <Input placeholder="Pickup / Departure Point" value={t.pickupPoint} onChange={(e) => setDetails((c) => ({ ...c, transport: c.transport.map((x, idx) => idx === i ? { ...x, pickupPoint: e.target.value } : x) }))} />
              <Input placeholder="Reporting Time" value={t.reportingTime} onChange={(e) => setDetails((c) => ({ ...c, transport: c.transport.map((x, idx) => idx === i ? { ...x, reportingTime: e.target.value } : x) }))} />
              <Textarea className="sm:col-span-2" rows={2} placeholder="Driver / boarding notes…" value={t.details} onChange={(e) => setDetails((c) => ({ ...c, transport: c.transport.map((x, idx) => idx === i ? { ...x, details: e.target.value } : x) }))} />
              <button type="button" onClick={() => setDetails((c) => ({ ...c, transport: c.transport.filter((_, idx) => idx !== i) }))} className="text-left text-xs font-bold text-destructive hover:underline">Remove transport</button>
            </div>
          ))}
        </div>

        <details className="space-y-4 rounded-2xl border p-4">
          <summary className="cursor-pointer font-semibold">More optional details</summary>
          {/* Coordinator */}
          <div className="rounded-2xl border p-4 space-y-2.5">
            <p className="text-xs font-extrabold uppercase text-brand">Trip Coordinator / Guide Contact</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input placeholder="Coordinator name" value={details.coordinator.name} onChange={(e) => setDetails((c) => ({ ...c, coordinator: { ...c.coordinator, name: e.target.value } }))} />
              <Input placeholder="Role (e.g. Trip Captain)" value={details.coordinator.role ?? ""} onChange={(e) => setDetails((c) => ({ ...c, coordinator: { ...c.coordinator, role: e.target.value } }))} />
              <IndiaPhoneInput
                className="h-9"
                placeholder="Coordinator phone"
                value={details.coordinator.phone}
                onChange={(val) => setDetails((c) => ({ ...c, coordinator: { ...c.coordinator, phone: val } }))}
              />
              <IndiaPhoneInput
                className="h-9"
                placeholder="Coordinator WhatsApp"
                value={details.coordinator.whatsapp}
                onChange={(val) => setDetails((c) => ({ ...c, coordinator: { ...c.coordinator, whatsapp: val } }))}
              />
            </div>
          </div>

          {/* Final Itinerary */}
          <div className="rounded-2xl border p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold uppercase text-brand">Confirmed Itinerary ({details.finalItinerary.length} days)</p>
              <div className="flex gap-1.5">
                {pkg && (
                  <Button type="button" size="sm" variant="secondary" onClick={autofillItinerary}>
                    <Sparkles className="size-3.5" /> Auto-fill
                  </Button>
                )}
                <Button type="button" size="sm" variant="outline" onClick={() => setDetails((c) => ({ ...c, finalItinerary: [...c.finalItinerary, { day: c.finalItinerary.length + 1, title: "", description: "", meals: "", overnight: "" }] }))}>
                  <Plus className="size-3.5" /> Add day
                </Button>
              </div>
            </div>
            {details.finalItinerary.map((d, i) => (
              <div key={i} className="grid gap-2 rounded-xl bg-muted/40 p-3 sm:grid-cols-2">
                <Input className="sm:col-span-2" placeholder={`Day ${i + 1} title`} value={d.title} onChange={(e) => setDetails((c) => ({ ...c, finalItinerary: c.finalItinerary.map((x, idx) => idx === i ? { ...x, title: e.target.value } : x) }))} />
                <Textarea className="sm:col-span-2" rows={2} placeholder="Day schedule & timings…" value={d.description} onChange={(e) => setDetails((c) => ({ ...c, finalItinerary: c.finalItinerary.map((x, idx) => idx === i ? { ...x, description: e.target.value } : x) }))} />
                <Input placeholder="Meals (e.g. Breakfast & Dinner)" value={d.meals ?? ""} onChange={(e) => setDetails((c) => ({ ...c, finalItinerary: c.finalItinerary.map((x, idx) => idx === i ? { ...x, meals: e.target.value } : x) }))} />
                <Input placeholder="Overnight stay" value={d.overnight ?? ""} onChange={(e) => setDetails((c) => ({ ...c, finalItinerary: c.finalItinerary.map((x, idx) => idx === i ? { ...x, overnight: e.target.value } : x) }))} />
                <button type="button" onClick={() => setDetails((c) => ({ ...c, finalItinerary: c.finalItinerary.filter((_, idx) => idx !== i) }))} className="text-left text-xs font-bold text-destructive hover:underline">Remove day</button>
              </div>
            ))}
          </div>

          {/* Vouchers / Links */}
          <div className="rounded-2xl border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold uppercase text-brand">Vouchers &amp; Document Links ({details.vouchers.length})</p>
              <Button type="button" size="sm" variant="outline" onClick={() => setDetails((c) => ({ ...c, vouchers: [...c.vouchers, { label: "", url: "", category: "ticket" }] }))}>
                <Plus className="size-3.5" /> Add link
              </Button>
            </div>
            {details.vouchers.map((v, i) => (
              <div key={i} className="grid gap-2 rounded-xl bg-muted/40 p-3 sm:grid-cols-2">
                <Input placeholder="Label (e.g. Hotel Voucher PDF)" value={v.label} onChange={(e) => setDetails((c) => ({ ...c, vouchers: c.vouchers.map((x, idx) => idx === i ? { ...x, label: e.target.value } : x) }))} />
                <select value={v.category} onChange={(e) => setDetails((c) => ({ ...c, vouchers: c.vouchers.map((x, idx) => idx === i ? { ...x, category: e.target.value as typeof v.category } : x) }))} className="h-9 rounded-lg border bg-background px-2.5 text-sm">
                  <option value="ticket">Ticket</option>
                  <option value="hotel">Hotel</option>
                  <option value="itinerary">Itinerary</option>
                  <option value="invoice">Invoice</option>
                  <option value="other">Other</option>
                </select>
                <Input className="sm:col-span-2" placeholder="https://drive.google.com/..." value={v.url} onChange={(e) => setDetails((c) => ({ ...c, vouchers: c.vouchers.map((x, idx) => idx === i ? { ...x, url: e.target.value } : x) }))} />
                <button type="button" onClick={() => setDetails((c) => ({ ...c, vouchers: c.vouchers.filter((_, idx) => idx !== i) }))} className="text-left text-xs font-bold text-destructive hover:underline">Remove link</button>
              </div>
            ))}
          </div>

          {/* Rules & Packing */}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1">
              <span className="text-xs font-bold uppercase text-muted-foreground">Important instructions (1 per line)</span>
              <Textarea rows={4} value={rulesText} onChange={(e) => setRulesText(e.target.value)} placeholder="Report 30 mins early&#10;Carry original Aadhaar" />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-bold uppercase text-muted-foreground">Packing checklist (1 per line)</span>
              <Textarea rows={4} value={packingText} onChange={(e) => setPackingText(e.target.value)} placeholder="Photo ID&#10;Warm jacket&#10;Power bank" />
            </label>
          </div>

        </details>

        {/* Private internal notes */}
        <label className="block space-y-1">
          <span className="text-xs font-bold uppercase text-muted-foreground">Internal staff notes (private — not shown to customer)</span>
          <Textarea rows={2} value={internalNotes} onChange={(e) => setInternalNotes(e.target.value)} placeholder="Supplier quote, room block notes, follow-up reminder…" />
        </label>

        <label className="flex items-center gap-2 rounded-xl border bg-secondary/40 px-3 py-2.5 text-xs font-semibold">
          <input type="checkbox" checked={notifyCustomer} onChange={(e) => setNotifyCustomer(e.target.checked)} />
          <Send className="size-3.5 text-brand" /> Send update email to customer ({contact.email || "no email"}) when saving
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy}>{saving ? "Saving…" : "Save changes"}</Button>
        </div>
      </form>
    </div>
  );
}
