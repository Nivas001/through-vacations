import type { Metadata } from "next";
import { OffersAdmin } from "@/components/admin/offers-admin";
export const metadata: Metadata = { title: "Offers" };
export default function Page() {
  return <OffersAdmin />;
}
