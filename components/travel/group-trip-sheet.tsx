"use client";

import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { ArrowRight, Check, Copy, ExternalLink, Link2, Megaphone, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Lines } from "@/components/admin/form";
import { Input } from "@/components/ui/input";
import { ListSkeleton } from "@/components/ui/loading-skeletons";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatINR } from "@/lib/site";
import { holdEndsAt, paymentSummary } from "@/lib/travel/booking";
import { postTravel, travelApi, TravelApiError } from "@/lib/travel/client";
import { formatDay, formatDays, formatDayTime } from "@/lib/travel/dates";
import {
  draftOf, isLive, moveStart, nightsBetween, openSeats, planDays, plusDays, TRAVELLER_TYPES, tripEnd, tripLength, tripOf, tripProblems,
  USUAL_TRIP_RULES, wrongHoursInRules, type TripDraft, type TripShow,
} from "@/lib/travel/group-trips";
import { packageTripPlan } from "@/lib/travel/trip-plan";
import { indiaDate, requestStatusLabels, type FloatingBannerConfig, type PublishedDeparture, type TravelRequest } from "@/lib/travel/types";
import type { Departure, TravelPackage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { AskDialog, Field, FIELD, FOCUS, Notice, Pane, SELECT, type Question } from "./booking/parts";
import { StandardDays } from "./package-editor";
import { useCan } from "./team/access";
import { keepUnsavedWork, readUnsavedWork } from "./unsaved";

const SHOW: { id: TripShow; label: string; note: string }[] = [
  { id: "hidden", label: "Hidden", note: "Only the team sees it." },
  { id: "open", label: "Open", note: "Visitors see it and can block seats." },
  { id: "filling", label: "Filling fast", note: "Open, and marked as filling fast." },
  { id: "full", label: "Sold out", note: "Visitors see it but can't block seats, even if some are free." },
];

/** A new id each time, so people who closed an earlier banner see this one. */
const bannerId = (id: string) => `banner-${id}-${Date.now().toString(36)}`;

const reason = (cause: unknown, fallback: string) => (cause instanceof TravelApiError ? cause.message : fallback);

/** Asks about unsaved changes, then does `then`. */
type Handle = { leave: (then: () => void) => void };

type Props = {
  trip: Departure | null;
  /** The trip as saved, or null while a new one is being added. */
  saved: PublishedDeparture | null;
  draftKey: string;
  /** The length of the trip this one is copied from. */
  nights?: number;
  packages: TravelPackage[];
  banner: FloatingBannerConfig | null;
  onSaved: (trip: PublishedDeparture, bannerStopped: boolean) => void;
  onDeleted: (id: string) => void;
  onCopy: (trip: Departure) => void;
  onBannerChanged: () => void;
  onReload: () => void;
  onOpenBooking: (booking: TravelRequest) => void;
};

export function GroupTripSheet({ hidden, onClose, ...props }: Props & {
  /** True while one of its bookings is open on top. */
  hidden: boolean;
  onClose: () => void;
}) {
  const details = useRef<Handle>(null);
  const leave = (then: () => void) => (details.current ? details.current.leave(then) : then());
  const { trip } = props;
  return (
    <Sheet open={Boolean(trip) && !hidden} onOpenChange={(open) => { if (!open) leave(onClose); }}>
      <SheetContent showCloseButton={false} className="gap-0 bg-[var(--cb-bg)] p-0 text-[var(--cb-text)] data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
        <div className="flex shrink-0 border-b border-[var(--cb-line)] bg-[var(--cb-float)] px-3 py-2.5 sm:px-5">
          <button type="button" onClick={() => leave(onClose)} className="cb-btn"><X className="size-4" /> Close</button>
        </div>
        {trip && !hidden && <TripDetails key={trip.id} ref={details} {...props} trip={trip} leave={leave} />}
      </SheetContent>
    </Sheet>
  );
}

function TripDetails({ ref, trip, saved, draftKey, nights, packages, banner, leave, onSaved, onDeleted, onCopy, onBannerChanged, onReload, onOpenBooking }: Props & { ref: Ref<Handle>; trip: Departure; leave: Handle["leave"] }) {
  const can = useCan();
  const storage = `tv-group-trip-unsaved:${draftKey}`;
  const [edits, setEdits] = useState<Partial<TripDraft>>(() => readUnsavedWork<TripDraft>(storage));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState("");
  const [question, setQuestion] = useState<Question | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const today = indiaDate();

  const savedPkg = packages.find((p) => p.slug === trip.packageSlug);
  const before = draftOf(trip, savedPkg);
  const draft: TripDraft = { ...before, ...edits };
  const pkg = packages.find((p) => p.slug === draft.packageSlug);
  const changed = JSON.stringify(tripOf(trip.id, draft)) !== JSON.stringify(tripOf(trip.id, before));
  const found = tripProblems(draft, today, saved);
  const problems = tried ? found : {};
  const online = saved?.websiteSeats ?? 0;
  const title = draft.title.trim() || pkg?.title || (saved ? "Group trip" : "New group trip");
  const live = Boolean(saved && isLive(saved, today) && savedPkg?.published);
  const inBanner = Boolean(saved && banner?.departureId === saved.id);
  const plan = planDays(draft, pkg);
  const length = draft.startDate && draft.endDate >= draft.startDate ? nightsBetween(draft.startDate, draft.endDate) + 1 : 0;
  const wrongHours = wrongHoursInRules(draft);
  const edit = (change: Partial<TripDraft>) => setEdits((now) => ({ ...now, ...change }));

  useEffect(() => {
    keepUnsavedWork(storage, changed ? edits : null);
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [storage, changed, edits]);

  async function save(): Promise<PublishedDeparture | null> {
    if (busy) return null;
    setTried(true);
    if (Object.keys(found).length) {
      toast.error("Nothing was saved yet. Check the fields marked in red.");
      requestAnimationFrame(() => body.current?.querySelector<HTMLElement>("[aria-invalid=true], [data-problem]")?.focus());
      return null;
    }
    setBusy("save");
    try {
      const result = await postTravel<{ trip: PublishedDeparture; bannerStopped: boolean }>("schedule", { ...tripOf(trip.id, draft), create: !saved, savedAt: saved?.savedAt });
      keepUnsavedWork(storage, null);
      setEdits({});
      setTried(false);
      onSaved(result.trip, result.bannerStopped);
      toast.success(`Trip saved.${result.bannerStopped ? " The floating banner about it was switched off." : ""}`);
      return result.trip;
    } catch (cause) {
      toast.error(reason(cause, "Nothing was saved. Check your internet connection and try again."));
      // The other person's changes show at once, with these edits still on top.
      if (cause instanceof TravelApiError && cause.status === 409 && saved) onReload();
      return null;
    } finally {
      setBusy("");
    }
  }

  useImperativeHandle(ref, () => ({
    leave(then) {
      if (busy) return;
      const go = () => { keepUnsavedWork(storage, null); then(); };
      if (!changed) return go();
      setQuestion({
        title: saved ? "Save your changes?" : "Save this new trip?", text: saved ? "You changed this trip and have not saved it." : "It has not been saved yet.",
        back: "Keep editing", other: { label: "Leave without saving", run: go }, confirm: "Save and go on", run: async () => { if (await save()) go(); },
      });
    },
  }));

  function choosePackage(slug: string) {
    const next = packages.find((p) => p.slug === slug);
    // A new trip follows its package; a saved one keeps the price and dates people have seen.
    if (saved || !next) return edit({ packageSlug: slug });
    edit({ packageSlug: slug, price: next.price ? String(next.price) : "", ...(draft.startDate ? { endDate: plusDays(draft.startDate, next.nights) } : {}) });
  }

  function switchPlan(ownPlan: boolean) {
    // Start from the package's plan, so only the differences need typing.
    const start = ownPlan && pkg && !draft.customItinerary.length ? packageTripPlan(pkg, draft.startDate, draft.endDate) : null;
    edit({ ownPlan, ...(start ? { customItinerary: structuredClone(start.itinerary), inclusions: [...start.inclusions], exclusions: [...start.exclusions] } : {}) });
  }

  async function putInBanner(on: boolean) {
    if (!saved || busy) return;
    setBusy("banner");
    const left = openSeats(saved);
    const data: FloatingBannerConfig = on ? {
      id: bannerId(saved.id), enabled: true, departureId: saved.id,
      badge: left ? `${left}/${saved.seatsTotal} seats left` : "Sold out", title,
      description: `Leaves ${formatDay(saved.startDate)}${saved.from ? ` from ${saved.from}` : ""}. Read the trip rules and block your seats.`,
      image: savedPkg?.image || "/media/manali.webp", ctaLabel: "View trip", href: `/upcoming/${saved.id}`, updatedAt: new Date().toISOString(),
    } : { ...banner!, enabled: false, updatedAt: new Date().toISOString() };
    try {
      await postTravel("cms", { key: "floating_banner", data });
      onBannerChanged();
      toast.success(on ? "The trip is in the floating banner" : "The floating banner is switched off");
    } catch (cause) {
      toast.error(reason(cause, "The banner was not changed. Check your internet connection and try again."));
    } finally {
      setBusy("");
    }
  }

  async function remove() {
    if (!saved) return;
    setBusy("delete");
    try {
      await travelApi(`schedule?id=${encodeURIComponent(saved.id)}`, { method: "DELETE" });
      keepUnsavedWork(storage, null);
      toast.success("Trip deleted");
      onDeleted(saved.id);
    } catch (cause) {
      toast.error(reason(cause, "The trip was not deleted. Check your internet connection and try again."));
    } finally {
      setBusy("");
    }
  }

  const copyLink = () => navigator.clipboard.writeText(`${window.location.origin}/upcoming/${trip.id}`).then(() => toast.success("Link copied"), () => toast.error("The link could not be copied."));
  const invalid = (key: keyof TripDraft) => ({ "aria-invalid": problems[key] ? true : undefined });

  return (
    <>
      <div ref={body} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
        <header>
          <SheetTitle render={<h2 />} className="font-display text-2xl font-bold break-words">{title}</SheetTitle>
          <SheetDescription className="mt-1 text-sm text-[var(--cb-muted)]">
            {saved ? `${formatDays(saved.startDate, tripEnd(saved, savedPkg))}${saved.from ? `, from ${saved.from}` : ""}` : "It stays hidden until you put it on the website."}
          </SheetDescription>
          {saved && (
            <div className="mt-3 flex flex-wrap gap-2">
              {live && <a href={`/upcoming/${saved.id}`} target="_blank" rel="noreferrer" className="cb-btn"><ExternalLink className="size-4" /> View on website</a>}
              {live && <button type="button" onClick={() => void copyLink()} className="cb-btn"><Link2 className="size-4" /> Copy link</button>}
              <button type="button" onClick={() => leave(() => onCopy(saved))} className="cb-btn"><Copy className="size-4" /> Copy for a new date</button>
            </div>
          )}
        </header>

        {saved && <People trip={saved} onOpen={onOpenBooking} />}

        <Pane title="On the website">
          <div role="group" aria-label="On the website" className="mt-3 flex flex-wrap gap-2">
            {SHOW.map(({ id, label }) => (
              <button key={id} type="button" aria-pressed={draft.show === id} onClick={() => edit({ show: id })} className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition", FOCUS, draft.show === id ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "bg-[var(--cb-well)] hover:bg-[var(--cb-line-2)]")}>
                {draft.show === id && <Check className="size-4" aria-hidden="true" />}{label}
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm text-[var(--cb-muted)]">{SHOW.find((s) => s.id === draft.show)!.note}</p>
          {draft.show !== "hidden" && pkg && !pkg.published && <Notice tone="warn" className="mt-3">Visitors can&apos;t see this trip yet, because its tour package is hidden. Show {pkg.title} in Tour packages.</Notice>}
          {draft.show !== "hidden" && saved && saved.startDate < today && draft.startDate === saved.startDate && <Notice tone="plain" className="mt-3">The trip has left, so visitors no longer see it.</Notice>}
          {draft.show === "hidden" && online > 0 && <Notice tone="plain" className="mt-3">People who booked keep their seats. They are not told that it is hidden.</Notice>}
        </Pane>

        <Pane title="Trip">
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Field label="Tour package" error={problems.packageSlug} className="sm:col-span-2">
              <select {...invalid("packageSlug")} value={draft.packageSlug} disabled={online > 0} onChange={(e) => choosePackage(e.target.value)} className={cn(SELECT, "disabled:opacity-70")}>
                {!pkg && <option value={draft.packageSlug}>{draft.packageSlug ? "This package no longer exists" : "Choose a package"}</option>}
                {packages.map((p) => <option key={p.slug} value={p.slug}>{p.title}, {p.durationLabel}{p.published ? "" : " (hidden)"}</option>)}
              </select>
            </Field>
            <Field label="Trip name" optional className="sm:col-span-2"><Input maxLength={160} value={draft.title} onChange={(e) => edit({ title: e.target.value })} placeholder={pkg?.title ?? "Christmas trip to Kashmir"} className={FIELD} /></Field>
            <Field label="Leaves on" error={problems.startDate}><Input {...invalid("startDate")} type="date" value={draft.startDate} min={saved && saved.startDate < today ? undefined : today} disabled={online > 0} onChange={(e) => edit(moveStart(draft, e.target.value, nights ?? pkg?.nights ?? 0))} className={FIELD} /></Field>
            <Field label="Returns on" error={problems.endDate}><Input {...invalid("endDate")} type="date" value={draft.endDate} min={draft.startDate || undefined} onChange={(e) => edit({ endDate: e.target.value })} className={FIELD} /></Field>
            {(online > 0 || length > 0) && (
              <p className="-mt-1 text-[13px] text-[var(--cb-muted)] sm:col-span-2">
                {length > 0 && `${tripLength(draft.startDate, draft.endDate)}. `}
                {online > 0 && "People have booked, so the package and leaving day can't change. Copy the trip for another date."}
              </p>
            )}
            <Field label="Leaving from" optional><Input maxLength={120} value={draft.from} onChange={(e) => edit({ from: e.target.value })} placeholder="Chennai" className={FIELD} /></Field>
            <Field label="Meeting point and time" optional><Input maxLength={240} value={draft.meetingPoint} onChange={(e) => edit({ meetingPoint: e.target.value })} placeholder="Koyambedu bus stand, 9:00 pm" className={FIELD} /></Field>
            <Field label="Short note for visitors" optional className="sm:col-span-2"><Textarea rows={2} maxLength={300} value={draft.note} onChange={(e) => edit({ note: e.target.value })} placeholder="Flights are extra. Good for solo travellers and couples." className="mt-1 text-sm font-normal" /></Field>
          </div>
        </Pane>

        <Pane title="Seats and price">
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Field label="Price per person (₹)" error={problems.price}><Input {...invalid("price")} inputMode="numeric" value={draft.price} onChange={(e) => edit({ price: e.target.value })} placeholder="Empty shows “On request”" className={FIELD} /></Field>
            <Field label="Seats in total" error={problems.seatsTotal}><Input {...invalid("seatsTotal")} inputMode="numeric" value={draft.seatsTotal} onChange={(e) => edit({ seatsTotal: e.target.value })} className={FIELD} /></Field>
            <Field label="Booked by phone or in the office" error={problems.seatsBooked}><Input {...invalid("seatsBooked")} inputMode="numeric" value={draft.seatsBooked} onChange={(e) => edit({ seatsBooked: e.target.value })} className={FIELD} /></Field>
            <Field label="Hours to keep blocked seats" error={problems.holdHours}><Input {...invalid("holdHours")} inputMode="numeric" value={draft.holdHours} onChange={(e) => edit({ holdHours: e.target.value })} className={FIELD} /></Field>
          </div>
          <p className="mt-3 text-[13px] text-[var(--cb-muted)]">Website bookings are counted by themselves. Add only seats sold another way. When the hours run out, a booking that is not confirmed is cancelled and its seats are free again.</p>
          {online > 0 && (draft.price !== before.price || draft.holdHours !== before.holdHours) && <Notice tone="plain" className="mt-3">This is for new bookings. People who already booked keep their price and time.</Notice>}
        </Pane>

        <Pane title="Who can join, and the rules">
          <div role="group" aria-label="Who can join" className="mt-3 flex flex-wrap gap-2">
            {TRAVELLER_TYPES.map((type) => {
              const on = draft.travellerTypes.includes(type);
              return <button key={type} type="button" aria-pressed={on} {...invalid("travellerTypes")} onClick={() => edit({ travellerTypes: on ? draft.travellerTypes.filter((t) => t !== type) : [...draft.travellerTypes, type] })} className={cn("inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition", FOCUS, on ? "bg-[var(--cb-pill)] text-[var(--cb-on-pill)]" : "bg-[var(--cb-well)] hover:bg-[var(--cb-line-2)]")}>{on && <Check className="size-4" aria-hidden="true" />}{type}</button>;
            })}
          </div>
          {problems.travellerTypes && <p role="alert" className="mt-1 text-[13px] font-medium text-[var(--cb-down)]">{problems.travellerTypes}</p>}
          <div className="mt-4 space-y-4">
            <div>
              <Lines label="Trip rules" rows={6} value={draft.rules} onChange={(rules) => edit({ rules })} placeholder="Empty shows our general group trip rules" />
              {problems.rules && <p role="alert" data-problem tabIndex={-1} className="mt-1 text-[13px] font-medium text-[var(--cb-down)]">{problems.rules}</p>}
              {draft.rules.join("\n") !== USUAL_TRIP_RULES.join("\n") && (
                <button type="button" className="cb-btn cb-btn-sm mt-2" onClick={() => (draft.rules.some((r) => r.trim()) ? setQuestion({ title: "Use the usual rules?", text: "They replace the rules written here. Nothing changes on the website until you save.", confirm: "Use the usual rules", run: () => edit({ rules: USUAL_TRIP_RULES }) }) : edit({ rules: USUAL_TRIP_RULES }))}>Use the usual rules</button>
              )}
            </div>
            <Field label="Payment and cancellation note" optional><Textarea rows={3} maxLength={600} value={draft.cancellationNote} onChange={(e) => edit({ cancellationNote: e.target.value })} className="mt-1 text-sm font-normal" /></Field>
            {wrongHours && <Notice tone="warn">The text above says {wrongHours} hours, but blocked seats are kept for {draft.holdHours || "?"}. Change one of them.</Notice>}
          </div>
        </Pane>

        <Pane title="Day plan">
          <label className="mt-3 flex items-center justify-between gap-3 text-sm font-medium">Write a different plan for this trip <Switch checked={draft.ownPlan} disabled={!pkg} onCheckedChange={switchPlan} /></label>
          {!draft.ownPlan && <p className="mt-2 text-sm text-[var(--cb-muted)]">Visitors see the day plan of the tour package.{before.ownPlan && " Saving removes the plan written for this trip."}</p>}
          {plan > 0 && length > 0 && plan !== length && <Notice tone="warn" className="mt-3">The plan has {plan} {plan === 1 ? "day" : "days"}, but the dates are {length} {length === 1 ? "day" : "days"}.{!draft.ownPlan && " Write a different plan for this trip, or change the dates."}</Notice>}
          {draft.ownPlan && draft.packageSlug !== before.packageSlug && before.ownPlan && <Notice tone="warn" className="mt-3">You changed the package. Check that this plan still fits.</Notice>}
          {problems.customItinerary && <p role="alert" data-problem tabIndex={-1} className="mt-2 text-[13px] font-medium text-[var(--cb-down)]">{problems.customItinerary}</p>}
          {draft.ownPlan && (
            <div className="mt-4 grid gap-4">
              <StandardDays days={draft.customItinerary} onChange={(customItinerary) => edit({ customItinerary })} />
              <Lines label="Included" value={draft.inclusions} onChange={(inclusions) => edit({ inclusions })} />
              <Lines label="Not included" value={draft.exclusions} onChange={(exclusions) => edit({ exclusions })} />
            </div>
          )}
        </Pane>

        {saved && can("website") && (
          <Pane title="Floating banner">
            <p className="mt-1 text-sm text-[var(--cb-muted)]">
              {inBanner ? "This trip is in the banner on every page of the website. Its seats update by themselves." : live ? "A small card about this trip on every page of the website." : "Put the trip on the website first. Then it can go in the banner."}
            </p>
            {(inBanner || live) && (
              <div className="mt-3 flex flex-wrap gap-2">
                {live && (
                  <button type="button" disabled={busy !== "" || changed} className="cb-btn disabled:opacity-50" onClick={() => setQuestion({
                    title: inBanner ? "Show the banner again?" : "Put this trip in the banner?",
                    text: inBanner ? "It is written again from the trip, and people who closed it see it once more." : banner ? `It replaces the banner that is on now: “${banner.title}”. Visitors see it at once.` : "Visitors see it at once.",
                    confirm: inBanner ? "Show again" : "Put in banner", run: () => putInBanner(true),
                  })}><Megaphone className="size-4" /> {inBanner ? "Show it again to everyone" : "Put in the banner"}</button>
                )}
                {inBanner && <button type="button" disabled={busy !== ""} onClick={() => void putInBanner(false)} className="cb-btn disabled:opacity-50">Take off the banner</button>}
              </div>
            )}
            {live && changed && <p className="mt-2 text-[13px] text-[var(--cb-muted)]">Save your changes first.</p>}
          </Pane>
        )}

        {saved && can("delete") && <button type="button" disabled={busy !== ""} onClick={() => setQuestion({ title: `Delete ${title}?`, text: "It is removed for good. A trip that has bookings can't be deleted, only hidden.", confirm: "Delete trip", run: remove })} className="cb-btn text-[var(--cb-down)] disabled:opacity-60"><Trash2 className="size-4" /> Delete trip</button>}
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[var(--cb-line)] bg-[var(--cb-float)] px-4 py-3 sm:px-5">
        <p role="status" className={cn("text-sm font-medium", changed || !saved ? "text-[var(--cb-warn)]" : "text-[var(--cb-muted)]")}>{changed || !saved ? "Not saved yet" : "All changes are saved"}</p>
        <button type="button" onClick={() => void save()} disabled={busy !== "" || (Boolean(saved) && !changed)} className="cb-btn cb-btn-ink disabled:opacity-50">{busy === "save" ? "Saving…" : saved ? "Save changes" : "Save trip"}</button>
      </div>
      <AskDialog question={question} onClose={() => setQuestion(null)} />
    </>
  );
}

const ON_TRIP = ["held", "confirmed", "paid", "completed"];

async function loadBookings(id: string, signal: AbortSignal): Promise<TravelRequest[]> {
  const all: TravelRequest[] = [];
  for (;;) {
    const page = await travelApi<{ requests: TravelRequest[]; hasMore: boolean }>(`departure-bookings?id=${encodeURIComponent(id)}&offset=${all.length}`, { signal });
    all.push(...page.requests);
    if (!page.hasMore || !page.requests.length) return all;
  }
}

function People({ trip, onOpen }: { trip: PublishedDeparture; onOpen: (booking: TravelRequest) => void }) {
  const [bookings, setBookings] = useState<TravelRequest[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [others, setOthers] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    loadBookings(trip.id, controller.signal)
      .then((all) => { setBookings(all); setFailed(false); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [trip.id, attempt]);

  const going = bookings?.filter((b) => ON_TRIP.includes(b.row.status)) ?? [];
  const rest = bookings?.filter((b) => !ON_TRIP.includes(b.row.status)) ?? [];
  const free = Math.max(0, trip.seatsTotal - trip.seatsBooked - trip.websiteSeats);
  let content: ReactNode;
  if (failed) content = <div role="alert" className="mt-3"><Notice tone="bad">The bookings could not be loaded. <button type="button" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }} className="font-semibold underline">Try again</button></Notice></div>;
  else if (!bookings) content = <ListSkeleton count={2} label="Loading bookings…" className="mt-3" />;
  else content = (
    <>
      {going.length > 0 ? <ul className="mt-2 divide-y divide-[var(--cb-line)]">{going.map((b) => <Person key={b.row.reference} booking={b} onOpen={onOpen} />)}</ul> : <p className="mt-2 text-sm text-[var(--cb-muted)]">Nobody has booked on the website yet.</p>}
      {rest.length > 0 && <button type="button" aria-expanded={others} onClick={() => setOthers(!others)} className="cb-btn cb-btn-sm mt-3">{others ? "Hide" : "Show"} {rest.length} not going</button>}
      {others && <ul className="mt-2 divide-y divide-[var(--cb-line)]">{rest.map((b) => <Person key={b.row.reference} booking={b} onOpen={onOpen} />)}</ul>}
    </>
  );

  return (
    <Pane title="Bookings">
      <p className="mt-1 text-sm"><strong className="font-semibold">{free} of {trip.seatsTotal} seats free.</strong> <span className="text-[var(--cb-muted)]">{trip.websiteSeats} booked on the website, {trip.seatsBooked} by phone or in the office.</span></p>
      {content}
    </Pane>
  );
}

function Person({ booking, onOpen }: { booking: TravelRequest; onOpen: (booking: TravelRequest) => void }) {
  if (booking.kind !== "booking") return null;
  const { row } = booking;
  const seats = row.adults + row.children;
  const { paid, total } = paymentSummary(booking);
  const until = holdEndsAt(booking);
  return (
    <li>
      <button type="button" onClick={() => onOpen(booking)} className={cn("flex w-full items-center justify-between gap-3 rounded-lg py-3 text-left", FOCUS)}>
        <span className="min-w-0">
          <span className="block text-sm font-semibold break-words">{row.lead.name || row.reference}</span>
          <span className="block text-[13px] text-[var(--cb-muted)]">{seats} {seats === 1 ? "seat" : "seats"} · {requestStatusLabels[row.status]}{until && ` until ${formatDayTime(until)}`}</span>
          {total !== null && ON_TRIP.includes(row.status) && <span className="block text-[13px] text-[var(--cb-muted)]">{formatINR(paid)} paid of {formatINR(total)}</span>}
        </span>
        <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-[var(--cb-muted)]" />
      </button>
    </li>
  );
}
