import type { Metadata } from "next";
import { EnquiriesTable } from "@/components/admin/bookings-table";
export const metadata: Metadata = { title: "Quote requests" };
export default function Page() {
  return <EnquiriesTable />;
}
