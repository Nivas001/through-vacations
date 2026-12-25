"use client";

import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ACTIVITY_CATEGORIES, blankActivity, dayNumber, VEHICLES, type TourActivity, type TourDetails } from "@/lib/documents/tour";
import { Pane } from "../../travel/booking/parts";
import { AreaField, NumberField, SelectField, TextField } from "../fields";
import { change, putBack, type StepProps } from "./parts";

export function ExtrasStep({ tour, set }: StepProps) {
  const setTransport = (patch: Partial<TourDetails["transport"]>) => set((t) => ({ transport: { ...t.transport, ...patch } }));
  const { transport } = tour;

  function remove(activity: TourActivity, at: number) {
    set((t) => ({ activities: t.activities.filter((a) => a.id !== activity.id) }));
    toast(`${activity.name || "Activity"} deleted.`, { action: { label: "Undo", onClick: () => set((t) => ({ activities: putBack(t.activities, at, activity) })) } });
  }

  return (
    <div className="space-y-5">
      <Pane title="Transport">
        <div className="mt-4 grid gap-4 sm:grid-cols-6">
          <TextField label="Vehicle" className="sm:col-span-3" list="tour-vehicles" value={transport.vehicle} maxLength={400} placeholder="Leave blank if not included" onChange={(vehicle) => setTransport({ vehicle })} />
          <datalist id="tour-vehicles">{VEHICLES.map((v) => <option key={v} value={v} />)}</datalist>
          <NumberField label="How many" className="sm:col-span-1" value={transport.count} onChange={(count) => setTransport({ count })} />
          <SelectField label="AC" className="sm:col-span-2" value={transport.ac} blank="Not shown" choices={["AC", "Non-AC"]} onChange={(ac) => setTransport({ ac: ac as TourDetails["transport"]["ac"] })} />
          <TextField label="Pickup" optional className="sm:col-span-3" value={transport.pickup} maxLength={200} onChange={(pickup) => setTransport({ pickup })} />
          <TextField label="Drop" optional className="sm:col-span-3" value={transport.drop} maxLength={200} onChange={(drop) => setTransport({ drop })} />
          <TextField label="What the price covers" optional className="sm:col-span-6" value={transport.covers} maxLength={400} placeholder="Driver allowance, tolls and parking" onChange={(covers) => setTransport({ covers })} />
        </div>
      </Pane>

      <Pane title="Activities">
        {tour.activities.length === 0 && <p className="mt-2 text-sm text-[var(--cb-muted)]">Add boat rides, tickets, a candlelight dinner and other experiences that need their own time or details.</p>}
        <div className="mt-4 space-y-4">
          {tour.activities.map((a, i) => {
            const update = (patch: Partial<TourActivity>) => set((t) => ({ activities: change(t.activities, a.id, patch) }));
            const other = Boolean(a.category) && !(ACTIVITY_CATEGORIES as readonly string[]).includes(a.category);
            return (
              <div key={a.id} role="group" aria-label={a.name || `Activity ${i + 1}`} className="rounded-2xl border border-[var(--cb-line)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">Activity {i + 1}</h3>
                  <button type="button" aria-label={`Delete ${a.name || `activity ${i + 1}`}`} onClick={() => remove(a, i)} className="cb-btn cb-btn-sm"><Trash2 className="size-3.5" /></button>
                </div>
                <div className="mt-3 grid gap-4 sm:grid-cols-6">
                  <TextField label="Activity name" className="sm:col-span-3" value={a.name} maxLength={200} onChange={(name) => update({ name })} />
                  <SelectField
                    label="Category" optional className="sm:col-span-3" value={other ? "other" : a.category} blank="Choose" choices={[...ACTIVITY_CATEGORIES, ["other", "Something else"]]}
                    onChange={(category) => update({ category: category === "other" ? "Other" : category, ...(!a.name && category && category !== "other" ? { name: category } : {}) })}
                  />
                  {other && <TextField label="Your own category" className="sm:col-span-6" value={a.category} maxLength={100} onChange={(category) => update({ category: category || "Other" })} />}
                  <SelectField label="Day" className="sm:col-span-2" value={tour.days.some((d) => d.id === a.dayId) ? a.dayId : ""} blank="No fixed day" choices={tour.days.map((d, k) => [d.id, `Day ${dayNumber(d, k)}${d.title ? `, ${d.title}` : ""}`] as const)} onChange={(dayId) => update({ dayId, date: "" })} />
                  <TextField label="Time" optional className="sm:col-span-2" value={a.time} maxLength={60} placeholder="3:30 pm" onChange={(time) => update({ time })} />
                  <TextField label="Duration" optional className="sm:col-span-2" value={a.duration} maxLength={60} placeholder="2 hours" onChange={(duration) => update({ duration })} />
                  <TextField label="Location" optional className="sm:col-span-3" value={a.location} maxLength={200} onChange={(location) => update({ location })} />
                  {!a.dayId && <TextField label="Date" optional type="date" className="sm:col-span-3" value={a.date} onChange={(date) => update({ date })} />}
                  <TextField label="Provider (only your team sees this)" optional className="sm:col-span-3" value={a.provider} maxLength={160} onChange={(provider) => update({ provider })} />
                  <AreaField label="Description" optional rows={2} className="sm:col-span-3" value={a.description} maxLength={1000} onChange={(description) => update({ description })} />
                  <AreaField label="Remarks for the customer" optional rows={2} className="sm:col-span-3" value={a.remarks} maxLength={600} onChange={(remarks) => update({ remarks })} />
                </div>
              </div>
            );
          })}
        </div>
        <button type="button" disabled={tour.activities.length >= 100} onClick={() => set((t) => ({ activities: [...t.activities, blankActivity()] }))} className="cb-btn mt-4"><Plus className="size-4" /> Add activity</button>
      </Pane>
    </div>
  );
}
