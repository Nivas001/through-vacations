import type { Metadata } from "next";
import { DeparturesAdmin } from "@/components/admin/departures-admin";

/** Rendered after client-side sign-in; nothing to validate on the server. */
export const instant = false;
export const metadata: Metadata = { title: "Upcoming trips" };

export default function Page() {
  return <DeparturesAdmin />;
}
