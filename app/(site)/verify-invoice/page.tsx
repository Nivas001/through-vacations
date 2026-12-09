import type { Metadata } from "next";
import { Suspense } from "react";
import { InvoiceVerifier } from "@/components/travel/invoice-verifier";
import { PageSkeleton } from "@/components/ui/loading-skeletons";

export const metadata: Metadata = {
  title: "Verify Invoice | Through Vacations",
  description: "Verify the authenticity of a Through Vacations booking confirmation or paid invoice.",
  robots: { index: false, follow: false },
};

export default function VerifyInvoicePage() {
  return (
    <Suspense fallback={<PageSkeleton variant="article" />}>
      <InvoiceVerifier />
    </Suspense>
  );
}
