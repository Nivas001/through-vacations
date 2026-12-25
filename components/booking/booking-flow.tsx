"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, CheckCircle2, Copy, Lock, MessageCircle, Ticket } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { IndiaPhoneInput } from "@/components/ui/india-phone-input";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Counter } from "@/components/packages/booking-widget";
import { ExternalButton, LinkButton } from "@/components/brand/link-button";
import { INDIA_PHONE_ERROR, isValidIndianMobile, toCanonicalIndianPhone } from "@/lib/phone";
import { emailSchema } from "@/lib/validation";
import { addOnOptions, isTooSoon } from "@/lib/pricing";
import { shownPrice } from "@/lib/data/packages";
import type { LiveDeparture } from "@/lib/data/live";
import { postTravel, travelApi } from "@/lib/travel/client";
import { indiaDate, type UserProfileInfo } from "@/lib/travel/types";
import { formatINR, whatsappLink } from "@/lib/site";
import type { AddOn, Booking, TravelPackage, TravellerType } from "@/lib/types";
import { cn } from "@/lib/utils";

const TRAVELLER_TYPES: TravellerType[] = ["Solo", "Couples", "Family", "Group"];
const typesFor = (departure?: LiveDeparture) => (departure?.travellerTypes?.length ? departure.travellerTypes : TRAVELLER_TYPES);

type Draft = {
  date: string;
  travellerType: TravellerType;
  adults: number;
  children: number;
  rooms: number;
  addOns: AddOn[];
};

export function BookingFlow({ pkg, initial, departure }: {
  pkg: TravelPackage;
  initial: Partial<Draft> & { departureId?: string; modeId?: string; nights?: number; tier?: string; optionId?: string };
  departure?: LiveDeparture;
}) {
  const { data: session, isPending: authPending } = useSession();
  const user = session?.user;

  const matchedMode = pkg.modes?.find((m) => m.id === initial.modeId) ?? (initial.modeId ? pkg.modes?.[0] : undefined);
  const matchedPlan = matchedMode
    ? (initial.tier ? matchedMode.plans.find((p) => p.tabLabel === initial.tier) : undefined)
      ?? matchedMode.plans.find((p) => p.nights === initial.nights)
      ?? matchedMode.plans[0]
    : undefined;
  const matchedPlanDisplay = matchedPlan
    ? matchedPlan.tabLabel
      ? `${matchedPlan.tabLabel} · ${matchedPlan.durationLabel}`
      : matchedPlan.durationLabel
    : undefined;
  const matchedOption = matchedPlan?.itinerary
    .flatMap((day) => day.options ?? [])
    .find((o) => o.id === initial.optionId);

  const [d, setD] = useState<Draft>({
    date: departure?.startDate ?? initial.date ?? "",
    travellerType: [initial.travellerType, pkg.styles.includes("Couples") ? "Couples" as const : "Family" as const].find((t) => t && typesFor(departure).includes(t)) ?? typesFor(departure)[0],
    adults: departure ? Math.min(initial.adults ?? 2, Math.max(1, departure.seatsLeft)) : (initial.adults ?? 2),
    children: initial.children ?? 0,
    rooms: Math.max(1, Math.ceil((initial.adults ?? 2) / 2)),
    addOns: [],
  });
  const [nameInput, setNameInput] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ date?: string; name?: string; email?: string; phone?: string; city?: string }>({});
  const [submitError, setSubmitError] = useState("");
  const [done, setDone] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const requestKey = useRef<string | null>(null);

  const name = nameInput ?? user?.name ?? "";
  const email = emailInput ?? user?.email ?? "";
  const clearFieldError = (key: keyof typeof fieldErrors) =>
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  useEffect(() => {
    if (!user) return;
    let active = true;
    travelApi<UserProfileInfo>("profile")
      .then((p) => {
        if (!active) return;
        if (p?.phone) setPhone((cur) => cur || p.phone);
        if (p?.city) setCity((cur) => cur || p.city);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [user]);

  const rate = departure ? departure.price : matchedPlan ? matchedPlan.pricePerPerson : shownPrice(pkg, indiaDate());
  const total = rate === null ? null : rate * (d.adults + d.children);
  const full = departure && (departure.status === "full" || departure.seatsLeft === 0);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const toggleAddOn = (id: AddOn) => set("addOns", d.addOns.includes(id) ? d.addOns.filter((a) => a !== id) : [...d.addOns, id]);

  function pickType(t: TravellerType) {
    if (t === "Solo") setD((x) => ({ ...x, travellerType: t, adults: 1, children: 0, rooms: 1 }));
    else if (t === "Couples") setD((x) => ({ ...x, travellerType: t, adults: 2, children: 0, rooms: 1 }));
    else set("travellerType", t);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError("");
    const nextErrors: typeof fieldErrors = {};
    if (!departure && (!d.date || isTooSoon(d.date))) {
      nextErrors.date = "Choose a preferred start date at least 3 days from today.";
    }
    if (name.trim().length < 2) nextErrors.name = "Enter your full name (at least 2 characters).";
    if (!emailSchema.safeParse(email.trim()).success) nextErrors.email = "Enter a valid email address.";
    if (!isValidIndianMobile(phone)) nextErrors.phone = INDIA_PHONE_ERROR;
    if (city.trim().length < 2) nextErrors.city = "Enter your departure city.";

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setSubmitError("Please fix the highlighted fields below.");
      return;
    }
    setFieldErrors({});
    if (departure && d.adults + d.children > departure.seatsLeft) {
      setSubmitError("Your party is larger than the remaining available seats.");
      return;
    }

    setBusy(true);
    requestKey.current ??= crypto.randomUUID();
    try {
      const booking = await postTravel<Booking>("booking", {
        requestKey: requestKey.current,
        packageSlug: pkg.slug,
        departureId: departure?.id,
        startDate: d.date,
        adults: d.adults,
        children: d.children,
        rooms: d.rooms,
        addOns: d.addOns,
        travellerType: d.travellerType,
        rulesAccepted: Boolean(departure),
        ...(matchedMode ? { selectedMode: matchedMode.label } : {}),
        ...(matchedPlanDisplay ? { selectedDuration: matchedPlanDisplay } : {}),
        ...(matchedOption ? { selectedOption: matchedOption.label } : {}),
        notes: notes.trim(),
        lead: {
          name: name.trim(),
          email: email.trim(),
          phone: toCanonicalIndianPhone(phone),
          city: city.trim(),
          country: "India",
        },
      });
      setDone(booking);
      toast.success("Seat request received! Continue on WhatsApp to finalize.");
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : "We couldn't send your request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) return <Confirmation booking={done} pkg={pkg} />;

  if (full) {
    return (
      <div className="rounded-3xl border bg-card p-8">
        <h2 className="text-3xl font-extrabold">This departure is full</h2>
        <LinkButton href="/upcoming" className="mt-5">See other dates</LinkButton>
      </div>
    );
  }

  const returnQuery = new URLSearchParams({
    type: d.travellerType,
    adults: String(d.adults),
    children: String(d.children),
    ...(d.date ? { date: d.date } : {}),
    ...(departure ? { departure: departure.id } : {}),
    ...(initial.modeId ? { mode: initial.modeId } : {}),
    ...(initial.nights ? { nights: String(initial.nights) } : {}),
    ...(initial.tier ? { tier: initial.tier } : {}),
    ...(initial.optionId ? { option: initial.optionId } : {}),
  });
  const redirectTarget = `/book/${pkg.slug}?${returnQuery.toString()}`;

  return (
    <div className="grid grid-cols-1 gap-5 lg:gap-10 pb-16 max-lg:[&_input]:text-base max-lg:[&_select]:text-base lg:grid-cols-[minmax(0,1fr)_360px]">
      <div>
        {!authPending && !user ? (
          <section className="rounded-3xl border bg-card p-7 sm:p-10">
            <span className="grid size-12 place-items-center rounded-2xl bg-sun text-sun-foreground"><Lock className="size-6" /></span>
            <h2 className="mt-5 font-display text-3xl font-extrabold sm:text-4xl">Login to book your seats</h2>
            <p className="mt-2 text-sm text-muted-foreground lg:hidden">
              Reserve your seats here. We’ll confirm the details and payment on WhatsApp.
            </p>
            <p className="mt-2 max-w-lg text-muted-foreground max-lg:hidden">
              Sign in or create a quick account to reserve seats for <strong>{pkg.title}</strong>. Once we confirm details and payment on WhatsApp, your full itinerary, hotels, receipts, and vouchers will appear live in your Profile.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <LinkButton href={`/sign-in?redirect_url=${encodeURIComponent(redirectTarget)}`} variant="sun" size="lg" className="h-12 px-7">
                Login to continue <ArrowRight />
              </LinkButton>
              <LinkButton href={`/sign-up?redirect_url=${encodeURIComponent(redirectTarget)}`} variant="outline" size="lg" className="h-12 border-2 px-6">
                Create account
              </LinkButton>
            </div>
          </section>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-8 rounded-3xl border bg-card p-6 sm:p-8">
            <div>
              <p className="font-mono text-xs font-extrabold tracking-[0.18em] text-brand uppercase">Quick Seat Booking</p>
              <h2 className="mt-1 font-display text-3xl font-extrabold">Share a few details</h2>
              <p className="mt-1 text-sm text-muted-foreground">No online payment is taken here. After booking, we continue on WhatsApp / call / email to customize and confirm everything.</p>
              {matchedMode && matchedPlan && (
                <div className="mt-4 rounded-2xl border border-brand/25 bg-secondary/60 px-4 py-3 text-xs">
                  <p className="font-mono text-[0.62rem] font-extrabold tracking-[0.16em] text-brand uppercase">Selected Package Variant</p>
                  <p className="mt-0.5 text-sm font-bold text-foreground">
                    {matchedMode.label} · {matchedPlanDisplay}
                    {matchedOption ? ` · ${matchedOption.label}` : ""}
                  </p>
                  <p className="mt-0.5 text-muted-foreground tabular-nums">
                    Starting rate: <strong>{formatINR(matchedPlan.pricePerPerson)}/person</strong> ({matchedPlan.priceBasis})
                  </p>
                </div>
              )}
            </div>

            {/* Traveller Type */}
            <div>
              <p className="mb-2.5 text-sm font-bold">Who is travelling?</p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {typesFor(departure).map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={d.travellerType === t}
                    onClick={() => pickType(t)}
                    className={cn(
                      "h-11 rounded-xl border-2 text-sm font-bold transition",
                      d.travellerType === t ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50",
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Date & Counts */}
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="block text-sm font-bold">Preferred start date *</span>
                <input
                  type="date"
                  required
                  disabled={Boolean(departure)}
                  value={d.date}
                  onChange={(e) => { set("date", e.target.value); clearFieldError("date"); }}
                  aria-invalid={Boolean(fieldErrors.date)}
                  className={cn(
                    "h-11 w-full rounded-xl border bg-background px-3.5 text-sm disabled:opacity-60",
                    fieldErrors.date && "border-destructive ring-2 ring-destructive/20",
                  )}
                />
                {fieldErrors.date ? (
                  <span role="alert" className="block text-xs font-medium text-destructive">{fieldErrors.date}</span>
                ) : (
                  <span className="block text-xs text-muted-foreground">{pkg.durationLabel}</span>
                )}
              </label>
              <div className="grid gap-2.5">
                <Counter label="Adults" sub="12+ years" value={d.adults} min={1} max={30} onChange={(n) => set("adults", n)} />
                <Counter label="Children" sub="Under 12" value={d.children} min={0} max={20} onChange={(n) => set("children", n)} />
                <Counter label="Rooms" sub="Needed" value={d.rooms} min={1} max={15} onChange={(n) => set("rooms", n)} />
              </div>
            </div>

            {/* Optional add-ons */}
            <div>
              <p className="mb-2.5 text-sm font-bold">Optional add-ons (quoted on WhatsApp)</p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {addOnOptions.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    aria-pressed={d.addOns.includes(a.id)}
                    onClick={() => toggleAddOn(a.id)}
                    className={cn("flex items-start gap-3 rounded-2xl border p-3.5 text-left transition", d.addOns.includes(a.id) ? "border-primary bg-secondary" : "hover:border-primary/50")}
                  >
                    <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border", d.addOns.includes(a.id) && "border-primary bg-primary text-primary-foreground")}>
                      {d.addOns.includes(a.id) && <Check className="size-3.5" />}
                    </span>
                    <span>
                      <span className="block text-sm font-bold">{a.label}</span>
                      <span className="text-xs text-muted-foreground">{a.hint}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Contact Details */}
            <div className="grid gap-4 border-t pt-6 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="block text-sm font-medium">Full name *</span>
                <Input
                  required
                  value={name}
                  onChange={(e) => { setNameInput(e.target.value); clearFieldError("name"); }}
                  autoComplete="name"
                  aria-invalid={Boolean(fieldErrors.name)}
                  className={cn("h-11", fieldErrors.name && "border-destructive ring-2 ring-destructive/20")}
                />
                {fieldErrors.name && <span role="alert" className="block text-xs font-medium text-destructive">{fieldErrors.name}</span>}
              </label>
              <label className="block space-y-1.5">
                <span className="block text-sm font-medium">Email *</span>
                <Input
                  type="email"
                  required
                  readOnly={Boolean(user?.email)}
                  value={email}
                  onChange={(e) => { if (!user?.email) { setEmailInput(e.target.value); clearFieldError("email"); } }}
                  autoComplete="email"
                  aria-invalid={Boolean(fieldErrors.email)}
                  className={cn("h-11", user?.email && "bg-muted text-muted-foreground", fieldErrors.email && "border-destructive ring-2 ring-destructive/20")}
                />
                {fieldErrors.email && <span role="alert" className="block text-xs font-medium text-destructive">{fieldErrors.email}</span>}
              </label>
              <div className="space-y-1.5">
                <span className="block text-sm font-medium">WhatsApp / Mobile *</span>
                <IndiaPhoneInput
                  required
                  value={phone}
                  onChange={(val) => { setPhone(val); clearFieldError("phone"); }}
                  error={fieldErrors.phone}
                />
              </div>
              <label className="block space-y-1.5">
                <span className="block text-sm font-medium">Departure city *</span>
                <Input
                  required
                  placeholder="Puducherry, Chennai, Bengaluru…"
                  value={city}
                  onChange={(e) => { setCity(e.target.value); clearFieldError("city"); }}
                  autoComplete="address-level2"
                  aria-invalid={Boolean(fieldErrors.city)}
                  className={cn("h-11", fieldErrors.city && "border-destructive ring-2 ring-destructive/20")}
                />
                {fieldErrors.city && <span role="alert" className="block text-xs font-medium text-destructive">{fieldErrors.city}</span>}
              </label>
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="block text-sm font-medium">Special requests / couple or family notes (optional)</span>
                <Textarea rows={3} maxLength={1500} placeholder="Honeymoon room decor, vegetarian meals, senior citizen pace, hotel preference…" value={notes} onChange={(e) => setNotes(e.target.value)} />
              </label>
            </div>

            {submitError && <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm font-semibold text-destructive">{submitError}</p>}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-5">
              <p className="text-xs text-muted-foreground">Instant email confirmation + WhatsApp handoff.</p>
              <Button type="submit" size="lg" className="h-12 rounded-full px-8 text-base" disabled={busy || authPending}>
                {busy ? "Booking seats…" : <>Book seats now <ArrowRight /></>}
              </Button>
            </div>
          </form>
        )}
      </div>

      <Summary
        pkg={pkg}
        d={d}
        total={total}
        selectedLabel={matchedMode && matchedPlanDisplay ? `${matchedMode.shortLabel} · ${matchedPlanDisplay}` : undefined}
      />
    </div>
  );
}

function Summary({ pkg, d, total, selectedLabel }: { pkg: TravelPackage; d: Draft; total: number | null; selectedLabel?: string }) {
  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="ticket bg-primary p-6 text-primary-foreground">
        <p className="text-xs tracking-[0.2em] text-white/70 uppercase">{pkg.region === "India" ? "Domestic Tour" : "International Tour"}</p>
        <p className="mt-1 font-display text-3xl leading-tight font-extrabold">{pkg.title}</p>
        <p className="text-sm text-white/80">{selectedLabel ?? pkg.durationLabel}</p>
        <div className="my-5 border-t-2 border-dashed border-white/50" />
        <p className="text-sm font-bold text-sun">{d.travellerType} trip</p>
        <p className="mt-1 text-sm">{d.date ? new Date(`${d.date}T00:00:00`).toLocaleDateString("en-IN", { dateStyle: "medium" }) : "Date to be chosen"}</p>
        <p className="text-sm">{d.adults} adult{d.adults > 1 ? "s" : ""}{d.children ? ` + ${d.children} child${d.children > 1 ? "ren" : ""}` : ""} · {d.rooms} room{d.rooms > 1 ? "s" : ""}</p>
        <div className="my-5 border-t-2 border-dashed border-white/50" />
        {total ? (
          <>
            <p className="font-display text-4xl font-extrabold">{formatINR(total)}</p>
            <p className="mt-1 text-xs text-white/75">Indicative estimate. Final price &amp; schedule confirmed on WhatsApp.</p>
          </>
        ) : (
          <p className="text-sm text-white/85">Final price confirmed personally on WhatsApp.</p>
        )}
      </div>
    </aside>
  );
}

function Confirmation({ booking, pkg }: { booking: Booking; pkg: TravelPackage }) {
  const seats = booking.adults + booking.children;
  return (
    <div className="mx-auto mb-16 max-w-2xl rounded-3xl border bg-card p-8 text-center sm:p-12">
      <CheckCircle2 className="mx-auto size-14 text-emerald-500" />
      <h2 className="mt-5 font-display text-4xl font-extrabold sm:text-5xl">Seat request received!</h2>
      <p className="mx-auto mt-3 max-w-md text-muted-foreground">
        Thank you, {booking.lead.name.split(" ")[0]}. We&apos;ve sent a confirmation email and linked this booking to your Profile. Continue on WhatsApp to finalize your plan and payment.
      </p>
      <div className="mx-auto mt-7 inline-flex max-w-full items-center gap-3 rounded-2xl bg-secondary px-5 py-4">
        <div className="text-left">
          <p className="text-xs tracking-[0.18em] text-muted-foreground uppercase">Booking reference</p>
          <p className="break-all font-mono text-base font-extrabold text-secondary-foreground sm:text-xl">{booking.reference}</p>
        </div>
        <Button variant="ghost" size="icon" aria-label="Copy reference" onClick={() => { navigator.clipboard?.writeText(booking.reference); toast.success("Reference copied"); }}><Copy /></Button>
      </div>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ExternalButton
          href={whatsappLink(`Hi Through Vacations! My booking reference is ${booking.reference} for ${pkg.title} (${booking.startDate}, ${seats} traveller(s), ${booking.travellerType ?? "Standard"}). Let's discuss details & payment!`)}
          className="h-12 rounded-full bg-[#25D366] px-6 text-white hover:bg-[#1fb85a]"
        >
          <MessageCircle /> Continue on WhatsApp
        </ExternalButton>
        <LinkButton href="/profile" variant="outline" className="h-12 rounded-full border-2 px-6">
          <Ticket className="size-4" /> Track in My Profile
        </LinkButton>
      </div>
    </div>
  );
}
