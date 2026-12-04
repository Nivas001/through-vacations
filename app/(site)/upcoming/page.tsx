import type { Metadata } from "next";
import { ArtPassport } from "@/components/illustrations";
import { PageIntro } from "@/components/layout/page-intro";
import { UpcomingBoard } from "@/components/departures/departures";
import { StrangerTripsGuide } from "@/components/departures/stranger-trips-guide";

export const metadata: Metadata = {
  title: "Upcoming Events — Stranger & Group Trips",
  description: "Explore upcoming fixed-date stranger and group trips from Through Vacations. View full itineraries, live seat availability, rules & conditions, and block your seats.",
};

export default function UpcomingPage() {
  return (
    <>
      <PageIntro art={<ArtPassport />} eyebrow="Upcoming events · Stranger & group trips" title="Join our next *stranger trip*">
        Curated limited-seat group trips for Solo travellers, Friends &amp; Couples. Click any upcoming drop to review the stranger trip rules first, check live seats, and hold your spot free for 48 hours.
      </PageIntro>
      <div className="mx-auto max-w-7xl space-y-12 px-4 pb-16 sm:px-6">
        <StrangerTripsGuide variant="banner" />
        <UpcomingBoard />
      </div>
    </>
  );
}
