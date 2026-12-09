import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/loading-skeletons";
import { ProtectedWebsiteDesk } from "./_protected-desk";

export default function WebsiteDeskPage() {
  return (
    <Suspense fallback={<PageSkeleton variant="dashboard" />}>
      <ProtectedWebsiteDesk section="overview" />
    </Suspense>
  );
}
