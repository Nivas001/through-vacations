import type { Metadata } from "next";
import { ArtPassport } from "@/components/illustrations";
import { PageIntro } from "@/components/layout/page-intro";
import { UpcomingBoard } from "@/components/departures/departures";

export const metadata: Metadata = {
  title: "Upcoming Events — Stranger & Group Trips",
  description: "Explore upcoming fixed-date stranger and group trips from Through Vacations. View full itineraries, live seat availability, rules & conditions, and block your seats.",
};

export default function UpcomingPage() {
  return (
    <>
      <PageIntro art={<ArtPassport />} eyebrow="Upcoming events · Stranger & group trips" title="Join our next *departure*">
        Open to Solo travellers, Couples, Families, and Friends. Click any trip to inspect the full day-by-day itinerary, live available seats, and trip rules — then login when you&apos;re ready to block your seats and finalize on WhatsApp.
      </PageIntro>
      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6"><UpcomingBoard /></div>
    </>
  );
}
