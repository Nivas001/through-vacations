import type { Metadata } from "next";
import { PackagesAdmin } from "@/components/admin/packages-admin";
export const metadata: Metadata = { title: "Holidays" };
export default function Page() {
  return <PackagesAdmin />;
}
