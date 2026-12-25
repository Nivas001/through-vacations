"use client";
import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CircleAlert, CloudSun, Plane, Ticket, X } from "lucide-react";
import { IndiaPhoneInput } from "@/components/ui/india-phone-input";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { distanceKm, type Airport } from "@/lib/airports";
import { INDIA_PHONE_ERROR, isValidIndianMobile, toCanonicalIndianPhone } from "@/lib/phone";
import { postTravel } from "@/lib/travel/client";
import { haptic } from "@/lib/haptics";
import { geo } from "@/lib/mock/geo";
import { monthName } from "@/lib/site";
import { effort, effortLabel, packing, paperwork, season, shape, type Pace } from "@/lib/shaper";
import type { Booking, TravelPackage, TripPass } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BoardStep } from "./board-step";
import { cabinOf, SeatStep } from "./seat-step";
import { TicketStep } from "./ticket-step";

const paces: Pace[] = ["Relaxed", "Balanced", "Packed"];
const seasonStyle = {
  great: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300",
  shoulder: "bg-sun/50 text-amber-900 dark:text-sun",
  off: "bg-rose-500/15 text-rose-800 dark:text-rose-300",
} as const;
const seasonLabel = { great: "Great season", shoulder: "Shoulder season", off: "Off-season" } as const;

const STEPS = ["Board", "Seats", "Trip", "Confirm", "Ticket"] as const;

/** The best month for this trip that comes round soonest, counting this month. */
function nextBestMonth(p: TravelPackage) {
  const now = new Date().getMonth() + 1;
  if (!p.bestMonths.length) return now;
  return [...p.bestMonths].sort((a, b) => ((a - now + 12) % 12) - ((b - now + 12) % 12))[0];
}

/** The default travel date: the 1st of the chosen month, next time that month comes round. */
function nextDateIn(month: number) {
  const now = new Date();
  const year = now.getMonth() + 1 > month ? now.getFullYear() + 1 : now.getFullYear();
  const d = new Date(year, month - 1, 1);
  const first = d <= now ? new Date(now.getTime() + 7 * 864e5) : d;
  return `${first.getFullYear()}-${String(first.getMonth() + 1).padStart(2, "0")}-${String(first.getDate()).padStart(2, "0")}`;
}

export function TripShaper({ packages, initial }: { packages: TravelPackage[]; initial?: string }) {
  const top = useRef<HTMLDivElement>(null);
  const requestKey = useRef<string | null>(null);
  const [step, setStep] = useState(0);
  const [airport, setAirport] = useState<Airport | null>(null);
  const [seats, setSeats] = useState<string[]>([]);
  const [slug, setSlug] = useState(packages.find((p) => p.slug === initial)?.slug ?? packages[0].slug);
  const pkg = packages.find((p) => p.slug === slug)!;
  const [days, setDays] = useState(pkg.days);
  const [month, setMonth] = useState(() => nextBestMonth(pkg));
  const [adults, setAdults] = useState(2);
  const [kids, setKids] = useState(0);
  const [seniors, setSeniors] = useState(false);
  const [pace, setPace] = useState<Pace>("Balanced");
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [lead, setLead] = useState({ name: "", phone: "", date: "" });
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; phone?: string; date?: string }>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);

  const input = { days, month, adults, kids, seniors, pace };
  const e = useMemo(() => effort(pkg, input), [pkg, days, month, adults, kids, seniors, pace]); // eslint-disable-line react-hooks/exhaustive-deps
  const sea = season(pkg, month);
  const shaped = shape(pkg, days);
  const plan = new URLSearchParams({ trip: pkg.slug, days: String(days), month: String(month), adults: String(adults), kids: String(kids) });
  const chosen = seats.slice(-(adults + kids));
  const cabin = chosen[0] ? cabinOf(chosen[0]) : "Economy";
  const km = airport && geo[pkg.slug] ? distanceKm(airport.location, geo[pkg.slug]) : null;

  function go(n: number) {
    setStep(n);
    window.setTimeout(() => top.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  }

  function pick(p: TravelPackage) {
    haptic("tick");
    setSlug(p.slug);
    setDays(p.days);
    setMonth(nextBestMonth(p));
  }

  async function confirm(ev: React.FormEvent) {
    ev.preventDefault();
    setError("");
    const nextErrors: { name?: string; phone?: string; date?: string } = {};
    if (lead.name.trim().length < 2) nextErrors.name = "Please enter the lead traveller's name (at least 2 characters).";
    if (!isValidIndianMobile(lead.phone)) nextErrors.phone = INDIA_PHONE_ERROR;
    if (!lead.date) nextErrors.date = "Please choose a travel date.";
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setError("Please check the highlighted fields.");
      return;
    }
    setFieldErrors({});
    if (!airport) return go(0);
    setBusy(true);
    const pass: TripPass = { fromCode: airport.code, fromCity: airport.city, toCode: pkg.facts?.code ?? pkg.destination.slice(0, 3).toUpperCase(), toCity: pkg.destination, cabin, seats: chosen, distanceKm: km, days, pace };
    requestKey.current ??= crypto.randomUUID();
    try {
      const booking = await postTravel<Booking>("booking", {
        requestKey: requestKey.current, packageSlug: pkg.slug, startDate: lead.date, adults, children: kids,
        rooms: Math.max(1, Math.ceil(adults / 2)), addOns: [],
        lead: { name: lead.name.trim(), email: "", phone: toCanonicalIndianPhone(lead.phone), city: airport.city, country: "India" },
        notes: `Trip Shaper ticket. Boarding from ${airport.code}. ${cabin} preference, seats ${chosen.join(", ")}. ${days} days, ${pace.toLowerCase()} pace${seniors ? ", senior travellers" : ""}.`,
        pass,
      });
      setBooking(booking);
      haptic("select");
      go(4);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We couldn’t send your request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={top} data-hide-fab className="scroll-mt-28">
      {/* where you are in the flow */}
      <div className="mb-6 flex items-center gap-3">
        {step > 0 && step < 4 && <button type="button" aria-label="Back" onClick={() => go(step - 1)} className="grid size-11 shrink-0 place-items-center rounded-full border bg-card transition hover:bg-muted"><ArrowLeft className="size-5" /></button>}
        <ol className="no-scrollbar flex min-w-0 flex-1 gap-2 overflow-x-auto" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === step ? "step" : undefined} className={cn("flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold", i === step ? "border-primary bg-primary text-primary-foreground" : i < step ? "bg-secondary text-secondary-foreground" : "text-muted-foreground")}>
              {i < step ? <Check className="size-3.5" /> : <span className="tabular-nums">{i + 1}</span>} {s}
            </li>
          ))}
        </ol>
      </div>

      {step === 0 && <BoardStep value={airport} onConfirm={(a) => { setAirport(a); go(1); }} />}

      {step === 1 && airport && <SeatStep fromCode={airport.code} adults={adults} kids={kids} setAdults={setAdults} setKids={setKids} seats={seats} setSeats={setSeats} onContinue={() => go(2)} />}

      {step === 2 && airport && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start">
          {/* controls */}
          <div className="card-lift space-y-7 rounded-[1.5rem] border bg-card p-5 sm:p-6 lg:sticky lg:top-28">
            <div>
              <Label n="1">Where to</Label>
              <div className="mt-3 grid max-h-[17rem] grid-cols-2 gap-2 overflow-y-auto pr-1">
                {packages.map((p) => (
                  <button key={p.slug} type="button" onClick={() => pick(p)} aria-pressed={p.slug === slug} className={cn("group relative h-16 overflow-hidden rounded-xl border-2 text-left transition", p.slug === slug ? "border-primary" : "border-transparent hover:border-primary/40")}>
                    <Image src={p.image} alt="" fill sizes="180px" className="object-cover" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/10" />
                    <span className="absolute bottom-1.5 left-2 right-2 truncate text-xs font-bold text-white uppercase">{p.title}</span>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label n="2">Days you have</Label>
              <p className="mt-2 font-display text-5xl leading-none font-extrabold">{days} <span className="serif-i text-2xl text-muted-foreground">days</span></p>
              <Slider className="mt-4" min={2} max={14} step={1} value={[days]} onValueChange={(v) => setDays(Array.isArray(v) ? v[0] : v)} aria-label="Days available" />
              <p className="mt-2 text-xs text-muted-foreground">This route works best in {pkg.facts && pkg.facts.nights[0] !== pkg.facts.nights[1] ? `${pkg.facts.nights[0]} to ${pkg.facts.nights[1]}` : pkg.nights} nights.</p>
            </div>
            <div>
              <Label n="3">When</Label>
              <div className="mt-3 grid grid-cols-6 gap-1.5">
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <button key={m} type="button" onClick={() => setMonth(m)} aria-pressed={month === m} className={cn("relative h-10 rounded-lg text-xs font-bold transition", month === m ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-secondary")}>
                    {monthName(m).slice(0, 3)}
                    {pkg.bestMonths.includes(m) && <span className="absolute top-1 right-1 size-1.5 rounded-full bg-sun" />}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground"><span className="mr-1 inline-block size-1.5 rounded-full bg-sun" /> Best months for this trip</p>
            </div>
            <div>
              <Label n="4">Who is going</Label>
              <p className="mt-3 rounded-xl bg-muted px-3 py-2.5 text-sm font-medium">{adults} adult{adults > 1 ? "s" : ""}{kids ? `, ${kids} child${kids > 1 ? "ren" : ""}` : ""} · {cabin} {chosen.join(", ")}</p>
              <label className="mt-2 flex cursor-pointer items-center justify-between rounded-xl bg-muted px-3 py-2.5 text-sm font-medium">
                Senior travellers
                <input type="checkbox" checked={seniors} onChange={(ev) => setSeniors(ev.target.checked)} className="size-4 accent-[var(--primary)]" />
              </label>
            </div>
            <div>
              <Label n="5">Pace</Label>
              <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-muted p-1">
                {paces.map((p) => (
                  <button key={p} type="button" onClick={() => setPace(p)} aria-pressed={pace === p} className={cn("h-10 rounded-lg text-sm font-bold transition", pace === p ? "bg-card shadow card-lift" : "text-muted-foreground")}>{p}</button>
                ))}
              </div>
            </div>
          </div>

          {/* results */}
          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-[1.5rem] bg-[#141830] px-5 py-4 text-white sm:px-6">
              <p className="flex items-center gap-2.5 font-display text-2xl font-extrabold">{airport.code} <Plane className="size-4 fill-current text-sun" /> {pkg.facts?.code ?? pkg.destination}</p>
              {km !== null && <p className="text-sm text-white/70">≈ {km.toLocaleString("en-IN")} km as the crow flies</p>}
              {airport.code === "MAA" && pkg.facts?.fromChennai && <p className="text-sm text-white/70">{pkg.facts.fromChennai}</p>}
            </div>

            <div className="grain relative overflow-hidden rounded-[1.75rem] bg-primary p-6 text-white sm:p-10">
              <p className="text-xs font-bold tracking-[0.25em] text-white/75 uppercase">{pkg.destination} · {days} days · {monthName(month)}</p>
              <div className="mt-4 flex flex-wrap items-end gap-6">
                <p className="font-display text-8xl leading-[0.8] font-extrabold sm:text-9xl" aria-label={`Effort ${e.score} out of 5`}>{e.score}<span className="text-3xl text-white/60">/5</span></p>
                <div>
                  <p className="font-display text-4xl leading-none font-extrabold text-sun sm:text-5xl">{e.label}</p>
                  <p className="mt-2 text-sm text-white/80">Planning effort. Higher means more hours on the move and more to organise.</p>
                </div>
              </div>
              <div className="mt-7 flex gap-1.5" role="img" aria-label={`Effort meter: ${effortLabel(e.score)}`}>
                {[1, 2, 3, 4, 5].map((n) => <span key={n} className={cn("h-3 flex-1 rounded-full transition-colors duration-500", n <= e.score ? "bg-sun" : "bg-white/20")} />)}
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <Panel title="What drives it">
                <ul className="space-y-4">
                  {e.parts.map((p) => (
                    <li key={p.label}>
                      <div className="flex justify-between text-sm font-bold"><span>{p.label}</span></div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${Math.max(6, p.value * 100)}%` }} /></div>
                      <p className="mt-1 text-xs text-muted-foreground">{p.note}</p>
                    </li>
                  ))}
                </ul>
              </Panel>
              <Panel title="Season check">
                <p className={cn("inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-bold", seasonStyle[sea.level])}><CloudSun className="size-4" /> {seasonLabel[sea.level]}</p>
                <p className="mt-3 text-sm text-muted-foreground">{sea.note}</p>
                <p className="mt-4 text-xs font-bold tracking-widest text-muted-foreground uppercase">Best months</p>
                <p className="mt-1 text-sm">{pkg.bestMonths.map((m) => monthName(m).slice(0, 3)).join(", ")}</p>
              </Panel>
            </div>

            <Panel title={`Your ${days}-day shape`}>
              <p className="text-sm text-muted-foreground">
                {shaped.days.some((d) => !d.kept)
                  ? `The published route has ${pkg.itinerary.length} days. With ${days}, we would keep the highlighted days and fold the rest.`
                  : shaped.extra > 0
                    ? `You have ${shaped.extra} more day${shaped.extra > 1 ? "s" : ""} than the published route. A planner would add a free day or an extra stop.`
                    : "The published route fits your days."}
              </p>
              <ol className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {shaped.days.map((d) => (
                  <li key={d.index} className={cn("flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition", d.kept ? "bg-card" : "border-dashed opacity-45")}>
                    <span className="font-display text-xl font-extrabold text-brand">{String(d.index + 1).padStart(2, "0")}</span>
                    <span className={cn("min-w-0 flex-1 truncate", !d.kept && "line-through")}>{d.title}</span>
                    {d.kept ? <Check className="size-4 text-brand" /> : <X className="size-4" />}
                  </li>
                ))}
                {Array.from({ length: shaped.extra }, (_, k) => (
                  <li key={`x${k}`} className="flex items-center gap-3 rounded-xl border border-dashed border-sun bg-sun/10 px-3 py-2.5 text-sm"><span className="font-display text-xl font-extrabold">+</span> Extra day: free time or a side trip</li>
                ))}
              </ol>
            </Panel>

            <div className="grid gap-6 md:grid-cols-2">
              <Panel title="Paperwork">
                <Checklist items={paperwork(pkg)} ticked={ticked} setTicked={setTicked} />
              </Panel>
              <Panel title="Packing">
                <Checklist items={packing(pkg, month)} ticked={ticked} setTicked={setTicked} />
              </Panel>
            </div>

            <Panel title="Usually included">
              <ul className="grid gap-2 text-sm sm:grid-cols-2">
                {pkg.inclusions.slice(0, 6).map((x) => <li key={x} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-brand" />{x}</li>)}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">Inclusions vary by package and are confirmed in your personal quote.</p>
            </Panel>

            <div className="flex flex-wrap items-center gap-4 rounded-[1.5rem] bg-sun p-6 text-sun-foreground sm:p-8">
              <div className="min-w-[14rem] flex-1">
                <p className="font-display text-3xl leading-none font-extrabold">Happy with this trip?</p>
                <p className="mt-2 text-sm opacity-80">Confirm your details and collect your ticket. Prices arrive in your personal quote.</p>
              </div>
              <button type="button" onClick={() => { haptic("select"); setLead((l) => ({ ...l, date: l.date || nextDateIn(month) })); go(3); }} className="inline-flex h-12 items-center gap-2 rounded-full bg-ink px-7 text-sm font-bold text-white transition hover:bg-white hover:text-ink">Confirm details <ArrowRight className="size-4" /></button>
              <Link href={`/plan?${plan}`} className="inline-flex h-12 items-center gap-2 px-2 text-sm font-bold underline underline-offset-4">Or send to a planner <ArrowUpRight className="size-4" /></Link>
            </div>
            <p className="text-xs text-muted-foreground">Planning effort guide only. It uses typical flight times and our published routes, so real timings are confirmed in your quote.</p>
          </div>
        </div>
      )}

      {step === 3 && airport && (
        <div data-sr-skip className="mx-auto grid max-w-5xl grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
          <section className="overflow-hidden rounded-[1.5rem] bg-[#141830] text-white">
            <div className="relative h-40">
              <Image src={pkg.image} alt="" fill sizes="(min-width:1024px) 40vw, 100vw" className="object-cover" />
              <span className="absolute inset-0 bg-gradient-to-t from-[#141830] to-transparent" />
              <p className="absolute inset-x-5 bottom-3 font-display text-3xl leading-none font-extrabold">{pkg.title}</p>
            </div>
            <dl className="grid gap-3 p-5 text-sm">
              {[
                ["Boarding from", `${airport.city} (${airport.code})`],
                ["Going to", `${pkg.destination}${pkg.facts?.code ? ` (${pkg.facts.code})` : ""}`],
                ["Cabin and seats", `${cabin}, ${chosen.join(", ")}`],
                ["Travellers", `${adults} adult${adults > 1 ? "s" : ""}${kids ? `, ${kids} child${kids > 1 ? "ren" : ""}` : ""}${seniors ? ", with seniors" : ""}`],
                ["Trip", `${days} days, ${pace.toLowerCase()} pace`],
              ].map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-white/10 pb-3 last:border-0 last:pb-0"><dt className="text-white/60">{k}</dt><dd className="text-right font-bold">{v}</dd></div>)}
            </dl>
          </section>
          <form onSubmit={confirm} noValidate className="card-lift grid content-start gap-4 rounded-[1.5rem] border bg-card p-5 sm:p-7">
            <div>
              <h2 className="text-3xl font-extrabold">Confirm your details</h2>
              <p className="mt-1 text-sm text-muted-foreground">Nothing to pay now. A planner uses these to confirm your trip and send your price.</p>
            </div>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Lead traveller&apos;s name *</span>
              <Input
                className={cn("h-12 text-base", fieldErrors.name && "border-destructive ring-2 ring-destructive/20")}
                autoComplete="name"
                value={lead.name}
                onChange={(ev) => { setLead({ ...lead, name: ev.target.value }); setFieldErrors((f) => ({ ...f, name: undefined })); }}
              />
              {fieldErrors.name && <span role="alert" className="block text-xs font-medium text-destructive">{fieldErrors.name}</span>}
            </label>
            <div className="space-y-1.5">
              <span className="block text-sm font-medium">WhatsApp number *</span>
              <IndiaPhoneInput
                className="h-12"
                value={lead.phone}
                onChange={(phone) => { setLead({ ...lead, phone }); setFieldErrors((f) => ({ ...f, phone: undefined })); }}
                error={fieldErrors.phone}
              />
            </div>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">Travel date *</span>
              <Input
                className={cn("h-12 text-base", fieldErrors.date && "border-destructive ring-2 ring-destructive/20")}
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={lead.date}
                onChange={(ev) => { setLead({ ...lead, date: ev.target.value }); setFieldErrors((f) => ({ ...f, date: undefined })); }}
              />
              {fieldErrors.date && <span role="alert" className="block text-xs font-medium text-destructive">{fieldErrors.date}</span>}
            </label>
            {error && <p role="alert" className="flex gap-2 rounded-xl bg-destructive/10 px-3 py-2.5 text-sm text-destructive"><CircleAlert className="mt-0.5 size-4 shrink-0" />{error}</p>}
            <button type="submit" disabled={busy} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary font-bold text-primary-foreground transition hover:bg-sun hover:text-sun-foreground disabled:opacity-60">{busy ? "Printing…" : <>Confirm and get my ticket <Ticket className="size-4" /></>}</button>
            <p className="text-xs text-muted-foreground">By continuing you agree to our <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy policy</Link>.</p>
          </form>
        </div>
      )}

      {step === 4 && booking?.pass && <TicketStep b={booking} pass={booking.pass} />}
    </div>
  );
}

function Label({ n, children }: { n: string; children: React.ReactNode }) {
  return <p className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] uppercase"><span className="grid size-5 place-items-center rounded-full bg-sun text-[0.65rem] text-sun-foreground">{n}</span>{children}</p>;
}
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="card-lift rounded-[1.5rem] border bg-card p-5 sm:p-6"><h2 className="mb-4 text-2xl font-extrabold">{title}</h2>{children}</section>;
}
function Checklist({ items, ticked, setTicked }: { items: string[]; ticked: Record<string, boolean>; setTicked: (f: (t: Record<string, boolean>) => Record<string, boolean>) => void }) {
  return (
    <ul className="space-y-2.5 text-sm">
      {items.map((x) => (
        <li key={x}>
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" checked={!!ticked[x]} onChange={() => setTicked((t) => ({ ...t, [x]: !t[x] }))} className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]" />
            <span className={cn(ticked[x] && "text-muted-foreground line-through")}>{x}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}
