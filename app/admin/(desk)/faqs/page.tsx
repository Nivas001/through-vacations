import type { Metadata } from "next";
import { FaqsAdmin } from "@/components/admin/faqs-admin";

export const metadata: Metadata = { title: "FAQs" };

export default function Page() {
  return <FaqsAdmin />;
}
