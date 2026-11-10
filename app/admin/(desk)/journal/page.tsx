import type { Metadata } from "next";
import { JournalAdmin } from "@/components/admin/journal-admin";

/** Rendered after client-side sign-in; nothing to validate on the server. */
export const instant = false;
export const metadata: Metadata = { title: "Journal" };

export default function Page() {
  return <JournalAdmin />;
}
