import { PageSkeleton } from "@/components/ui/loading-skeletons";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ShieldAlert } from "lucide-react";
import { BookingConfirmation } from "@/components/admin/booking-confirmation";
import { UserMenu } from "@/components/auth/user-menu";
import { travelTeamAccess } from "@/lib/travel/access";

export const metadata: Metadata = { title: "Booking confirmation" };

export default function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton variant="article" />}>
      <ProtectedInvoice params={params} />
    </Suspense>
  );
}

async function ProtectedInvoice({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { session, allowed } = await travelTeamAccess();
  if (!session.userId) redirect(`/sign-in?redirect_url=${encodeURIComponent(`/admin/invoice/${id}`)}`);
  if (!allowed) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center p-8 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-destructive/10 text-destructive">
          <ShieldAlert className="size-7" />
        </span>
        <h1 className="mt-5 font-display text-3xl font-extrabold">Admin access required</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Invoices are restricted to authorized Through Vacations administrators.
        </p>
        <div className="mt-6 flex items-center gap-4">
          <UserMenu />
          <Link href="/" className="text-sm font-bold text-brand underline underline-offset-4">
            Back to website
          </Link>
        </div>
      </main>
    );
  }
  return <BookingConfirmation />;
}
