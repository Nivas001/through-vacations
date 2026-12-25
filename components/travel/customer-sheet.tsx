"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Award, Copy, Mail, MessageCircle, Phone, X } from "lucide-react";
import { toast } from "sonner";
import { ListSkeleton } from "@/components/ui/loading-skeletons";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { formatIndianPhoneDisplay, toWhatsAppDigits } from "@/lib/phone";
import { formatINR } from "@/lib/site";
import { ACHIEVEMENT_CATALOG } from "@/lib/travel/achievements";
import { paymentSummary } from "@/lib/travel/booking";
import { postTravel, travelApi, TravelApiError } from "@/lib/travel/client";
import { customerMoney, customerName } from "@/lib/travel/customers";
import { formatDay } from "@/lib/travel/dates";
import { requestStatusLabels, type CustomerSummary, type TravelRequest } from "@/lib/travel/types";
import { cn } from "@/lib/utils";
import { AskDialog, FOCUS, Notice, Pane, type Question } from "./booking/parts";

export const customerWhatsApp = (c: CustomerSummary) =>
  `https://wa.me/${toWhatsAppDigits(c.phone)}?text=${encodeURIComponent(`Hi${c.name.trim() ? ` ${c.name.trim()}` : ""}, greetings from Through Vacations!`)}`;

export function CustomerSheet({ customer, hidden, onAchievements, onOpenTrip, onClose }: {
  customer: CustomerSummary | null;
  /** True while one of their bookings is open on top. */
  hidden: boolean;
  onAchievements: (id: string, slugs: string[]) => void;
  onOpenTrip: (trip: TravelRequest) => void;
  onClose: () => void;
}) {
  return (
    <Sheet open={Boolean(customer) && !hidden} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent showCloseButton={false} className="gap-0 bg-[var(--cb-bg)] p-0 text-[var(--cb-text)] data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        <div className="flex shrink-0 border-b border-[var(--cb-line)] bg-[var(--cb-float)] px-3 py-2.5 sm:px-5">
          <button type="button" onClick={onClose} className="cb-btn"><X className="size-4" /> Close</button>
        </div>
        {customer && !hidden && <CustomerDetails key={customer.id} customer={customer} onAchievements={onAchievements} onOpenTrip={onOpenTrip} />}
      </SheetContent>
    </Sheet>
  );
}

function CustomerDetails({ customer, onAchievements, onOpenTrip }: { customer: CustomerSummary; onAchievements: (id: string, slugs: string[]) => void; onOpenTrip: (trip: TravelRequest) => void }) {
  const [trips, setTrips] = useState<TravelRequest[] | null>(null);
  const [more, setMore] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [giving, setGiving] = useState(false);
  const [busy, setBusy] = useState("");
  const [question, setQuestion] = useState<Question | null>(null);
  const name = customerName(customer);

  useEffect(() => {
    const controller = new AbortController();
    travelApi<{ requests: TravelRequest[]; hasMore: boolean }>(`customer-trips?id=${encodeURIComponent(customer.id)}`, { signal: controller.signal })
      .then((data) => { setTrips(data.requests); setMore(data.hasMore); setFailed(false); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [customer.id, attempt]);

  async function change(slug: string, action: "grant" | "revoke", title: string) {
    if (busy) return;
    setBusy(slug);
    try {
      const { achievements } = await postTravel<{ achievements: { slug: string }[] }>("achievements", { action, targetUserId: customer.id, slug });
      onAchievements(customer.id, achievements.map((a) => a.slug));
      toast.success(action === "grant" ? `${title} given to ${name}` : `${title} taken away`);
    } catch (cause) {
      toast.error(cause instanceof TravelApiError ? cause.message : "Nothing was changed. Check your internet connection and try again.");
    } finally {
      setBusy("");
    }
  }

  const copy = (value: string, what: string) => navigator.clipboard.writeText(value).then(() => toast.success(`${what} copied`), () => toast.error(`The ${what.toLowerCase()} could not be copied.`));
  const has = ACHIEVEMENT_CATALOG.filter((a) => customer.achievements.includes(a.slug));
  const rest = ACHIEVEMENT_CATALOG.filter((a) => !customer.achievements.includes(a.slug));
  const money = trips && customerMoney(trips);

  return (
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
      <header>
        <SheetTitle render={<h2 />} className="font-display text-2xl font-bold break-words">{name}</SheetTitle>
        <SheetDescription className="mt-1 text-sm text-[var(--cb-muted)]">{[customer.city, `Joined ${formatDay(new Date(customer.createdAt).toISOString())}`].filter(Boolean).join(" · ")}</SheetDescription>
        <button type="button" onClick={() => void copy(customer.email, "Email")} aria-label={`Copy email ${customer.email}`} className={cn("-ml-1 mt-0.5 inline-flex min-h-7 max-w-full items-center gap-1.5 rounded px-1 text-sm text-[var(--cb-muted)] hover:text-[var(--cb-text)]", FOCUS)}><span className="truncate">{customer.email}</span> <Copy className="size-3.5 shrink-0" /></button>
        <div className="mt-2 flex flex-wrap gap-2">
          {customer.phone && <a href={`tel:${customer.phone}`} className="cb-btn cb-btn-ink"><Phone className="size-4" /> {formatIndianPhoneDisplay(customer.phone)}</a>}
          {customer.phone && <a href={customerWhatsApp(customer)} target="_blank" rel="noreferrer" className="cb-btn"><MessageCircle className="size-4" /> WhatsApp</a>}
          <a href={`mailto:${customer.email}`} className="cb-btn"><Mail className="size-4" /> Email</a>
          {customer.phone && <button type="button" onClick={() => void copy(formatIndianPhoneDisplay(customer.phone), "Phone number")} className="cb-btn"><Copy className="size-4" /> Copy number</button>}
        </div>
        {!customer.phone && <p className="mt-2 text-sm text-[var(--cb-muted)]">No phone number in their account.</p>}
      </header>

      <Pane title="Trips">
        {failed ? <div role="alert" className="mt-3"><Notice tone="bad">Their trips could not be loaded. <button type="button" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }} className="font-semibold underline">Try again</button></Notice></div>
          : !trips || !money ? <ListSkeleton count={2} label="Loading their trips…" className="mt-3" />
            : trips.length === 0 ? <p className="mt-2 text-sm text-[var(--cb-muted)]">No bookings or quote requests yet.</p> : (
              <>
                <p className="mt-1 text-sm text-[var(--cb-muted)]">{formatINR(money.paid)} received{money.due > 0 ? `, ${formatINR(money.due)} still to pay` : ""}</p>
                <ul className="mt-3 divide-y divide-[var(--cb-line)]">
                  {trips.map((trip) => {
                    const booking = trip.kind === "booking";
                    const { paid, total } = paymentSummary(trip);
                    return (
                      <li key={trip.row.reference}>
                        <button type="button" onClick={() => onOpenTrip(trip)} className={cn("flex w-full items-center justify-between gap-3 rounded-lg py-3 text-left", FOCUS)}>
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold break-words">{booking ? trip.row.packageTitle : trip.row.destinations}</span>
                            <span className="block text-[13px] text-[var(--cb-muted)]">{booking ? formatDay(trip.row.startDate) : `Quote request, ${trip.row.dates ? formatDay(trip.row.dates) : "dates not decided"}`} · {requestStatusLabels[trip.row.status]}</span>
                            {total !== null && (paid > 0 || !["cancelled", "closed"].includes(trip.row.status)) && <span className="block text-[13px] text-[var(--cb-muted)]">{formatINR(paid)} paid of {formatINR(total)}</span>}
                          </span>
                          <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-[var(--cb-muted)]" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {more && <p className="mt-2 text-[13px] text-[var(--cb-muted)]">The newest 50 are shown.</p>}
              </>
            )}
      </Pane>

      <Pane title={`Achievements (${has.length})`}>
        <p className="mt-1 text-sm text-[var(--cb-muted)]">Collectable cards in their profile. Most are given automatically. No email is sent.</p>
        {has.length > 0 && (
          <ul className="mt-3 divide-y divide-[var(--cb-line)]">
            {has.map((a) => (
              <li key={a.slug} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0"><span className="block text-sm font-semibold">{a.name}</span><span className="block text-[13px] text-[var(--cb-muted)]">{a.unlock}</span></span>
                <button type="button" disabled={busy !== ""} onClick={() => setQuestion({ title: `Take away ${a.name}?`, text: `It disappears from ${name}'s profile and is not given again automatically. You can give it back here.`, confirm: "Take away", run: () => change(a.slug, "revoke", a.name) })} className="cb-btn cb-btn-sm shrink-0 disabled:opacity-60" aria-label={`Take away ${a.name}`}>Take away</button>
              </li>
            ))}
          </ul>
        )}
        {rest.length > 0 && <button type="button" aria-expanded={giving} onClick={() => setGiving(!giving)} className="cb-btn mt-3"><Award className="size-4" /> {giving ? "Hide the others" : "Give an achievement"}</button>}
        {giving && (
          <ul className="mt-3 divide-y divide-[var(--cb-line)] border-t border-[var(--cb-line)]">
            {rest.map((a) => (
              <li key={a.slug} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0"><span className="block text-sm font-semibold">{a.name}</span><span className="block text-[13px] text-[var(--cb-muted)]">{a.unlock}</span></span>
                <button type="button" disabled={busy !== ""} onClick={() => void change(a.slug, "grant", a.name)} className="cb-btn cb-btn-sm shrink-0 disabled:opacity-60" aria-label={`Give ${a.name}`}>{busy === a.slug ? "Saving…" : "Give"}</button>
              </li>
            ))}
          </ul>
        )}
      </Pane>
      <AskDialog question={question} onClose={() => setQuestion(null)} />
    </div>
  );
}
