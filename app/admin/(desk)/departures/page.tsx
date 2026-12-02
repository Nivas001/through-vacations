import type { Metadata } from "next";
import { DeparturesAdmin } from "@/components/admin/departures-admin";

export const metadata: Metadata = { title: "Upcoming trips" };

export default function Page() {
  return <DeparturesAdmin />;
}
