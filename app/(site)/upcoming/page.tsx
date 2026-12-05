import type { Metadata } from "next";
import { StrangerTripsStory } from "@/components/departures/stranger-trips-story";
import { PageIntro } from "@/components/layout/page-intro";
import { UpcomingBoard } from "@/components/departures/departures";

export const metadata: Metadata = {
  title: "Upcoming Events — Stranger & Group Trips",
  description: "Explore upcoming fixed-date stranger and group trips from Through Vacations. View full itineraries, live seat availability, rules & conditions, and block your seats.",
};

export default function UpcomingPage() {
  return (
    <>
      <PageIntro eyebrow="Upcoming events · Stranger & group trips" title="Join our next *stranger trip*">
        Small groups, shared adventures. Find your dates, check the live seats and meet your next travel crew.
      </PageIntro>
      <div id="upcoming-events" className="mx-auto max-w-7xl scroll-mt-32 px-4 sm:px-6">
        <UpcomingBoard />
      </div>
      <StrangerTripsStory />
    </>
  );
}
