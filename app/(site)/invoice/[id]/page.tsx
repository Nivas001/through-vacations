import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BookingConfirmation } from "@/components/admin/booking-confirmation";
import { PageSkeleton } from "@/components/ui/loading-skeletons";
import { getServerSession } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Paid Invoice | Through Vacations",
  robots: { index: false, follow: false },
};

export default function CustomerInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton variant="article" />}>
      <ProtectedCustomerInvoice params={params} />
    </Suspense>
  );
}

async function ProtectedCustomerInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession();
  if (!session?.user?.id) {
    redirect(`/sign-in?redirect_url=${encodeURIComponent(`/invoice/${id}`)}`);
  }
  return <BookingConfirmation mode="customer" />;
}
