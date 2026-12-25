"use client";

import { formatDay } from "@/lib/travel/dates";
import { plusDays } from "@/lib/travel/group-trips";
import type { ClientMatch } from "@/lib/documents/store";
import { blankDay, tourEnd, tourNights } from "@/lib/documents/tour";
import { Pane, SELECT, FOCUS, Field } from "../../travel/booking/parts";
import { documentsApi } from "../api";
import { NumberField, SuggestField, TextField } from "../fields";
import type { StepProps } from "./parts";

const findClients = (search: string, signal: AbortSignal) => documentsApi<{ clients: ClientMatch[] }>(`clients?q=${encodeURIComponent(search)}`, { signal }).then((r) => r.clients);
const showClient = (c: ClientMatch) => ({ title: c.name || c.email, detail: [c.phone, c.email].filter(Boolean).join(" · ") });

export function CustomerStep({ tour, set, settings, ask }: StepProps) {
  const pick = (c: ClientMatch) => set({ clientId: c.id, guest: c.name, phone: c.phone, whatsapp: c.whatsapp, email: c.email });
  const nights = tourNights(tour);

  /** The number of days follows the dates. A day with something written on it is never dropped without asking. */
  function setDayCount(count: number) {
    if (count < 1 || count > 120) return;
    if (count >= tour.days.length) {
      set((t) => ({ days: [...t.days, ...Array.from({ length: count - t.days.length }, blankDay)] }));
      return;
    }
    const cut = () => set((t) => ({ days: t.days.slice(0, count) }));
    const written = tour.days.slice(count).filter((d) => d.title || d.activities).length;
    if (!written) return cut();
    ask({
      title: "Make the trip shorter?",
      text: `This removes ${written === 1 ? "a day" : `${written} days`} you have already written.`,
      confirm: "Remove and shorten",
      run: cut,
    });
  }

  const consultants = settings.consultants.some((c) => c.name === tour.consultant.name) || !tour.consultant.name ? settings.consultants : [tour.consultant, ...settings.consultants];
  return (
    <div className="space-y-5">
      <Pane title="Customer">
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <SuggestField label="Customer name" value={tour.guest} maxLength={160} placeholder="Mrs. Asha Kumar" onChange={(guest) => set({ guest, ...(guest ? {} : { clientId: "" }) })} find={findClients} show={showClient} onPick={pick} />
          <SuggestField label="Mobile number" value={tour.phone} maxLength={40} inputMode="tel" placeholder="98765 43210" onChange={(phone) => set({ phone, clientId: "" })} find={findClients} show={showClient} onPick={pick} />
          <TextField label="WhatsApp number" optional value={tour.whatsapp} maxLength={40} inputMode="tel" placeholder="Same as mobile" onChange={(whatsapp) => set({ whatsapp })} />
          <TextField label="Email" optional type="email" value={tour.email} maxLength={254} onChange={(email) => set({ email })} />
          <Field label="Travel consultant">
            <select className={`${SELECT} ${FOCUS}`} value={tour.consultant.name} onChange={(e) => set({ consultant: consultants.find((c) => c.name === e.target.value) ?? tour.consultant })}>
              {consultants.map((c) => <option key={c.name} value={c.name}>{[c.name, c.phone].filter(Boolean).join(", ")}</option>)}
            </select>
          </Field>
          <TextField label="Valid until" type="date" value={tour.validUntil} onChange={(validUntil) => set({ validUntil })} />
        </div>
      </Pane>

      <Pane title="Trip">
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <TextField label="Destination or country" value={tour.destination} maxLength={200} placeholder="Kerala, India" onChange={(destination) => set({ destination })} />
          <TextField label="Trip title" optional value={tour.title} maxLength={160} placeholder={tour.destination ? `${tour.destination} tour` : "Kerala hills and backwaters"} onChange={(title) => set({ title })} />
          <TextField label="Trip starts" type="date" value={tour.startDate} onChange={(startDate) => set({ startDate })} />
          <TextField
            label="Trip ends" type="date" value={tourEnd(tour)} min={tour.startDate} max={tour.startDate && plusDays(tour.startDate, 119)} disabled={!tour.startDate}
            onChange={(end) => { if (end && end >= tour.startDate) setDayCount(Math.round((Date.parse(end) - Date.parse(tour.startDate)) / 86_400_000) + 1); }}
          />
        </div>
        <p className="mt-3 text-sm text-[var(--cb-muted)]">
          {nights} {nights === 1 ? "night" : "nights"}, {tour.days.length} {tour.days.length === 1 ? "day" : "days"}
          {tour.startDate ? `, ${formatDay(tour.startDate)} to ${formatDay(tourEnd(tour))}.` : ". Choose the start date to put a date on each day."}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <NumberField label="Adults" value={tour.adults} onChange={(adults) => set({ adults })} />
          <NumberField label="Children" value={tour.children} onChange={(children) => set({ children })} />
          <TextField label="Child ages" value={tour.childAges} maxLength={100} placeholder="5 and 8 years" disabled={!tour.children} onChange={(childAges) => set({ childAges })} />
          <NumberField label="Infants" value={tour.infants} onChange={(infants) => set({ infants })} />
        </div>
      </Pane>
    </div>
  );
}
