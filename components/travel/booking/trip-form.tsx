"use client";

import { useId, type ReactNode } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { IndiaPhoneInput } from "@/components/ui/india-phone-input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatINR } from "@/lib/site";
import { paymentSummary } from "@/lib/travel/booking";
import { DEFAULT_STRANGER_TRIP_RULES, type ConfirmedVoucher, type TravelRequest } from "@/lib/travel/types";
import { cn } from "@/lib/utils";
import { blankDay, blankHotel, blankTransport, blankVoucher, isFilled, type TripDraft } from "./draft";
import { FIELD, Field, FOCUS, Notice, SELECT, type Question } from "./parts";

export type SectionId = "message" | "hotels" | "transport" | "contact" | "days" | "documents" | "rules" | "packing";

/** Which section holds a field, so a problem can open it. */
export function sectionOf(problem: string): SectionId {
  const sections: Record<string, SectionId> = { welcomeNote: "message", hotels: "hotels", transport: "transport", coordinator: "contact", finalItinerary: "days", vouchers: "documents", rulesAndNotes: "rules", packingChecklist: "packing" };
  return sections[problem.split(".")[0]] ?? "message";
}

const DOCUMENT_TYPES: Record<ConfirmedVoucher["category"], string> = { ticket: "Ticket", hotel: "Hotel", itinerary: "Day plan", invoice: "Invoice", other: "Other" };

type RowField = { key: string; label: string; placeholder?: string; optional?: boolean; wide?: boolean; long?: boolean; choices?: Record<string, string> };
const HOTEL: RowField[] = [
  { key: "name", label: "Hotel name", placeholder: "e.g. Snow Valley Resorts" },
  { key: "city", label: "City or area", placeholder: "e.g. Old Manali" },
  { key: "checkIn", label: "Check-in", placeholder: "e.g. 14 Jan, 12 pm" },
  { key: "checkOut", label: "Check-out", placeholder: "e.g. 16 Jan, 11 am" },
  { key: "roomType", label: "Room type", placeholder: "e.g. Deluxe double" },
  { key: "confirmationNo", label: "Hotel booking number", optional: true },
  { key: "mapUrl", label: "Google Maps link", optional: true, wide: true, placeholder: "Paste the link here" },
];
const TRANSPORT: RowField[] = [
  { key: "mode", label: "Type of transport", placeholder: "e.g. Volvo bus, flight, private cab" },
  { key: "flightOrTrainNo", label: "Flight, train or vehicle number", optional: true, placeholder: "e.g. 6E 2041" },
  { key: "pickupPoint", label: "Pickup point", placeholder: "e.g. Majnu Ka Tilla, gate 2" },
  { key: "reportingTime", label: "Time to be there", placeholder: "e.g. 13 Jan, 6:30 pm" },
  { key: "details", label: "Notes", optional: true, wide: true, long: true, placeholder: "e.g. Seat numbers, driver's name, luggage" },
];
const DAY: RowField[] = [
  { key: "title", label: "Title", wide: true, placeholder: "e.g. Arrive and visit Solang Valley" },
  { key: "description", label: "Plan and timings", wide: true, long: true },
  { key: "meals", label: "Meals", optional: true, placeholder: "e.g. Breakfast and dinner" },
  { key: "overnight", label: "Overnight stay", optional: true, placeholder: "e.g. Manali" },
];
const DOCUMENT: RowField[] = [
  { key: "label", label: "Name", placeholder: "e.g. Hotel voucher" },
  { key: "category", label: "Type", choices: DOCUMENT_TYPES },
  { key: "url", label: "Link", wide: true, placeholder: "Paste a Google Drive or other link" },
];

function Rows<T extends object>({ list, noun, rows, fields, problems, blank, ask, onChange }: {
  /** The field name in the saved details, used to find each row's problems. */
  list: string;
  noun: string;
  rows: T[];
  fields: RowField[];
  problems: Record<string, string>;
  blank: () => T;
  ask: (question: Question) => void;
  onChange: (rows: T[]) => void;
}) {
  const set = (index: number, key: string, value: string) => onChange(rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  const drop = (index: number) => onChange(rows.filter((_, i) => i !== index));
  const remove = (index: number) => {
    if (!isFilled(rows[index])) return drop(index);
    ask({ title: `Remove ${noun.toLowerCase()} ${index + 1}?`, text: "What you typed for it goes too. The customer keeps seeing the old version until you save.", confirm: "Remove", run: () => drop(index) });
  };
  return (
    <div className="space-y-3">
      {rows.map((row, i) => (
        <fieldset key={i} className="rounded-2xl bg-[var(--cb-well)] p-4">
          <legend className="sr-only">{noun} {i + 1}</legend>
          <div className="mb-3 flex items-center justify-between gap-2">
            <p aria-hidden="true" className="text-sm font-bold">{noun} {i + 1}</p>
            <button type="button" onClick={() => remove(i)} aria-label={`Remove ${noun.toLowerCase()} ${i + 1}`} className={cn("rounded px-1 py-1 text-[13px] font-semibold text-[var(--cb-down)] underline underline-offset-2", FOCUS)}>Remove</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map(({ key, label, placeholder, optional, wide, long, choices }) => {
              const value = String((row as Record<string, unknown>)[key] ?? "");
              const error = problems[`${list}.${i}.${key}`];
              const shared = { value, placeholder, "aria-invalid": Boolean(error) };
              return (
                <Field key={key} label={label} optional={optional} error={error} className={wide ? "sm:col-span-2" : undefined}>
                  {choices ? <select value={value} onChange={(e) => set(i, key, e.target.value)} className={SELECT}>{Object.entries(choices).map(([v, text]) => <option key={v} value={v}>{text}</option>)}</select>
                    : long ? <Textarea {...shared} rows={2} onChange={(e) => set(i, key, e.target.value)} className="mt-1 text-sm font-normal" />
                      : <Input {...shared} onChange={(e) => set(i, key, e.target.value)} className={FIELD} />}
                </Field>
              );
            })}
          </div>
        </fieldset>
      ))}
      {problems[list] && <p role="alert" className="text-sm font-medium text-[var(--cb-down)]">{problems[list]}</p>}
      <button type="button" onClick={() => onChange([...rows, blank()])} className="cb-btn"><Plus className="size-4" /> {rows.length ? `Add another ${noun.toLowerCase()}` : `Add ${noun.toLowerCase()}`}</button>
    </div>
  );
}

function Section({ title, summary, filled, wrong, open, onToggle, children }: { title: string; summary: string; filled: boolean; wrong: boolean; open: boolean; onToggle: () => void; children: ReactNode }) {
  const panel = useId();
  return (
    <section aria-label={title} className="border-t border-[var(--cb-line)] first:border-t-0">
      <h3>
        <button type="button" aria-expanded={open} aria-controls={panel} onClick={onToggle} className={cn("flex min-h-[60px] w-full items-center gap-3 px-4 py-3 text-left sm:px-6", FOCUS, "focus-visible:-outline-offset-2")}>
          <span className="min-w-0 flex-1 sm:flex sm:items-baseline sm:gap-3">
            <span className="block shrink-0 text-base font-semibold sm:w-48">{title}</span>
            <span className={cn("block truncate font-sans text-sm tracking-normal", wrong ? "font-semibold text-[var(--cb-down)]" : filled ? "font-medium text-[var(--cb-text)]" : "font-normal text-[var(--cb-muted)]")}>{wrong ? "Needs a change" : open ? "" : summary}</span>
          </span>
          <ChevronDown aria-hidden="true" className={cn("size-5 shrink-0 text-[var(--cb-muted)] transition-transform", open && "rotate-180")} />
        </button>
      </h3>
      {open && <div id={panel} className="px-4 pb-5 sm:px-6">{children}</div>}
    </section>
  );
}

export function TripForm({ trip, draft, change, problems, open, setOpen, ask, canFillDays, onFillDays, filling }: {
  trip: TravelRequest;
  draft: TripDraft;
  change: (patch: Partial<TripDraft>) => void;
  problems: Record<string, string>;
  open: SectionId[];
  setOpen: (open: SectionId[]) => void;
  ask: (question: Question) => void;
  canFillDays: boolean;
  onFillDays: () => void;
  filling: boolean;
}) {
  const contact = trip.kind === "booking" ? trip.row.lead : trip.row;
  const title = trip.kind === "booking" ? trip.row.packageTitle : trip.row.destinations;
  const { agreed, balance } = paymentSummary(trip);
  const inTrouble = new Set(Object.keys(problems).map(sectionOf));
  const count = (rows: object[], one: string, many: string) => { const n = rows.filter(isFilled).length; return n ? `${n} ${n === 1 ? one : many}` : "Nothing yet"; };
  const lineCount = (text: string) => text.split("\n").filter((l) => l.trim()).length;
  const listed = (text: string) => { const n = lineCount(text); return n ? `${n} ${n === 1 ? "line" : "lines"}` : "Nothing yet"; };

  const messages = [
    { label: "Booking confirmed", text: `Hi ${contact.name}! Your booking for ${title} (${trip.row.reference}) is confirmed. Your hotel, pickup and trip details are below.` },
    { label: "Balance reminder", text: `Hi ${contact.name}, thank you for booking ${title} (${trip.row.reference}). ${agreed !== null && balance ? `Your remaining balance of ${formatINR(balance)} can be paid before departure.` : "Please message us if you need any help before departure."}` },
    { label: "Before departure", text: `All set for ${title}! Please check your pickup point, reporting time and contact person below. Carry your original photo ID and reach 30 minutes before departure.` },
  ];
  /** Puts ready-made text in, asking first when it would replace something the team wrote. */
  const replace = (key: "welcomeNote" | "rules", text: string) => {
    if (!draft[key].trim() || draft[key] === text) return change({ [key]: text });
    ask({ title: "Replace what is there?", text: "The text you have now will be replaced.", confirm: "Replace", run: () => change({ [key]: text }) });
  };

  const section = (id: SectionId, name: string, summary: string, body: ReactNode) => (
    <Section title={name} summary={summary} filled={summary !== "Nothing yet"} wrong={inTrouble.has(id)} open={open.includes(id)} onToggle={() => setOpen(open.includes(id) ? open.filter((x) => x !== id) : [...open, id])}>{body}</Section>
  );

  return (
    <div className="space-y-4">
      <div className="cb-pane p-4 sm:px-6">
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span>
            <span className="block text-base font-semibold">Show these details to the customer</span>
            <span className="block text-sm text-[var(--cb-muted)]">{draft.publishedToProfile ? "They see them in their account, under Active trips, once you save." : "Hidden. Only the team can see them."}</span>
          </span>
          <Switch checked={draft.publishedToProfile} onCheckedChange={(on) => change({ publishedToProfile: on })} />
        </label>
        {trip.hasAccount === false && <Notice tone="warn" className="mt-3">This person asked without signing in, so they have no account to see these in. Write what they need in the message and email it, or send it on WhatsApp.</Notice>}
      </div>

      <div className="cb-pane overflow-hidden">
        {section("message", "Message", draft.welcomeNote.trim() || "Nothing yet", (
          <>
            <Field label="Message at the top of their trip page" error={problems.welcomeNote}>
              <Textarea rows={4} value={draft.welcomeNote} aria-invalid={Boolean(problems.welcomeNote)} onChange={(e) => change({ welcomeNote: e.target.value })} className="mt-1 text-sm font-normal" />
            </Field>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[13px] text-[var(--cb-muted)]">Start from:</span>
              {messages.map((m) => <button key={m.label} type="button" onClick={() => replace("welcomeNote", m.text)} className="cb-btn cb-btn-sm">{m.label}</button>)}
            </div>
          </>
        ))}
        {section("hotels", "Hotels", count(draft.hotels, "hotel", "hotels"), <Rows list="hotels" noun="Hotel" rows={draft.hotels} fields={HOTEL} problems={problems} blank={blankHotel} ask={ask} onChange={(hotels) => change({ hotels })} />)}
        {section("transport", "Travel and pickup", count(draft.transport, "added", "added"), <Rows list="transport" noun="Transport" rows={draft.transport} fields={TRANSPORT} problems={problems} blank={blankTransport} ask={ask} onChange={(transport) => change({ transport })} />)}
        {section("contact", "Contact person", draft.coordinator.name.trim() || "Nothing yet", (
          <>
            <p className="mb-3 text-sm text-[var(--cb-muted)]">Who the customer can call or message during the trip.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name" error={problems["coordinator.name"]}>
                <Input value={draft.coordinator.name} aria-invalid={Boolean(problems["coordinator.name"])} onChange={(e) => change({ coordinator: { ...draft.coordinator, name: e.target.value } })} className={FIELD} />
              </Field>
              <Field label="Role" optional error={problems["coordinator.role"]}>
                <Input value={draft.coordinator.role ?? ""} placeholder="e.g. Trip captain" onChange={(e) => change({ coordinator: { ...draft.coordinator, role: e.target.value } })} className={FIELD} />
              </Field>
              {(["phone", "whatsapp"] as const).map((key) => (
                <Field key={key} label={key === "phone" ? "Mobile number" : "WhatsApp number"} error={problems[`coordinator.${key}`]}>
                  {/* The digit counter inside this shared field is too small and faint for the admin. */}
                  <span className="mt-1 block [&_span]:text-xs [&_span]:!text-[var(--cb-text)]">
                    <IndiaPhoneInput className="h-10" aria-invalid={Boolean(problems[`coordinator.${key}`])} value={draft.coordinator[key]} onChange={(value) => change({ coordinator: { ...draft.coordinator, [key]: value } })} />
                  </span>
                </Field>
              ))}
            </div>
          </>
        ))}
        {section("days", "Day plan", count(draft.finalItinerary, "day", "days"), (
          <>
            {canFillDays && <button type="button" disabled={filling} onClick={onFillDays} className="cb-btn mb-3 disabled:opacity-60">{filling ? "Copying…" : "Copy the plan they booked"}</button>}
            <Rows list="finalItinerary" noun="Day" rows={draft.finalItinerary} fields={DAY} problems={problems} blank={blankDay} ask={ask} onChange={(finalItinerary) => change({ finalItinerary })} />
          </>
        ))}
        {section("documents", "Tickets and documents", count(draft.vouchers, "document", "documents"), (
          <>
            <p className="mb-3 text-sm text-[var(--cb-muted)]">Links to files kept elsewhere. In Google Drive, set the file so that anyone with the link can view it.</p>
            <Rows list="vouchers" noun="Document" rows={draft.vouchers} fields={DOCUMENT} problems={problems} blank={blankVoucher} ask={ask} onChange={(vouchers) => change({ vouchers })} />
          </>
        ))}
        {section("rules", "Trip rules", listed(draft.rules), (
          <>
            <Field label="One rule on each line" error={problems.rulesAndNotes}>
              <Textarea rows={6} value={draft.rules} aria-invalid={Boolean(problems.rulesAndNotes)} onChange={(e) => change({ rules: e.target.value })} className="mt-1 text-sm font-normal" />
            </Field>
            <button type="button" onClick={() => replace("rules", DEFAULT_STRANGER_TRIP_RULES.join("\n"))} className="cb-btn cb-btn-sm mt-3">Use the usual rules</button>
          </>
        ))}
        {section("packing", "Packing list", listed(draft.packing), (
          <Field label="One thing on each line" error={problems.packingChecklist}>
            <Textarea rows={6} value={draft.packing} placeholder={"e.g.\nPhoto ID\nWarm jacket"} aria-invalid={Boolean(problems.packingChecklist)} onChange={(e) => change({ packing: e.target.value })} className="mt-1 text-sm font-normal" />
          </Field>
        ))}
      </div>
    </div>
  );
}
