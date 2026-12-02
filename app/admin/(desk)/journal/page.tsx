import type { Metadata } from "next";
import { JournalAdmin } from "@/components/admin/journal-admin";

export const metadata: Metadata = { title: "Journal" };

export default function Page() {
  return <JournalAdmin />;
}
