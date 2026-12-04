"use client";

import { CurvedRibbon, type RibbonItem } from "@/components/fx/curved-ribbon";
import { useSaved } from "@/components/saved/saved-provider";

export type RailTrip = {
  slug: string;
  title: string;
  destination: string;
  region: string;
  image: string;
  nights: number;
  months: string;
};

/** Homepage Midnight Curved 3D Ribbon of trips — drag, click, or arrow through; heart writes to the site wishlist. */
export function DestinationRail({ trips }: { trips: RailTrip[] }) {
  const { saved, toggle } = useSaved();
  const items: RibbonItem[] = trips.map((t) => ({
    id: t.slug,
    title: t.title,
    subtitle: `${t.destination} · ${t.nights} nights`,
    badge: t.region,
    meta: `Best ${t.months}`,
    image: t.image,
    href: `/packages/${t.slug}`,
    filterKey: t.region,
  }));

  return (
    <div className="mx-auto max-w-7xl px-4 pt-20 sm:px-6 sm:pt-28">
      <CurvedRibbon
        items={items}
        variant="midnight"
        eyebrow="Flick through · 3D Ribbon"
        title="Where to"
        accentWord="next?"
        subtitle="Drag, click any card, or filter Domestic & International — tap the heart to save trips to your wishlist."
        filters={["India", "International"]}
        ctaLabel="View itinerary"
        favorites={saved}
        onToggleFavorite={(id) => toggle(id)}
      />
    </div>
  );
}
