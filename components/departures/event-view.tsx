"use client";
import { DepartureCountdown } from "./departure-countdown";
import { PageSkeleton } from "@/components/ui/loading-skeletons";

import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ArrowUpRight, CalendarRange, Check, CheckCircle2, Clock, Copy, Lock,
  MapPin, Maximize2, MessageCircle, Minus, Plane, Plus, ShieldAlert, ShieldCheck, Ticket, Users, X,
} from "lucide-react";
import { PhotoLightbox, dedupePhotoUrls } from "@/components/ui/photo-lightbox";
import { toast } from "sonner";
import { useSession } from "@/lib/auth/client";
import { ExternalButton, LinkButton } from "@/components/brand/link-button";
import { Button } from "@/components/ui/button";
import { IndiaPhoneInput } from "@/components/ui/india-phone-input";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MagicBentoCard, MagicBentoGrid } from "@/components/fx/magic-bento";
import { DepartureCard } from "@/components/departures/departures";
import { SwipeRail } from "@/components/ui/swipe-rail";
import { useLiveDepartures } from "@/lib/data/live";
import { INDIA_PHONE_ERROR, isValidIndianMobile, toCanonicalIndianPhone } from "@/lib/phone";
import { formatINR, whatsappLink } from "@/lib/site";
import { postTravel, travelApi } from "@/lib/travel/client";
import {
  DEFAULT_STRANGER_TRIP_RULES, requestStatusLabels,
  type TravelRequest, type UserProfileInfo,
} from "@/lib/travel/types";
import type { Booking, SharingPreference, TravellerType } from "@/lib/types";
import { MAX_ONLINE_SEATS } from "@/lib/travel/group-trips";
import { packageTripPlan } from "@/lib/travel/trip-plan";
import { cn } from "@/lib/utils";

const day = (iso: string) => new Date(`${iso}T00:00:00`);
const long = (iso: string) => day(iso).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long", year: "numeric" });

const TRAVELLER_TYPES: TravellerType[] = ["Solo", "Couples", "Family", "Group"];
const SHARING_OPTIONS: SharingPreference[] = ["Solo Private", "Couple / Twin", "Group Shared", "Family Room"];

export function EventView({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const { data: session, isPending: authPending } = useSession();
  const user = session?.user;
  const { departures, hydrated, error, retry } = useLiveDepartures();
  const event = departures.find((d) => d.id === id);

  const initialSeats = Math.max(1, Number(params.get("seats")) || 1);
  const initialType = (TRAVELLER_TYPES.includes(params.get("type") as TravellerType) ? params.get("type") : "Solo") as TravellerType;
  const initialSharing = (SHARING_OPTIONS.includes(params.get("sharing") as SharingPreference) ? params.get("sharing") : "Group Shared") as SharingPreference;

  const [seats, setSeats] = useState(initialSeats);
  const [pickedType, setTravellerType] = useState<TravellerType>(initialType);
  const [sharing, setSharing] = useState<SharingPreference>(initialSharing);
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [notes, setNotes] = useState("");
  const [rulesAccepted, setRulesAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ phone?: string; city?: string; rules?: string }>({});
  const [submitError, setSubmitError] = useState("");
  const [existingHold, setExistingHold] = useState<TravelRequest | null>(null);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const requestKey = useRef<string | null>(null);
  const blockerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user?.id || !event?.id) return;
    let active = true;
    travelApi<{ hold: TravelRequest | null; profile: UserProfileInfo }>(`my-hold?departureId=${encodeURIComponent(event.id)}`)
      .then((res) => {
        if (!active) return;
        if (res.hold) setExistingHold(res.hold);
        if (res.profile?.phone) setPhone((cur) => cur || res.profile.phone);
        if (res.profile?.city) setCity((cur) => cur || res.profile.city);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [user?.id, event?.id]);

  useEffect(() => {
    if (params.get("block") === "1" && user?.id && blockerRef.current) {
      blockerRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [params, user?.id]);

  if (!hydrated) {
    return (
      <PageSkeleton variant="detail" />
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <CalendarRange className="mx-auto size-10 text-brand" />
        <h1 className="mt-4 font-display text-4xl font-extrabold">{error ? "Dates are unavailable" : "This trip is no longer listed"}</h1>
        <p className="mt-2 text-muted-foreground">{error || "It may have departed, been filled, or been hidden by our team. See what else is coming up."}</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {error && <button type="button" onClick={retry} className="h-11 rounded-full border-2 border-foreground px-6 text-sm font-bold">Try again</button>}
          <LinkButton href="/upcoming" className="h-11 px-6">All upcoming events <ArrowUpRight /></LinkButton>
        </div>
      </div>
    );
  }

  const full = event.status === "full" || event.seatsLeft === 0;
  const maxSeats = Math.min(MAX_ONLINE_SEATS, Math.max(1, event.seatsLeft));
  const safeSeats = Math.min(seats, maxSeats);
  const pct = event.seatsTotal ? Math.min(100, ((event.seatsBooked + event.websiteSeats) / event.seatsTotal) * 100) : 0;
  const more = departures.filter((d) => d.id !== event.id).slice(0, 3);
  const title = event.title || event.pkg.title;
  const packagePlan = packageTripPlan(event.pkg, event.startDate, event.endDate);
  const itinerary = event.customItinerary?.length ? event.customItinerary : packagePlan.itinerary;
  const inclusions = event.inclusions?.length ? event.inclusions : packagePlan.inclusions;
  const exclusions = event.exclusions?.length ? event.exclusions : packagePlan.exclusions;
  const rules = event.rules?.length ? event.rules : DEFAULT_STRANGER_TRIP_RULES;
  const allowedTypes = event.travellerTypes?.length ? event.travellerTypes : TRAVELLER_TYPES;
  // Not every trip takes solo travellers, so start from a type this one accepts.
  const travellerType = allowedTypes.includes(pickedType) ? pickedType : allowedTypes[0];
  const holdHours = event.holdHours ?? 48;
  const indicativeTotal = event.price ? event.price * safeSeats : null;
  const eventPhotos = dedupePhotoUrls([event.pkg.image, ...(event.pkg.gallery ?? [])]);
  const eventGalleryTiles = eventPhotos.filter((src) => src !== event.pkg.image).slice(0, 3);

  function redirectToLogin() {
    const q = new URLSearchParams({
      seats: String(safeSeats),
      type: travellerType,
      sharing,
      block: "1",
    });
    const nextUrl = `/upcoming/${event!.id}?${q.toString()}`;
    router.push(`/sign-in?redirect_url=${encodeURIComponent(nextUrl)}`);
  }

  async function handleBlockSeats(e: React.FormEvent) {
    e.preventDefault();
    if (!event) return;
    if (!user) {
      redirectToLogin();
      return;
    }
    setSubmitError("");
    const nextErrors: { phone?: string; city?: string; rules?: string } = {};
    if (!isValidIndianMobile(phone)) {
      nextErrors.phone = INDIA_PHONE_ERROR;
    }
    if (city.trim().length < 2) {
      nextErrors.city = "Enter your departure city (at least 2 characters).";
    }
    if (!rulesAccepted) {
      nextErrors.rules = "Please read and agree to the Stranger Trip rules & conditions before applying.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setSubmitError("Please fix the highlighted fields before blocking your seats.");
      return;
    }
    setFieldErrors({});

    setBusy(true);
    requestKey.current ??= crypto.randomUUID();
    try {
      const booking = await postTravel<Booking>("booking", {
        requestKey: requestKey.current,
        packageSlug: event.pkg.slug,
        departureId: event.id,
        startDate: event.startDate,
        adults: safeSeats,
        children: 0,
        rooms: Math.max(1, Math.ceil(safeSeats / 2)),
        addOns: [],
        travellerType,
        sharingPreference: sharing,
        rulesAccepted: true,
        notes: notes.trim(),
        lead: {
          name: user.name || user.email?.split("@")[0] || "Traveller",
          email: user.email || "",
          phone: toCanonicalIndianPhone(phone),
          city: city.trim(),
          country: "India",
        },
      });
      setCreatedBooking(booking);
      retry();
      toast.success(`${safeSeats} seat${safeSeats > 1 ? "s" : ""} blocked! Continue on WhatsApp to finalize.`);
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : "Could not block seats right now. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const activeHoldBooking = createdBooking ?? (existingHold?.kind === "booking" ? existingHold.row : null);

  return (
    <div className="mx-auto max-w-7xl px-4 pt-4 pb-16 sm:px-6">
      <Link href="/upcoming" className="inline-flex min-h-9 items-center gap-1.5 text-sm font-bold text-brand underline-offset-4 hover:underline">
        <ArrowLeft className="size-4" /> All upcoming events
      </Link>

      <MagicBentoGrid className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-12">
        <MagicBentoCard className="col-span-2 lg:col-span-7 lg:row-span-2">
          <section className="relative isolate flex min-h-56 flex-1 flex-col justify-between gap-8 overflow-hidden rounded-[inherit] bg-[#0b1739] p-5 text-white sm:min-h-80 sm:gap-16 sm:p-9">
            <Image src={event.pkg.image} alt={event.pkg.imageAlt} fill priority sizes="(min-width:768px) 58vw, 100vw" className="-z-20 object-cover" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#08132d] via-[#08132d]/55 to-transparent" />
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 self-start rounded-full bg-sun px-3 py-1 text-xs font-bold text-sun-foreground sm:py-1.5"><Clock className="size-3.5 sm:size-4" />Fixed departure</span>
                {eventPhotos.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(0)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/60 px-3 py-1 text-xs font-bold text-white backdrop-blur-md transition hover:bg-slate-950/85 sm:py-1.5"
                  >
                    <Maximize2 className="size-3.5 text-sun" />
                    <span>{eventPhotos.length} photos</span>
                  </button>
                )}
              </div>
              <DepartureCountdown startDate={event.startDate} />
            </div>
            <div>
              <p className="mb-2 flex items-center gap-2 text-xs font-bold sm:mb-3 sm:text-sm"><MapPin className="size-3.5 text-sun sm:size-4" />{event.pkg.destination} · Stranger &amp; group trip</p>
              <div className="flex flex-wrap items-end justify-between gap-5">
                <h1 className="max-w-[19ch] flex-1 font-display text-3xl leading-[1.02] font-extrabold text-balance sm:text-5xl">{title}</h1>
              </div>
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-white/90 sm:mt-3 sm:text-sm">{event.note || event.pkg.summary}</p>
              <div className="mt-4 flex flex-wrap gap-1.5 sm:mt-5 sm:gap-2">{allowedTypes.map((t) => <span key={t} className="rounded-full border border-white/40 px-2.5 py-0.5 text-[0.68rem] sm:px-3 sm:py-1 sm:text-xs">{t} friendly</span>)}</div>
            </div>
          </section>
        </MagicBentoCard>
        <MagicBentoCard className="col-span-2 lg:col-span-5">
          <section className="relative flex h-full flex-col justify-center overflow-hidden rounded-[inherit] bg-[#142b68] p-6 text-white sm:p-8">
            <CalendarRange aria-hidden className="pointer-events-none absolute -top-5 -right-4 size-36 rotate-12 text-white/10" />
            <h2 className="text-sm font-bold text-white/80">Departure dates</h2>
            <p className="relative mt-2 font-display text-2xl font-extrabold sm:text-3xl">{long(event.startDate)}</p>
            <p className="mt-1 text-sm">Through {long(event.endDate)} · {event.durationLabel}</p>
            {event.from && <p className="mt-5 flex items-start gap-2 border-t border-white/25 pt-3 text-sm"><Plane className="size-4 shrink-0 text-sun" />From {event.from}{event.meetingPoint && ` · ${event.meetingPoint}`}</p>}
          </section>
        </MagicBentoCard>
        <MagicBentoCard className="lg:col-span-3">
          <section className="flex h-full flex-col justify-between gap-6 p-6">
            <h2 className="flex items-center gap-2 text-sm font-bold"><Users className="size-4 text-brand" />Live seats</h2>
            <div><p className="font-display text-4xl font-extrabold">{full ? "Sold out" : event.seatsLeft}</p>
              <p className="mt-1 text-sm text-muted-foreground">{full ? "No seats available" : `of ${event.seatsTotal} seats open`}</p>
              <div className="mt-3 h-2 rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${full ? 0 : 100 - pct}%` }} /></div>
            </div>
          </section>
        </MagicBentoCard>
        <MagicBentoCard className="lg:col-span-2">
          <section className="flex h-full flex-col justify-between gap-6 rounded-[inherit] bg-sun p-5 text-sun-foreground">
            <Ticket className="size-6" />
            <div><h2 className="text-sm font-bold">Per person</h2><p className="mt-1 font-display text-2xl font-extrabold">{event.price ? formatINR(event.price) : "On request"}</p></div>
          </section>
        </MagicBentoCard>
      </MagicBentoGrid>

      {/* Pictorial gallery + 4-step how joining works strip */}
      <section className="mt-6 space-y-4">
        {eventGalleryTiles.length > 0 && (
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            {eventGalleryTiles.map((img, idx) => {
              const photoIdx = eventPhotos.indexOf(img);
              return (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  onClick={() => setLightboxIndex(photoIdx >= 0 ? photoIdx : 0)}
                  aria-label={`View ${title} photo ${idx + 2} fullscreen`}
                  className="group relative aspect-[16/10] cursor-pointer overflow-hidden rounded-2xl border bg-muted text-left"
                >
                  <Image
                    src={img}
                    alt={`${title} view ${idx + 1}`}
                    fill
                    sizes="(min-width:1024px) 33vw, 33vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="pointer-events-none absolute right-2.5 bottom-2.5 grid size-8 place-items-center rounded-full bg-slate-950/65 text-white opacity-0 backdrop-blur-sm transition group-hover:opacity-100">
                    <Maximize2 className="size-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {[
            { step: "01", title: "Read Trip Rules", desc: "Review batch rules & safety guidelines below" },
            { step: "02", title: `Hold Free (${holdHours}h)`, desc: "Block seats online with ₹0 upfront payment" },
            { step: "03", title: "Verify on WhatsApp", desc: "Quick ID check & advance via Puducherry desk" },
            { step: "04", title: "Meet Your Crew", desc: "Join the WhatsApp group & board with your Captain" },
          ].map((item) => (
            <div key={item.step} className="rounded-2xl border bg-card p-3.5 sm:p-4">
              <span className="font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-brand uppercase">
                Step {item.step}
              </span>
              <p className="mt-1 font-display text-sm font-extrabold sm:text-base">{item.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Main Content + Sticky Seat Blocker */}
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-8">
          {/* Rules & Conditions — shown prominently BEFORE applying */}
          <section id="trip-rules" className="scroll-mt-24 rounded-3xl border-2 border-amber-500/40 bg-amber-500/[0.06] p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-amber-500/20 text-amber-700 dark:text-amber-300">
                  <ShieldAlert className="size-5" />
                </span>
                <div>
                  <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-amber-700 uppercase dark:text-amber-300">
                    Read before you apply · Stranger Trip Guidelines
                  </p>
                  <h2 className="font-display text-2xl font-extrabold">Rules &amp; conditions to join</h2>
                </div>
              </div>
              <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-extrabold text-amber-800 dark:text-amber-200">
                Limited {event.seatsTotal}-seat batch
              </span>
            </div>
            <ul className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              {rules.map((r, i) => (
                <li key={i} className="flex items-start gap-2.5 rounded-2xl border border-amber-500/20 bg-background/85 p-3.5">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-amber-500/20 text-[0.65rem] font-extrabold text-amber-800 dark:text-amber-200">{i + 1}</span>
                  <span className="leading-relaxed text-foreground/90">{r}</span>
                </li>
              ))}
            </ul>
            {event.cancellationNote && (
              <p className="mt-5 rounded-2xl border bg-background/80 p-4 text-xs leading-relaxed text-muted-foreground">
                <strong className="text-foreground">Payment &amp; cancellation note:</strong> {event.cancellationNote}
              </p>
            )}
          </section>

          {/* Full Day-by-Day Itinerary (Public) */}
          {itinerary.length > 0 && (
            <section className="rounded-3xl border bg-card p-6 sm:p-9">
              <p className="font-mono text-xs font-extrabold tracking-[0.18em] text-brand uppercase">Full Itinerary</p>
              <h2 className="mt-1 font-display text-3xl font-extrabold">Day by day plan</h2>
              <ol className="mt-6 grid gap-5">
                {itinerary.map((step, i) => (
                  <li key={`${step.title}-${i}`} className="flex gap-4">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary font-display text-sm font-extrabold text-brand">{i + 1}</span>
                    <div className="min-w-0 flex-1 border-b pb-4 last:border-0 last:pb-0">
                      <span className="block font-display text-lg font-extrabold">{step.title}</span>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
                      {step.overnight && <p className="mt-1.5 text-xs font-semibold text-brand">Overnight: {step.overnight}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Highlights, Inclusions & Exclusions */}
          <div className="grid gap-6 md:grid-cols-2">
            {event.pkg.highlights.length > 0 && (
              <section className="rounded-3xl border bg-card p-6">
                <h2 className="font-display text-2xl font-extrabold">Trip highlights</h2>
                <ul className="mt-4 grid gap-2.5 text-sm">
                  {event.pkg.highlights.map((h) => <li key={h} className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-brand" />{h}</li>)}
                </ul>
              </section>
            )}
            {inclusions.length > 0 && (
              <section className="rounded-3xl border bg-card p-6">
                <h2 className="font-display text-2xl font-extrabold">What&apos;s included</h2>
                <ul className="mt-4 grid gap-2.5 text-sm">
                  {inclusions.map((h) => <li key={h} className="flex items-start gap-2.5"><Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />{h}</li>)}
                </ul>
                {exclusions.length > 0 && (
                  <div className="mt-5 border-t pt-4">
                    <p className="text-xs font-extrabold tracking-wider text-muted-foreground uppercase">Not included</p>
                    <ul className="mt-2.5 grid gap-2 text-xs text-muted-foreground">
                      {exclusions.map((x) => <li key={x} className="flex items-start gap-2"><X className="mt-0.5 size-3.5 shrink-0 text-rose-500" />{x}</li>)}
                    </ul>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>

        {/* Sticky Seat Blocker Sidebar */}
        <aside
          ref={blockerRef}
          data-lenis-prevent
          className="lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:pr-1"
        >
          {activeHoldBooking ? (
            <div className="rounded-3xl border-2 border-emerald-500/40 bg-card p-6 shadow-xl">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="size-6" />
                </span>
                <div>
                  <p className="text-xs font-extrabold tracking-wider text-emerald-600 uppercase dark:text-emerald-400">
                    {requestStatusLabels[activeHoldBooking.status]}
                  </p>
                  <h2 className="font-display text-2xl font-extrabold">
                    {activeHoldBooking.adults + activeHoldBooking.children} seat{activeHoldBooking.adults + activeHoldBooking.children > 1 ? "s" : ""} reserved
                  </h2>
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                Your seats on <strong>{title}</strong> are blocked in our system and a confirmation email has been sent. Chat with us on WhatsApp to finalize your details and complete payment.
              </p>

              <div className="mt-4 flex items-center justify-between rounded-2xl bg-secondary px-4 py-3">
                <div>
                  <p className="text-[0.65rem] font-bold tracking-widest text-muted-foreground uppercase">Reference</p>
                  <p className="font-mono text-base font-extrabold">{activeHoldBooking.reference}</p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Copy reference"
                  onClick={() => { navigator.clipboard?.writeText(activeHoldBooking.reference); toast.success("Reference copied"); }}
                >
                  <Copy className="size-4" />
                </Button>
              </div>

              <div className="mt-5 grid gap-2.5">
                <ExternalButton
                  href={whatsappLink(
                    `Hi Through Vacations! I blocked ${activeHoldBooking.adults + activeHoldBooking.children} seat(s) for "${title}" (${long(event.startDate)}). Ref: ${activeHoldBooking.reference}. Traveller type: ${activeHoldBooking.travellerType ?? travellerType}. Please share next steps & payment details.`,
                  )}
                  className="h-12 w-full bg-[#25D366] text-white hover:bg-[#1fb85a]"
                >
                  <MessageCircle className="size-4" /> Continue on WhatsApp
                </ExternalButton>
                <LinkButton href="/profile" variant="outline" className="h-11 w-full border-2">
                  <Ticket className="size-4" /> Track in My Profile
                </LinkButton>
              </div>
            </div>
          ) : full ? (
            <div className="rounded-3xl border bg-card p-6 text-center shadow-lg">
              <p className="inline-flex rounded-full bg-rose-500/15 px-3 py-1 text-xs font-extrabold text-rose-600 uppercase">Sold Out</p>
              <h2 className="mt-3 font-display text-2xl font-extrabold">All seats are filled</h2>
              <p className="mt-2 text-sm text-muted-foreground">Want to join the waitlist or ask for the next date?</p>
              <div className="mt-5 grid gap-2.5">
                <ExternalButton href={whatsappLink(`Hi Through Vacations! "${title}" (${long(event.startDate)}) shows full — please add me to the waitlist or share the next date.`)} className="h-11 w-full bg-[#25D366] text-white">
                  <MessageCircle className="size-4" /> Join waitlist on WhatsApp
                </ExternalButton>
                <LinkButton href="/upcoming" variant="outline" className="h-11 w-full">See other upcoming events</LinkButton>
              </div>
            </div>
          ) : (
            <form onSubmit={handleBlockSeats} noValidate className="rounded-3xl border bg-card p-6 shadow-xl shadow-brand/5">
              <div className="flex items-baseline justify-between gap-2">
                <div>
                  <p className="font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-brand uppercase">Block your seats</p>
                  <p className="mt-0.5 font-display text-3xl font-extrabold">
                    {event.price ? formatINR(event.price) : "Quote on request"}
                    {event.price && <span className="text-sm font-normal text-muted-foreground"> /person</span>}
                  </p>
                </div>
                <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-extrabold text-amber-700 dark:text-amber-300">
                  {event.seatsLeft} / {event.seatsTotal} left
                </span>
              </div>

              {/* Seat stepper */}
              <div className="mt-5 flex items-center justify-between rounded-2xl border p-3">
                <div>
                  <p className="text-sm font-bold">How many seats?</p>
                  <p className="text-xs text-muted-foreground">{event.seatsLeft > MAX_ONLINE_SEATS ? `Up to ${MAX_ONLINE_SEATS} per booking` : `Up to ${event.seatsLeft} available right now`}</p>
                </div>
                <div className="flex items-center gap-3">
                  <Button type="button" variant="outline" size="icon-sm" className="rounded-full" disabled={safeSeats <= 1} onClick={() => setSeats(Math.max(1, safeSeats - 1))} aria-label="Fewer seats">
                    <Minus />
                  </Button>
                  <span className="w-6 text-center font-display text-lg font-extrabold tabular-nums">{safeSeats}</span>
                  <Button type="button" variant="outline" size="icon-sm" className="rounded-full" disabled={safeSeats >= maxSeats} onClick={() => setSeats(Math.min(maxSeats, safeSeats + 1))} aria-label="More seats">
                    <Plus />
                  </Button>
                </div>
              </div>

              {/* Traveller type: Solo / Couples / Family / Group */}
              <div className="mt-4">
                <p className="mb-2 text-xs font-bold tracking-wider text-muted-foreground uppercase">Travelling as</p>
                <div className="grid grid-cols-2 gap-2">
                  {allowedTypes.map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={travellerType === t}
                      onClick={() => {
                        setTravellerType(t);
                        if (t === "Couples") { setSharing("Couple / Twin"); if (safeSeats === 1 && maxSeats >= 2) setSeats(2); }
                        else if (t === "Family") setSharing("Family Room");
                        else if (t === "Solo") setSharing("Group Shared");
                      }}
                      className={cn(
                        "h-10 rounded-xl border text-xs font-bold transition",
                        travellerType === t ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50",
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Room sharing preference */}
              <div className="mt-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-bold tracking-wider text-muted-foreground uppercase">Room / sharing preference</span>
                  <select
                    value={sharing}
                    onChange={(e) => setSharing(e.target.value as SharingPreference)}
                    className="h-11 w-full rounded-xl border bg-background px-3 text-sm font-medium"
                  >
                    {SHARING_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </label>
              </div>

              {indicativeTotal && (
                <div className="mt-4 flex items-center justify-between rounded-2xl bg-secondary px-4 py-3 text-sm">
                  <span className="text-secondary-foreground">Estimated ({safeSeats} seat{safeSeats > 1 ? "s" : ""})</span>
                  <span className="font-display text-xl font-extrabold text-secondary-foreground">{formatINR(indicativeTotal)}</span>
                </div>
              )}

              {/* Logged-in quick details vs Login-on-block CTA */}
              {!authPending && user ? (
                <div className="mt-4 space-y-3 border-t pt-4">
                  <p className="text-xs text-muted-foreground">
                    Blocking as <strong className="text-foreground">{user.name || user.email}</strong>
                  </p>
                  <div className="space-y-1">
                    <span className="block text-xs font-semibold">WhatsApp / Mobile number *</span>
                    <IndiaPhoneInput
                      required
                      value={phone}
                      onChange={(val) => { setPhone(val); setFieldErrors((f) => ({ ...f, phone: undefined })); }}
                      error={fieldErrors.phone}
                    />
                  </div>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold">Departure city *</span>
                    <Input
                      required
                      placeholder="e.g. Puducherry, Chennai, Bengaluru"
                      value={city}
                      onChange={(e) => { setCity(e.target.value); setFieldErrors((f) => ({ ...f, city: undefined })); }}
                      aria-invalid={Boolean(fieldErrors.city)}
                      className={cn("h-11", fieldErrors.city && "border-destructive ring-2 ring-destructive/20")}
                    />
                    {fieldErrors.city && <span role="alert" className="mt-1 block text-xs font-medium text-destructive">{fieldErrors.city}</span>}
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold">Short note (optional)</span>
                    <Textarea rows={2} maxLength={1000} placeholder="Dietary preference, pickup note, etc." value={notes} onChange={(e) => setNotes(e.target.value)} />
                  </label>
                  <div>
                    <label
                      className={cn(
                        "flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs leading-relaxed",
                        fieldErrors.rules ? "border-destructive bg-destructive/5" : "border-transparent bg-muted/60",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={rulesAccepted}
                        onChange={(e) => { setRulesAccepted(e.target.checked); setFieldErrors((f) => ({ ...f, rules: undefined })); }}
                        className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]"
                      />
                      <span>
                        I have read and agree to the{" "}
                        <a href="#trip-rules" className="font-bold text-brand underline underline-offset-2">
                          Stranger Trip rules &amp; conditions
                        </a>{" "}
                        before applying.
                      </span>
                    </label>
                    {fieldErrors.rules && <p role="alert" className="mt-1 text-xs font-medium text-destructive">{fieldErrors.rules}</p>}
                  </div>

                  {submitError && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">{submitError}</p>}

                  <Button type="submit" size="lg" disabled={busy} className="h-12 w-full rounded-full text-base">
                    {busy ? "Blocking seats…" : <>Block {safeSeats} seat{safeSeats > 1 ? "s" : ""} now <ArrowUpRight /></>}
                  </Button>
                </div>
              ) : (
                <div className="mt-5 space-y-3 border-t pt-4">
                  <Button type="button" size="lg" onClick={redirectToLogin} className="h-12 w-full rounded-full bg-sun text-base font-extrabold text-sun-foreground hover:brightness-105">
                    <Lock className="size-4" /> Login to apply &amp; block {safeSeats} seat{safeSeats > 1 ? "s" : ""}
                  </Button>
                  <p className="text-center text-xs text-muted-foreground">
                    Review the <a href="#trip-rules" className="font-bold text-brand underline underline-offset-2">Stranger Trip rules</a> first. Sign in only when blocking seats so your booking &amp; itinerary stay in your Profile.
                  </p>
                </div>
              )}

              <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[0.72rem] text-muted-foreground">
                <ShieldCheck className="size-3.5 shrink-0 text-brand" />
                Seats are held for {holdHours}h while we chat &amp; finalize payment on WhatsApp. No online payment taken now.
              </p>
            </form>
          )}
        </aside>
      </div>

      {more.length > 0 && (
        <section className="mt-12 sm:mt-16">
          <h2 className="font-display text-2xl font-extrabold sm:text-3xl">More upcoming events</h2>
          <SwipeRail
            label="More upcoming events"
            className="mt-4 sm:mt-6"
            hint="Swipe trips"
            desktopGridClassName="sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible lg:grid-cols-3"
          >
            {more.map((d) => (
              <div key={d.id} className={cn(more.length === 1 ? "w-full" : "w-[74vw] max-w-[285px] shrink-0 snap-start", "sm:w-auto sm:max-w-none")}>
                <DepartureCard d={d} className="h-full" />
              </div>
            ))}
          </SwipeRail>
        </section>
      )}
      <PhotoLightbox
        open={lightboxIndex !== null}
        initialIndex={lightboxIndex ?? 0}
        onOpenChange={(open) => {
          if (!open) setLightboxIndex(null);
        }}
        title={title}
        subtitle={`${event.pkg.destination} · ${long(event.startDate)}`}
        photos={eventPhotos.map((src, i) => ({
          src,
          alt: (i === 0 && event.pkg.imageAlt) || `${title} photo ${i + 1}`,
          caption: title,
          subcaption: `${event.pkg.destination} · ${event.durationLabel}`,
        }))}
      />
    </div>
  );
}
