import type { Metadata } from "next";
import { DeparturesCalendar } from "@/components/admin/calendar";
export const metadata: Metadata = { title: "Calendar" };
export default function Page() {
  return <DeparturesCalendar />;
}
