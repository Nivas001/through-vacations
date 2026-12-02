import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingConfirmation } from "@/components/admin/booking-confirmation";
export const metadata: Metadata = { title: "Booking confirmation" };

export default function InvoicePage() {
  return (
    <Suspense fallback={null}>
      <BookingConfirmation />
    </Suspense>
  );
}
