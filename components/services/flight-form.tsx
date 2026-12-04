"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CheckCircle2, ChevronDown, Loader2, Mail, MessageCircle, Plane } from "lucide-react";
import SplitFlapText from "@/components/kokonutui/split-flap-text";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { COMPANY, whatsappLink } from "@/lib/site";
import { cn } from "@/lib/utils";
import "./service-wizard.css";

type TripType = "one-way" | "round-trip" | "multi-city" | "group";
type Cabin = "Economy" | "Premium Economy" | "Business";
type Result = { reference: string; summary: string };

const stepMeta = [
  { title: "Route & trip type", description: "Where are you flying from and to?", action: "Continue to dates" },
  { title: "Dates & travellers", description: "Pick your travel window, passenger count, and cabin.", action: "Continue to contact" },
  { title: "Contact details", description: "Where should we send live airline options and fares?", action: "Request flight options" },
];

const popularRoutes = [
  { from: "Chennai (MAA)", to: "Dubai (DXB)", code: "MAA - DXB" },
  { from: "Chennai (MAA)", to: "Bangkok (BKK)", code: "MAA - BKK" },
  { from: "Chennai (MAA)", to: "Singapore (SIN)", code: "MAA - SIN" },
  { from: "Chennai (MAA)", to: "New Delhi (DEL)", code: "MAA - DEL" },
];

function shortCode(city: string, fallback: string) {
  const m = /\(([A-Za-z]{3})\)/.exec(city);
  if (m) return m[1].toUpperCase();
  const clean = city.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase();
  return clean.length === 3 ? clean : fallback;
}

const headingCls = "scroll-mt-36 font-display text-[clamp(2rem,3.8vw,3.15rem)] leading-none font-extrabold tracking-tight";

export function FlightForm() {
  const [step, setStep] = useState(0);
  const [tripType, setTripType] = useState<TripType>("round-trip");
  const [fromCity, setFromCity] = useState("Chennai (MAA)");
  const [toCity, setToCity] = useState("");
  const [departDate, setDepartDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [passengers, setPassengers] = useState("2");
  const [cabin, setCabin] = useState<Cabin>("Economy");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Result | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (step > 0 || done) headingRef.current?.focus();
  }, [step, done]);

  const routeBoard = `${shortCode(fromCity, "MAA")} - ${shortCode(toCity, "FLY")}`;

  function validateStep(idx: number) {
    setError("");
    if (idx === 0) {
      if (!fromCity.trim()) return "Enter your departure city or airport.";
      if (!toCity.trim()) return "Enter your destination city or airport.";
    }
    if (idx === 1) {
      if (!departDate) return "Choose your departure date.";
      const n = Number(passengers);
      if (!Number.isFinite(n) || n < 1 || n > 200) return "Enter a valid number of passengers (1–200).";
    }
    if (idx === 2) {
      if (!name.trim()) return "Enter your full name.";
      if (!phone.trim() || phone.replace(/\D/g, "").length < 7) return "Enter a valid phone or WhatsApp number.";
    }
    return "";
  }

  function next() {
    const issue = validateStep(step);
    if (issue) return setError(issue);
    setStep((s) => Math.min(stepMeta.length - 1, s + 1));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (step < stepMeta.length - 1) return next();

    const issue = validateStep(2);
    if (issue) return setError(issue);

    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "flight",
          tripType,
          fromCity: fromCity.trim(),
          toCity: toCity.trim(),
          departDate,
          returnDate: tripType === "one-way" ? "" : returnDate,
          passengers: Number(passengers),
          cabin,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          notes: notes.trim(),
        }),
      });
      const data = (await res.json().catch(() => null)) as { reference?: string; summary?: string; error?: string } | null;
      if (!res.ok || !data?.reference || !data.summary) {
        setError(data?.error || "Could not submit your flight enquiry. Please try again.");
        return;
      }
      setDone({ reference: data.reference, summary: data.summary });
    } catch {
      setError("Could not reach the flight desk right now. Please try again or reach us on WhatsApp.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      id="flight-enquiry"
      aria-labelledby="flight-desk-heading"
      className="srv-anchor srv-wizard-layout rounded-3xl border bg-card shadow-sm"
      style={{ "--srv-hero-img": 'url("/media/dubai.webp")' } as CSSProperties}
    >
      <header className="srv-hero">
        <p className="flex items-center gap-2 text-[11px] font-extrabold tracking-[.15em] text-blue-100 uppercase">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-sun" /> Flight Desk · Domestic &amp; Intl
        </p>
        <h1 id="flight-desk-heading" className="mt-3 max-w-[14ch] font-display text-[clamp(2.3rem,4.3vw,3.75rem)] leading-none font-extrabold tracking-[-.045em]">
          Live airfares, arranged for you
        </h1>
        <p className="mt-3 max-w-[34ch] text-sm leading-relaxed text-blue-50">
          One-way, round-trip, multi-city, family, and group flight bookings coordinated by our Puducherry desk.
        </p>

        {/* KokonutUI SplitFlap live route indicator */}
        <div className="mt-5 inline-flex items-center gap-2.5 rounded-xl border border-white/20 bg-slate-950/55 px-3.5 py-2 backdrop-blur-sm">
          <Plane aria-hidden="true" className="size-4 text-sun" />
          <SplitFlapText
            text={routeBoard}
            length={9}
            className="gap-[0.06em] text-xs font-bold tracking-normal sm:text-sm"
            tileClassName="bg-white/15 text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.16)]"
          />
        </div>

        <ol className="srv-progress" aria-label="Flight enquiry progress">
          {stepMeta.map(({ title }, index) => {
            const completed = Boolean(done) || index < step;
            return (
              <li key={title} aria-current={!done && step === index ? "step" : undefined}>
                <span className="srv-progress-num" aria-hidden="true">
                  {completed ? <Check className="size-4" /> : index + 1}
                </span>
                {title}
                {completed && <span className="sr-only">completed</span>}
              </li>
            );
          })}
        </ol>

        <a
          href={`mailto:${COMPANY.emails.sales}`}
          className="mt-auto inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-bold text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sun"
        >
          <Mail aria-hidden="true" className="size-4" /> Email the flight desk <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </a>
      </header>

      <div className="srv-form-panel">
        {done ? (
          <div>
            <CheckCircle2 aria-hidden="true" className="size-10 text-emerald-700 dark:text-emerald-400" />
            <p className="mt-4 mb-2 font-mono text-xs font-bold tracking-wider text-brand uppercase">Flight Ref · {done.reference}</p>
            <h2 ref={headingRef} tabIndex={-1} className={headingCls}>Flight enquiry received</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Our travel desk is checking live fares for <strong>{done.summary}</strong> and will reply with airline options and timings.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href={whatsappLink(`Hi Through Vacations! My flight enquiry ref is ${done.reference} (${done.summary}).`)}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "default", size: "lg" }), "min-h-12 rounded-lg")}
              >
                <MessageCircle aria-hidden="true" className="size-4" /> Fast-track on WhatsApp
              </a>
              <Button type="button" variant="outline" size="lg" className="min-h-12 rounded-lg" onClick={() => { setDone(null); setStep(0); }}>
                New flight enquiry
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate>
            <p aria-live="polite" className="inline-flex rounded-md bg-secondary px-2.5 py-1.5 text-xs font-extrabold text-secondary-foreground">
              Step {step + 1} of {stepMeta.length}
            </p>

            <h2 ref={headingRef} tabIndex={-1} className={cn(headingCls, "mt-4")}>{stepMeta[step].title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{stepMeta[step].description}</p>

            {step === 0 && (
              <div className="mt-7 space-y-6">
                <div>
                  <Label className="mb-2.5 block font-bold">Trip type</Label>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="radiogroup" aria-label="Trip type">
                    {(["round-trip", "one-way", "multi-city", "group"] as TripType[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        role="radio"
                        aria-checked={tripType === t}
                        onClick={() => setTripType(t)}
                        className={cn(
                          "min-h-11 rounded-xl border px-3 text-xs font-extrabold tracking-wide uppercase transition",
                          tripType === t ? "border-primary bg-primary text-primary-foreground shadow-sm" : "bg-background hover:border-primary/50 hover:bg-muted/50",
                        )}
                      >
                        {t.replace("-", " ")}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label htmlFor="fl-from" className="font-bold">From (city or airport)</Label>
                    <Input id="fl-from" className="srv-control h-12 px-3.5" value={fromCity} onChange={(e) => setFromCity(e.target.value)} placeholder="e.g. Chennai (MAA)" required />
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="fl-to" className="font-bold">To (city or airport)</Label>
                    <Input id="fl-to" className="srv-control h-12 px-3.5" value={toCity} onChange={(e) => setToCity(e.target.value)} placeholder="e.g. Dubai (DXB) or Bangkok (BKK)" required />
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-muted-foreground">Popular routes from Chennai</p>
                  <div className="flex flex-wrap gap-2">
                    {popularRoutes.map((r) => (
                      <button
                        key={r.code}
                        type="button"
                        onClick={() => { setFromCity(r.from); setToCity(r.to); }}
                        className="rounded-full border bg-background px-3 py-1.5 text-xs font-bold transition hover:border-primary hover:text-brand"
                      >
                        {r.code}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="mt-7 grid gap-x-5 gap-y-6 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="fl-dep" className="font-bold">Departure date</Label>
                  <Input id="fl-dep" type="date" className="srv-control h-12 px-3.5" value={departDate} onChange={(e) => setDepartDate(e.target.value)} required />
                </div>
                {tripType !== "one-way" && (
                  <div className="grid gap-2">
                    <Label htmlFor="fl-ret" className="flex items-center gap-2 font-bold">
                      Return date <span className="text-xs font-medium text-muted-foreground">Optional</span>
                    </Label>
                    <Input id="fl-ret" type="date" className="srv-control h-12 px-3.5" value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
                  </div>
                )}
                <div className="grid gap-2">
                  <Label htmlFor="fl-pax" className="font-bold">Total passengers</Label>
                  <Input id="fl-pax" type="number" min={1} max={200} className="srv-control h-12 px-3.5" value={passengers} onChange={(e) => setPassengers(e.target.value)} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="fl-cab" className="font-bold">Cabin class</Label>
                  <div className="relative">
                    <select
                      id="fl-cab"
                      value={cabin}
                      onChange={(e) => setCabin(e.target.value as Cabin)}
                      className="srv-control w-full appearance-none rounded-lg border bg-background py-2 pr-9 pl-3.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <option value="Economy">Economy</option>
                      <option value="Premium Economy">Premium Economy</option>
                      <option value="Business">Business</option>
                    </select>
                    <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="mt-7 grid gap-x-5 gap-y-5 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="fl-name" className="font-bold">Your full name</Label>
                  <Input id="fl-name" autoComplete="name" className="srv-control h-12 px-3.5" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="fl-phone" className="font-bold">Phone or WhatsApp</Label>
                  <Input id="fl-phone" type="tel" autoComplete="tel" className="srv-control h-12 px-3.5" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91" required />
                </div>
                <div className="grid gap-2 sm:col-span-2">
                  <Label htmlFor="fl-email" className="flex items-center gap-2 font-bold">
                    Email address <span className="text-xs font-medium text-muted-foreground">Optional</span>
                  </Label>
                  <Input id="fl-email" type="email" autoComplete="email" className="srv-control h-12 px-3.5" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                </div>
                <div className="grid gap-2 sm:col-span-2">
                  <Label htmlFor="fl-notes" className="flex items-center gap-2 font-bold">
                    Flight notes <span className="text-xs font-medium text-muted-foreground">Optional</span>
                  </Label>
                  <Textarea id="fl-notes" rows={3} className="srv-control min-h-24 px-3.5 py-2.5" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Direct flights only, flexible dates, multi-city stops, or extra baggage needs..." />
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="mt-5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-foreground">
                {error}
              </p>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {step > 0 && (
                <Button type="button" variant="outline" size="lg" className="min-h-12 rounded-lg px-5" disabled={busy} onClick={() => { setError(""); setStep((s) => s - 1); }}>
                  <ArrowLeft aria-hidden="true" className="size-4" /> Back
                </Button>
              )}
              <Button type="submit" size="lg" className="min-h-12 rounded-lg px-6" disabled={busy}>
                {busy ? "Sending enquiry…" : stepMeta[step].action}
                {busy ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : <ArrowRight aria-hidden="true" className="size-4" />}
              </Button>
            </div>

            <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
              All flight fares are subject to live airline availability, fare rules, and applicable airline conditions.
            </p>
          </form>
        )}
      </div>
    </section>
  );
}
