"use client";

import { Copy, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { blankRoom, nightsBetween, type HotelInfo, type HotelRoom } from "@/lib/documents/hotel";
import type { SavedHotel } from "@/lib/documents/store";
import { HOTEL_CATEGORIES, MEAL_PLANS, newId, SHARING } from "@/lib/documents/tour";
import { Pane } from "../../travel/booking/parts";
import { documentsApi } from "../api";
import { AreaField, NumberField, SelectField, SuggestField, TextField } from "../fields";
import { HotelPhotos, isBadMapLink, mapHelp } from "../photos";
import { change, putBack } from "../tour/parts";

const findHotels = (search: string, signal: AbortSignal) => documentsApi<{ hotels: SavedHotel[] }>(`hotels?q=${encodeURIComponent(search)}`, { signal }).then((r) => r.hotels.slice(0, 8));
const categoryName = (c: string) => (c === "Resort" ? c : `${c} star`);

/** The hotel itself. `update` gets the newest hotel, because photos arrive a moment after they are chosen. */
export function HotelPane({ hotel, update, voucher }: { hotel: HotelInfo; update: (change: (hotel: HotelInfo) => Partial<HotelInfo>) => void; voucher?: boolean }) {
  const set = (patch: Partial<HotelInfo>) => update(() => patch);
  const bad = isBadMapLink(hotel.mapUrl);
  return (
    <Pane title="Hotel">
      {!voucher && <p className="mt-1 text-sm text-[var(--cb-muted)]">The hotel&apos;s phone, email and website stay off the quotation. They are for your team, and go on the voucher.</p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-6">
        <SuggestField
          label="Hotel name" className="sm:col-span-3" value={hotel.name} maxLength={200} onChange={(name) => set({ name })} find={findHotels}
          show={(h) => ({ title: h.name, detail: [h.city, h.category && categoryName(h.category)].filter(Boolean).join(" · ") })}
          onPick={({ id: _id, ...picked }) => { void _id; set(picked); }}
        />
        <TextField label="City or place" className="sm:col-span-3" value={hotel.city} maxLength={200} placeholder="Pondicherry" onChange={(city) => set({ city })} />
        <TextField label="Address" className="sm:col-span-4" value={hotel.address} maxLength={400} onChange={(address) => set({ address })} />
        <SelectField label="Category" className="sm:col-span-2" value={hotel.category} blank="Not shown" choices={HOTEL_CATEGORIES.map((c) => [c, categoryName(c)] as const)} onChange={(category) => set({ category: category as HotelInfo["category"] })} />
        <TextField label="Hotel phone" className="sm:col-span-3" value={hotel.phone} maxLength={60} inputMode="tel" onChange={(phone) => set({ phone })} />
        <TextField label="Reception number" optional className="sm:col-span-3" value={hotel.reception} maxLength={60} inputMode="tel" onChange={(reception) => set({ reception })} />
        <TextField label="Hotel email" optional type="email" className="sm:col-span-3" value={hotel.email} maxLength={254} onChange={(email) => set({ email })} />
        <TextField label="Hotel website" optional className="sm:col-span-3" value={hotel.website} maxLength={200} onChange={(website) => set({ website })} />
        <div className="sm:col-span-6">
          <TextField label="Google Maps link" optional type="url" value={hotel.mapUrl} maxLength={1000} placeholder="https://maps.app.goo.gl/…" aria-invalid={bad} onChange={(mapUrl) => set({ mapUrl })} />
          {mapHelp(bad)}
        </div>
        <div className="sm:col-span-6"><HotelPhotos photos={hotel.photos} hotel={hotel.name} onAdd={(url) => update((h) => ({ photos: [...h.photos, url].slice(0, 3) }))} onRemove={(url) => update((h) => ({ photos: h.photos.filter((p) => p !== url) }))} /></div>
        {!voucher && <AreaField label="About the hotel" optional className="sm:col-span-6" value={hotel.description} maxLength={1200} onChange={(description) => set({ description })} />}
      </div>
    </Pane>
  );
}

type Times = { checkIn: string; checkInTime: string; checkOut: string; checkOutTime: string };
export function TimesFields({ value, onChange }: { value: Times; onChange: (patch: Partial<Times>) => void }) {
  const nights = nightsBetween(value.checkIn, value.checkOut);
  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <TextField label="Check-in" type="date" value={value.checkIn} onChange={(checkIn) => onChange({ checkIn })} />
        <TextField label="Check-in time" optional value={value.checkInTime} maxLength={40} placeholder="2:00 pm" onChange={(checkInTime) => onChange({ checkInTime })} />
        <TextField label="Check-out" type="date" value={value.checkOut} min={value.checkIn} onChange={(checkOut) => onChange({ checkOut })} />
        <TextField label="Check-out time" optional value={value.checkOutTime} maxLength={40} placeholder="11:00 am" onChange={(checkOutTime) => onChange({ checkOutTime })} />
      </div>
      <p className={`mt-3 text-sm ${value.checkIn && value.checkOut && !nights ? "font-medium text-[var(--cb-down)]" : "text-[var(--cb-muted)]"}`}>
        {nights ? `${nights} ${nights === 1 ? "night" : "nights"}.` : value.checkIn && value.checkOut ? "Check-out must be after check-in." : "Choose both dates to count the nights."}
      </p>
    </>
  );
}

export function RoomsPane({ rooms, update, voucher }: { rooms: HotelRoom[]; update: (change: (rooms: HotelRoom[]) => HotelRoom[]) => void; voucher?: boolean }) {
  function remove(room: HotelRoom, at: number) {
    update((all) => all.filter((r) => r.id !== room.id));
    toast(`Room ${at + 1} deleted.`, { action: { label: "Undo", onClick: () => update((all) => putBack(all, at, room)) } });
  }
  return (
    <Pane title="Rooms">
      <div className="mt-4 space-y-4">
        {rooms.map((room, i) => {
          const set = (patch: Partial<HotelRoom>) => update((all) => change(all, room.id, patch));
          return (
            <div key={room.id} role="group" aria-label={`Room ${i + 1}`} className="rounded-2xl border border-[var(--cb-line)] p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold">Room {i + 1}</h3>
                <div className="flex gap-1.5">
                  <button type="button" aria-label={`Copy room ${i + 1}`} onClick={() => update((all) => putBack(all, i + 1, { ...room, id: newId(), reference: "", guests: "" }))} className="cb-btn cb-btn-sm"><Copy className="size-3.5" /></button>
                  <button type="button" aria-label={`Delete room ${i + 1}`} disabled={rooms.length === 1} onClick={() => remove(room, i)} className="cb-btn cb-btn-sm disabled:opacity-40"><Trash2 className="size-3.5" /></button>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-4 lg:grid-cols-4">
                <TextField label="Room category" value={room.category} maxLength={120} placeholder="Deluxe" onChange={(category) => set({ category })} />
                <TextField label="Room type" optional value={room.type} maxLength={120} placeholder="Sea view" onChange={(type) => set({ type })} />
                <SelectField label="Occupancy" value={room.occupancy} blank="Not shown" choices={SHARING} onChange={(occupancy) => set({ occupancy: occupancy as HotelRoom["occupancy"] })} />
                <SelectField label="Meal plan" value={room.mealPlan} blank="Not shown" choices={Object.entries(MEAL_PLANS)} onChange={(mealPlan) => set({ mealPlan: mealPlan as HotelRoom["mealPlan"] })} />
                <NumberField label="Number of rooms" value={room.rooms} onChange={(n) => set({ rooms: n })} />
                <NumberField label="Extra beds" optional value={room.extraBeds} onChange={(extraBeds) => set({ extraBeds })} />
                <NumberField label="Children without bed" optional value={room.childrenWithoutBed} onChange={(childrenWithoutBed) => set({ childrenWithoutBed })} />
                {voucher && <TextField label="Room number" optional value={room.reference} maxLength={80} onChange={(reference) => set({ reference })} />}
                {voucher && <TextField label="Guests in this room" optional className="col-span-2 lg:col-span-4" value={room.guests} maxLength={400} onChange={(guests) => set({ guests })} />}
              </div>
            </div>
          );
        })}
      </div>
      <button type="button" disabled={rooms.length >= 60} onClick={() => update((all) => [...all, blankRoom()])} className="cb-btn mt-4"><Plus className="size-4" /> Add room</button>
    </Pane>
  );
}
