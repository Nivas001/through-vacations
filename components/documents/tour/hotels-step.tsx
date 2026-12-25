"use client";

import { useState } from "react";
import { Copy, ImagePlus, Loader2, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { uploadImage } from "@/lib/data/media";
import type { SavedHotel } from "@/lib/documents/store";
import {
  blankOption, blankStay, dayDate, dayNumber, HOTEL_CATEGORIES, MEAL_PLANS, mealsFromHotels, newId, nextOptionName, SHARING, stayDates,
  type TourOption, type TourStay,
} from "@/lib/documents/tour";
import { formatDay } from "@/lib/travel/dates";
import { FOCUS, Notice, SELECT } from "../../travel/booking/parts";
import { documentsApi, reasonOf } from "../api";
import { AreaField, NumberField, SelectField, SuggestField, TextField } from "../fields";
import { change, putBack, type StepProps } from "./parts";

const findHotels = (search: string, signal: AbortSignal) => documentsApi<{ hotels: SavedHotel[] }>(`hotels?q=${encodeURIComponent(search)}`, { signal }).then((r) => r.hotels.slice(0, 8));
const categoryName = (c: string) => (c === "Resort" ? c : `${c} star`);

export function HotelsStep(props: StepProps) {
  const { tour, set, setCosts } = props;

  function copyOption(option: TourOption) {
    const ids = new Map(option.stays.map((stay) => [stay.id, newId()]));
    const copy: TourOption = {
      id: newId(), name: nextOptionName(tour.options),
      stays: option.stays.map((stay) => ({ ...stay, id: ids.get(stay.id)! })),
      nights: Object.fromEntries(Object.entries(option.nights).flatMap(([day, stay]) => (ids.has(stay) ? [[day, ids.get(stay)!]] : []))),
    };
    set((t) => ({ options: [...t.options, copy] }));
    setCosts((c) => {
      const own = c.options[option.id];
      return own ? { ...c, options: { ...c.options, [copy.id]: { ...own, stays: Object.fromEntries(Object.entries(own.stays).flatMap(([id, line]) => (ids.has(id) ? [[ids.get(id)!, line]] : []))) } } } : c;
    });
  }

  function removeOption(option: TourOption, at: number) {
    set((t) => ({ options: t.options.filter((o) => o.id !== option.id) }));
    toast(`${option.name} deleted.`, { action: { label: "Undo", onClick: () => set((t) => ({ options: putBack(t.options, at, option) })) } });
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-[var(--cb-muted)]">Each option is one choice for the customer, with its own price. If the trip uses more than one hotel, add them all inside the same option.</p>
      {tour.options.map((option, i) => (
        <OptionCard key={option.id} {...props} option={option} onCopy={() => copyOption(option)} onRemove={() => removeOption(option, i)} />
      ))}
      <button type="button" disabled={tour.options.length >= 20} onClick={() => set((t) => ({ options: [...t.options, blankOption(t.options)] }))} className="cb-btn cb-btn-ink"><Plus className="size-4" /> Add hotel option</button>
    </div>
  );
}

function OptionCard({ tour, set, option, onCopy, onRemove }: StepProps & { option: TourOption; onCopy: () => void; onRemove: () => void }) {
  const update = (patch: Partial<TourOption> | ((o: TourOption) => Partial<TourOption>)) =>
    set((t) => ({ options: t.options.map((o) => (o.id === option.id ? { ...o, ...(typeof patch === "function" ? patch(o) : patch) } : o)) }));
  const nightsOf = tour.days.length > 1 ? tour.days.slice(0, -1) : tour.days;

  /** Gives some nights to a hotel, and writes "Overnight stay" on those days when nothing is there yet. */
  function assign(dayIds: string[], stayId: string) {
    const place = option.stays.find((s) => s.id === stayId)?.location ?? "";
    set((t) => ({
      options: t.options.map((o) => (o.id === option.id ? { ...o, nights: { ...Object.fromEntries(Object.entries(o.nights).filter(([day]) => !dayIds.includes(day))), ...(stayId ? Object.fromEntries(dayIds.map((day) => [day, stayId])) : {}) } } : o)),
      days: stayId ? t.days.map((d) => (dayIds.includes(d.id) && !d.overnight ? { ...d, overnight: "stay" as const, overnightText: d.overnightText || place } : d)) : t.days,
    }));
  }

  function removeStay(stay: TourStay, at: number) {
    update((o) => ({ stays: o.stays.filter((s) => s.id !== stay.id) }));
    toast(`${stay.hotel || "Hotel"} deleted.`, { action: { label: "Undo", onClick: () => update((o) => ({ stays: putBack(o.stays, at, stay) })) } });
  }

  return (
    <section aria-label={option.name} className="cb-pane p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <TextField label="Option name" className="w-full sm:w-72" value={option.name} maxLength={80} onChange={(name) => update({ name })} />
        <div className="flex gap-2">
          <button type="button" onClick={onCopy} aria-label={`Copy ${option.name}`} className="cb-btn cb-btn-sm"><Copy className="size-3.5" /> Copy</button>
          <button type="button" onClick={onRemove} aria-label={`Delete ${option.name}`} className="cb-btn cb-btn-sm"><Trash2 className="size-3.5" /> Delete</button>
        </div>
      </div>

      <div className="mt-5 space-y-5">
        {option.stays.map((stay, i) => (
          <StayFields
            key={stay.id} stay={stay} when={stayDates(tour, option, stay)} heading={option.stays.length > 1 ? `Hotel ${i + 1}` : "Hotel"} alone={option.stays.length === 1}
            onChange={(patch) => update((o) => ({ stays: change(o.stays, stay.id, patch) }))} onRemove={() => removeStay(stay, i)}
            // Other fields can change while a photo is on its way, so it joins whatever is there when it arrives.
            onAddPhoto={(url) => update((o) => ({ stays: o.stays.map((s) => (s.id === stay.id ? { ...s, photos: [...s.photos, url].slice(0, 3) } : s)) }))}
            onAllNights={() => assign(nightsOf.map((d) => d.id), stay.id)}
          />
        ))}
      </div>
      <button type="button" onClick={() => update((o) => ({ stays: [...o.stays, blankStay()] }))} className="cb-btn cb-btn-sm mt-4"><Plus className="size-3.5" /> Add another hotel to this option</button>

      <div className="mt-6 border-t border-[var(--cb-line)] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold">Which hotel, which night?</h3>
          {option.stays.some((s) => s.mealPlan) && Object.keys(option.nights).length > 0 && (
            <button
              type="button" className="cb-btn cb-btn-sm"
              onClick={() => {
                const before = tour.days;
                set((t) => ({ days: mealsFromHotels(t, option) }));
                toast("Meals filled in from the meal plans.", { action: { label: "Undo", onClick: () => set((t) => ({ days: t.days.map((d) => ({ ...d, meals: before.find((b) => b.id === d.id)?.meals ?? d.meals })) })) } });
              }}
            >
              Fill in the day plan&apos;s meals
            </button>
          )}
        </div>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {nightsOf.map((day, i) => (
            <li key={day.id}>
              <label className="flex items-center gap-3 text-sm">
                <span className="w-24 shrink-0"><span className="block font-medium">Day {dayNumber(day, i)}</span>{tour.startDate && <span className="block text-[13px] text-[var(--cb-muted)]">{formatDay(dayDate(tour, i))}</span>}</span>
                <select className={`${SELECT} ${FOCUS} !mt-0 min-w-0`} value={option.stays.some((s) => s.id === option.nights[day.id]) ? option.nights[day.id] : ""} onChange={(e) => assign([day.id], e.target.value)}>
                  <option value="">No hotel</option>
                  {option.stays.map((s, k) => <option key={s.id} value={s.id}>{s.hotel || `Hotel ${k + 1}`}</option>)}
                </select>
              </label>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function StayFields({ stay, when, heading, alone, onChange, onAddPhoto, onRemove, onAllNights }: {
  stay: TourStay; when: ReturnType<typeof stayDates>; heading: string; alone: boolean;
  onChange: (patch: Partial<TourStay>) => void; onAddPhoto: (url: string) => void; onRemove: () => void; onAllNights: () => void;
}) {
  const badLink = Boolean(stay.mapUrl) && !/^https:\/\/\S+\.\S+/.test(stay.mapUrl.trim());
  return (
    <div role="group" aria-label={stay.hotel || heading} className="rounded-2xl border border-[var(--cb-line)] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold">{heading}</h3>
        <div className="flex flex-wrap gap-2">
          {!when.fromDays && <button type="button" onClick={onAllNights} className="cb-btn cb-btn-sm">Use for every night</button>}
          {!alone && <button type="button" onClick={onRemove} aria-label={`Delete ${stay.hotel || heading}`} className="cb-btn cb-btn-sm"><Trash2 className="size-3.5" /></button>}
        </div>
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-6">
        <SuggestField
          label="Hotel name" className="sm:col-span-3" value={stay.hotel} maxLength={200} onChange={(hotel) => onChange({ hotel })} find={findHotels}
          show={(h) => ({ title: h.hotel, detail: [h.location, h.category && categoryName(h.category)].filter(Boolean).join(" · ") })}
          onPick={({ hotel, location, category, description, mapUrl, photos }) => onChange({ hotel, location, category, description, mapUrl, photos })}
        />
        <TextField label="Location" className="sm:col-span-3" value={stay.location} maxLength={200} placeholder="Munnar" onChange={(location) => onChange({ location })} />
        <SelectField label="Category" className="sm:col-span-2" value={stay.category} blank="Not shown" choices={HOTEL_CATEGORIES.map((c) => [c, categoryName(c)] as const)} onChange={(category) => onChange({ category: category as TourStay["category"] })} />
        <SelectField label="Meal plan" className="sm:col-span-2" value={stay.mealPlan} blank="Not shown" choices={Object.entries(MEAL_PLANS)} onChange={(mealPlan) => onChange({ mealPlan: mealPlan as TourStay["mealPlan"] })} />
        <SelectField label="Sharing" className="sm:col-span-2" value={stay.sharing} blank="Not shown" choices={SHARING} onChange={(sharing) => onChange({ sharing: sharing as TourStay["sharing"] })} />
        <TextField label="Room category" optional className="sm:col-span-3" value={stay.roomCategory} maxLength={120} placeholder="Deluxe" onChange={(roomCategory) => onChange({ roomCategory })} />
        <TextField label="Room type" optional className="sm:col-span-3" value={stay.roomType} maxLength={120} placeholder="Valley view with balcony" onChange={(roomType) => onChange({ roomType })} />
        <NumberField label="Rooms" className="sm:col-span-2" value={stay.rooms} onChange={(rooms) => onChange({ rooms })} />
        <NumberField label="Extra beds" optional className="sm:col-span-2" value={stay.extraBeds} onChange={(extraBeds) => onChange({ extraBeds })} />
        <NumberField label="Children without bed" optional className="sm:col-span-2" value={stay.childrenWithoutBed} onChange={(childrenWithoutBed) => onChange({ childrenWithoutBed })} />
        {when.fromDays ? (
          <p className="text-sm sm:col-span-6"><span className="font-medium">{when.nights} {when.nights === 1 ? "night" : "nights"}, {when.days}.</span>{when.checkIn && ` Check-in ${formatDay(when.checkIn)}, check-out ${formatDay(when.checkOut)}.`}</p>
        ) : (
          <>
            <TextField label="Check-in" optional type="date" className="sm:col-span-2" value={stay.checkIn} onChange={(checkIn) => onChange({ checkIn, ...nightsFrom(checkIn, stay.checkOut) })} />
            <TextField label="Check-out" optional type="date" className="sm:col-span-2" value={stay.checkOut} min={stay.checkIn} onChange={(checkOut) => onChange({ checkOut, ...nightsFrom(stay.checkIn, checkOut) })} />
            <NumberField label="Nights" className="sm:col-span-2" value={stay.nights} onChange={(nights) => onChange({ nights })} />
          </>
        )}
        <div className="sm:col-span-6">
          <TextField label="Google Maps link" optional type="url" value={stay.mapUrl} maxLength={1000} placeholder="https://maps.app.goo.gl/…" aria-invalid={badLink} onChange={(mapUrl) => onChange({ mapUrl })} />
          <p className={`mt-1 text-[13px] ${badLink ? "font-medium text-[var(--cb-down)]" : "text-[var(--cb-muted)]"}`}>{badLink ? "Paste the full link, starting with https://" : "In Google Maps, open the hotel, press Share, and copy the link. Without a link, nothing is shown."}</p>
        </div>
        <StayPhotos stay={stay} onAdd={onAddPhoto} onChange={onChange} />
        <AreaField label="About the hotel" optional className="sm:col-span-3" value={stay.description} maxLength={1200} onChange={(description) => onChange({ description })} />
        <AreaField label="Remarks" optional className="sm:col-span-3" value={stay.remarks} maxLength={600} placeholder="Early check-in depends on availability" onChange={(remarks) => onChange({ remarks })} />
      </div>
    </div>
  );
}

const nightsFrom = (checkIn: string, checkOut: string) => (checkIn && checkOut > checkIn ? { nights: Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000) } : {});

function StayPhotos({ stay, onAdd, onChange }: { stay: TourStay; onAdd: (url: string) => void; onChange: (patch: Partial<TourStay>) => void }) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  async function add(files: File[]) {
    setBusy(true);
    setProblem("");
    for (const file of files.slice(0, 3 - stay.photos.length)) {
      try {
        onAdd(await uploadImage(file));
      } catch (cause) {
        setProblem(reasonOf(cause));
      }
    }
    setBusy(false);
  }

  return (
    <div className="sm:col-span-6">
      <p className="text-sm font-medium">Photos <span className="font-normal text-[var(--cb-muted)]">(optional, up to 3)</span></p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {stay.photos.map((url, i) => (
          <div key={url} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={`Photo ${i + 1} of ${stay.hotel || "the hotel"}`} className="h-20 w-28 rounded-xl object-cover" />
            <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange({ photos: stay.photos.filter((p) => p !== url) })} className={`absolute -top-1.5 -right-1.5 grid size-7 place-items-center rounded-full bg-[var(--cb-text)] text-[var(--cb-bg)] ${FOCUS}`}><X className="size-3.5" /></button>
          </div>
        ))}
        {stay.photos.length < 3 && (
          <label className="grid h-20 w-28 cursor-pointer place-items-center content-center gap-1 rounded-xl border border-dashed border-[var(--cb-line-2)] text-[13px] text-[var(--cb-muted)] focus-within:outline-2 focus-within:outline-solid focus-within:outline-[var(--cb-text)] hover:bg-[var(--cb-well)]">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />} {busy ? "Adding…" : "Add photo"}
            <input type="file" accept="image/*" multiple disabled={busy} className="sr-only" onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; if (files.length) void add(files); }} />
          </label>
        )}
      </div>
      {problem && <Notice tone="bad" className="mt-2"><span role="alert">{problem}</span></Notice>}
    </div>
  );
}
