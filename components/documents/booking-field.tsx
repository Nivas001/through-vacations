"use client";

import type { BookingMatch } from "@/lib/documents/store";
import { formatDay } from "@/lib/travel/dates";
import { documentsApi } from "./api";
import { SuggestField } from "./fields";

const findBookings = (search: string, signal: AbortSignal) => documentsApi<{ bookings: BookingMatch[] }>(`bookings?q=${encodeURIComponent(search)}`, { signal }).then((r) => r.bookings);

/** Links a voucher to its booking, and fills in who it is for when nobody is typed yet. */
export const pickBooking = <T extends { guest: string; phone: string; email: string }>(d: T, b: BookingMatch) => ({ bookingRef: b.reference, ...(d.guest ? {} : { guest: b.name, phone: d.phone || b.phone, email: d.email || b.email }) });

export const BookingField = ({ value, onChange, onPick }: { value: string; onChange: (value: string) => void; onPick: (booking: BookingMatch) => void }) => (
  <SuggestField
    label="Booking ID" optional value={value} maxLength={40} placeholder="Search by name, phone or booking ID" onChange={onChange} find={findBookings} onPick={onPick}
    show={(b) => ({ title: `${b.reference}, ${b.name}`, detail: [b.title, b.startDate && formatDay(b.startDate)].filter(Boolean).join(" · ") })}
  />
);
