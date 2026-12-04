import type { Metadata } from "next";
import { EventView } from "@/components/departures/event-view";
import { getPackage } from "@/lib/data/packages";
import { COMPANY, formatINR, siteUrl } from "@/lib/site";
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
    return {
      title: "Upcoming Event — Stranger & Group Trip",
      description: "Inspect the full day-by-day itinerary, live available seats, and rules for this Through Vacations upcoming departure.",
    };
  }
  const pkg = await getPackage(dep.packageSlug);
  const title = dep.title || pkg?.title || "Upcoming Group Departure";
  const seatsLeft = dep.status === "full" ? 0 : Math.max(0, dep.seatsTotal - dep.seatsBooked - dep.websiteSeats);
  const priceText = dep.price ? ` · From ${formatINR(dep.price)}/person` : "";
  const description = `${dep.startDate}${dep.endDate ? ` to ${dep.endDate}` : ""}${dep.from ? ` from ${dep.from}` : ""}${priceText}. ${seatsLeft > 0 ? `${seatsLeft} of ${dep.seatsTotal} seats open.` : "Waitlist open."} View full itinerary, rules & block seats online.`;
  const image = pkg?.image || "/media/maldives.webp";

  return {
    title: `${title} (${dep.startDate})`,
    description,
    alternates: { canonical: `${siteUrl}/upcoming/${dep.id}` },
    openGraph: {
      title: `${title} | ${COMPANY.brand}`,
      description,
      url: `${siteUrl}/upcoming/${dep.id}`,
      images: [{ url: image, alt: pkg?.imageAlt || title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | ${COMPANY.brand}`,
      description,
      images: [image],
    },
  };
}

export default async function UpcomingEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const dep = await loadEvent(id);
  const pkg = dep ? await getPackage(dep.packageSlug) : null;
  const seatsLeft = dep ? (dep.status === "full" ? 0 : Math.max(0, dep.seatsTotal - dep.seatsBooked - dep.websiteSeats)) : 0;

  const jsonLd = dep
    ? {
        "@context": "https://schema.org",
        "@type": "Event",
        name: dep.title || pkg?.title || "Through Vacations Group Departure",
        startDate: dep.startDate,
        ...(dep.endDate && { endDate: dep.endDate }),
        eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
        eventStatus: "https://schema.org/EventScheduled",
        image: `${siteUrl}${pkg?.image || "/media/maldives.webp"}`,
        description: dep.note || pkg?.summary || "Curated upcoming stranger & group trip by Through Vacations.",
        location: {
          "@type": "Place",
          name: pkg?.destination || dep.from || "India",
          address: dep.from || "Puducherry, India",
        },
        organizer: {
          "@type": "Organization",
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
      }
    : null;

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <EventView id={id} />
    </>
  );
}
