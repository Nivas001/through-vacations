import type { Metadata } from "next";
import { StrangerTripsStory } from "@/components/departures/stranger-trips-story";
import { PageIntro } from "@/components/layout/page-intro";
import { UpcomingBoard } from "@/components/departures/departures";
import { buildPageMetadata, breadcrumbListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";

const upcomingTitle = "Upcoming Stranger & Group Trips";
const upcomingDescription =
  "Join fixed-date stranger and group trips from Through Vacations. Inspect full itineraries, live seat availability, trip rules & block your seats online.";

export const metadata: Metadata = buildPageMetadata({
  title: upcomingTitle,
  description: upcomingDescription,
  path: "/upcoming",
  image: "/media/ladakh.webp",
  imageAlt: "Upcoming Stranger and Group Trips by Through Vacations",
});

export default function UpcomingPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/upcoming", name: upcomingTitle, description: upcomingDescription, type: "CollectionPage" }),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "Upcoming Trips", path: "/upcoming" },
      ]),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageIntro compactTitle="Upcoming group trips" eyebrow="Upcoming events · Stranger & group trips" title="Join our next *stranger trip*">
        Small groups, shared adventures. Find your dates, check the live seats and meet your next travel crew.
      </PageIntro>
      <div id="upcoming-events" className="mx-auto max-w-7xl scroll-mt-32 px-4 sm:px-6">
        <UpcomingBoard />
      </div>
      <StrangerTripsStory />
    </>
  );
}
