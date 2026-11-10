import type { Metadata } from "next";
import { FaqsAdmin } from "@/components/admin/faqs-admin";

/** Rendered after client-side sign-in; nothing to validate on the server. */
export const instant = false;
export const metadata: Metadata = { title: "FAQs" };

export default function Page() {
  return <FaqsAdmin />;
}
