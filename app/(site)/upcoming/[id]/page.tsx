import type { Metadata } from "next";
import { EventView } from "@/components/departures/event-view";
import { getPackage } from "@/lib/data/packages";
import { COMPANY, formatINR, siteUrl } from "@/lib/site";
import {
  absoluteUrl,
  breadcrumbListJsonLd,
  buildPageMetadata,
  DEFAULT_OG_IMAGE,
  organizationRef,
  safeJsonLd,
  truncateMeta,
} from "@/lib/seo";
import { getDeparture, travelDb } from "@/lib/travel/db";
import type { PublishedDeparture } from "@/lib/travel/types";

async function loadEvent(id: string): Promise<PublishedDeparture | null> {
  if (process.env.NEXT_PHASE === "phase-production-build") return null;
  try {
    const db = await travelDb();
    const dep = await getDeparture(db, id);
    return dep && dep.published && dep.status !== "closed" ? dep : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const dep = await loadEvent(id);
  if (!dep) {
    return buildPageMetadata({
      title: "Upcoming Stranger & Group Trip",
      description:
        "Inspect the full day-by-day itinerary, live available seats, and rules for this Through Vacations upcoming group departure.",
      path: `/upcoming/${id}`,
      noIndex: true,
    });
  }
  const pkg = await getPackage(dep.packageSlug);
  const title = dep.title || pkg?.title || "Upcoming Group Departure";
  const seatsLeft = dep.status === "full" ? 0 : Math.max(0, dep.seatsTotal - dep.seatsBooked - dep.websiteSeats);
  const priceText = dep.price ? ` · From ${formatINR(dep.price)}/person` : "";
  const description = `${dep.startDate}${dep.endDate ? ` to ${dep.endDate}` : ""}${dep.from ? ` from ${dep.from}` : ""}${priceText}. ${seatsLeft > 0 ? `${seatsLeft} of ${dep.seatsTotal} seats open.` : "Waitlist open."} View itinerary & block seats online.`;

  return buildPageMetadata({
    title: truncateMeta(`${title} (${dep.startDate})`, 44),
    description,
    path: `/upcoming/${dep.id}`,
    ogTitle: `${title} (${dep.startDate}) | ${COMPANY.brand}`,
    image: pkg?.image || DEFAULT_OG_IMAGE.url,
    imageAlt: pkg?.imageAlt || title,
  });
}

export default async function UpcomingEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const dep = await loadEvent(id);
  const pkg = dep ? await getPackage(dep.packageSlug) : null;
  const seatsLeft = dep ? (dep.status === "full" ? 0 : Math.max(0, dep.seatsTotal - dep.seatsBooked - dep.websiteSeats)) : 0;

  const jsonLd = dep
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "Event",
            "@id": `${siteUrl}/upcoming/${dep.id}#event`,
            name: dep.title || pkg?.title || "Through Vacations Group Departure",
            startDate: dep.startDate,
            ...(dep.endDate && { endDate: dep.endDate }),
            eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
            eventStatus: "https://schema.org/EventScheduled",
            image: absoluteUrl(pkg?.image || DEFAULT_OG_IMAGE.url),
            description: truncateMeta(
              dep.note || pkg?.summary || "Curated upcoming stranger & group trip by Through Vacations.",
              260,
            ),
            location: {
              "@type": "Place",
              name: pkg?.destination || dep.from || "India",
              address: dep.from || "Puducherry, India",
            },
            organizer: {
              "@type": "Organization",
              ...organizationRef(),
              name: COMPANY.brand,
              url: siteUrl,
            },
            ...(dep.price && {
              offers: {
                "@type": "Offer",
                price: dep.price,
                priceCurrency: "INR",
                availability: seatsLeft > 0 ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
                url: `${siteUrl}/upcoming/${dep.id}`,
              },
            }),
          },
          breadcrumbListJsonLd([
            { name: "Home", path: "" },
            { name: "Upcoming Trips", path: "/upcoming" },
            { name: dep.title || pkg?.title || "Departure", path: `/upcoming/${dep.id}` },
          ]),
        ],
      }
    : null;

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />}
      <EventView id={id} />
    </>
  );
}
