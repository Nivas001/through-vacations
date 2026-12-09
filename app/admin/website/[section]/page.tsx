import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/loading-skeletons";
import { isAdminSectionId } from "@/lib/travel/admin-sections";
import { ProtectedWebsiteDesk } from "../_protected-desk";

export default async function WebsiteDeskSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!isAdminSectionId(section) || section === "overview") {
    redirect("/admin/website");
  }
  return (
    <Suspense fallback={<PageSkeleton variant="dashboard" />}>
      <ProtectedWebsiteDesk section={section} />
    </Suspense>
  );
}
