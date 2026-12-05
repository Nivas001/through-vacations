import { ProfileSkeleton } from "@/components/ui/loading-skeletons";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageIntro } from "@/components/layout/page-intro";
import { ProfileDashboard } from "@/components/profile/profile-dashboard";

export const metadata: Metadata = {
  title: "My Profile & Trips",
  description: "Track your blocked seats, booked tours, payment status, confirmed itineraries, hotels, pickup times, and vouchers.",
  robots: { index: false, follow: false },
};

export default function ProfilePage() {
  return (
    <>
      <PageIntro eyebrow="Profile" title="Your trips, *all in one place*">
        Track active bookings, blocked seats on upcoming stranger trips, confirmed itineraries, hotels, payments, and vouchers.
      </PageIntro>
      <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <Suspense fallback={<ProfileSkeleton />}>
          <ProfileDashboard />
        </Suspense>
      </div>
    </>
  );
}
