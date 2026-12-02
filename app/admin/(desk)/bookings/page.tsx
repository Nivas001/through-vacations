import type { Metadata } from "next";
import { BookingsTable } from "@/components/admin/bookings-table";
export const metadata: Metadata = { title: "Bookings" };
export default function Page() {
  return <BookingsTable />;
}
