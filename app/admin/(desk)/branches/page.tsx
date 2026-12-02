import type { Metadata } from "next";
import { BranchesAdmin } from "@/components/admin/branches";
export const metadata: Metadata = { title: "Offices" };
export default function Page() {
  return <BranchesAdmin />;
}
