"use client";

import type { Activity } from "@/lib/documents/activity";
import { ACTIVITY_CATEGORIES } from "@/lib/documents/tour";
import { Pane } from "../../travel/booking/parts";
import { AreaField, Lines, SelectField, TextField } from "../fields";
import { PartyFields } from "../person";
import { HotelPhotos, isBadMapLink, mapHelp } from "../photos";

const OWN = "own";
/** One activity. `update` gets the newest one, because photos arrive a moment after they are chosen. */
export function ActivityFields({ activity: a, update, voucher, children }: { activity: Activity; update: (change: (activity: Activity) => Partial<Activity>) => void; voucher?: boolean; children?: React.ReactNode }) {
  const set = (patch: Partial<Activity>) => update(() => patch);
  const own = Boolean(a.category) && !(ACTIVITY_CATEGORIES as readonly string[]).includes(a.category);
  const bad = isBadMapLink(a.mapUrl);
  return (
    <div className="mt-4 grid gap-4 sm:grid-cols-6">
      <TextField label="Activity name" className="sm:col-span-3" value={a.name} maxLength={200} placeholder="Scuba diving for beginners" onChange={(name) => set({ name })} />
      <SelectField label="Category" optional className="sm:col-span-3" value={own ? OWN : a.category} blank="Choose" choices={[...ACTIVITY_CATEGORIES, [OWN, "Something else"]]} onChange={(category) => set({ category: category === OWN ? "Other" : category })} />
      {own && <TextField label="Your own category" className="sm:col-span-6" value={a.category} maxLength={100} onChange={(category) => set({ category: category || "Other" })} />}
      <TextField label="Date" type="date" className="sm:col-span-2" value={a.date} onChange={(date) => set({ date })} />
      <TextField label={voucher ? "Starting time" : "Time"} className="sm:col-span-2" value={a.time} maxLength={60} placeholder="7:00 am" onChange={(time) => set({ time })} />
      <TextField label="Duration" optional className="sm:col-span-2" value={a.duration} maxLength={60} placeholder="3 hours" onChange={(duration) => set({ duration })} />
      {children}
      <TextField label="Location" className="sm:col-span-3" value={a.location} maxLength={300} placeholder="Rock Beach, Pondicherry" onChange={(location) => set({ location })} />
      <TextField label="Where to report" optional={!voucher} className="sm:col-span-3" value={a.reporting} maxLength={300} placeholder="Front desk of the dive centre" onChange={(reporting) => set({ reporting })} />
      <div className="sm:col-span-6">
        <TextField label="Google Maps link" optional type="url" value={a.mapUrl} maxLength={1000} placeholder="https://maps.app.goo.gl/…" aria-invalid={bad} onChange={(mapUrl) => set({ mapUrl })} />
        {mapHelp(bad)}
      </div>
      <TextField label="Age limit" optional className="sm:col-span-3" value={a.ageLimit} maxLength={200} placeholder="12 years and above" onChange={(ageLimit) => set({ ageLimit })} />
      <TextField label="Weight limit" optional className="sm:col-span-3" value={a.weightLimit} maxLength={200} placeholder="Up to 100 kg" onChange={(weightLimit) => set({ weightLimit })} />
      {!voucher && <TextField label="Provider (only your team sees this)" optional className="sm:col-span-6" value={a.provider} maxLength={160} onChange={(provider) => set({ provider })} />}
      <AreaField label="Description" optional className="sm:col-span-6" value={a.description} maxLength={1500} onChange={(description) => set({ description })} />
      <div className="sm:col-span-6"><HotelPhotos photos={a.photos} hotel={a.name} onAdd={(url) => update((x) => ({ photos: [...x.photos, url].slice(0, 3) }))} onRemove={(url) => update((x) => ({ photos: x.photos.filter((p) => p !== url) }))} /></div>
    </div>
  );
}

type Who = { adults: number | null; children: number | null; childAges: string; infants: number | null; names: string[] };
export const ParticipantsPane = ({ value, set }: { value: Who; set: (patch: Partial<Who>) => void }) => (
  <Pane title="Participants">
    <PartyFields value={value} onChange={set} />
    <h3 className="mt-5 mb-2 text-sm font-medium">Names <span className="font-normal text-[var(--cb-muted)]">(optional)</span></h3>
    <Lines label="Participant names" lines={value.names} onChange={(names) => set({ names })} addLabel="Add name" />
  </Pane>
);
