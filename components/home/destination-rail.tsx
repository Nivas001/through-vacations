"use client";
import CarouselCards, { type RailItem } from "@/components/kokonutui/carousel-cards";
import { useSaved } from "@/components/saved/saved-provider";
import { Accent } from "@/components/brand/section-heading";

export type RailTrip = { slug: string; title: string; destination: string; region: string; image: string; nights: number; months: string };

/** Cover-flow rail of trips you flick with momentum; the heart writes to the site wishlist. */
export function DestinationRail({ trips }: { trips: RailTrip[] }) {
  const { saved, toggle } = useSaved();
  const items: RailItem[] = trips.map((t) => ({
    id: t.slug,
    title: t.title,
    location: `${t.destination} · ${t.nights} nights`,
    image: t.image,
    badge: t.region,
    dates: `Best ${t.months}`,
    href: `/packages/${t.slug}`,
  }));

  return (
    <section className="mx-auto max-w-7xl pt-24 sm:px-2">
      <CarouselCards
        items={items}
        title="Where to next"
        favorites={saved}
        onToggleFavorite={(id) => toggle(id)}
        header={
          <div className="min-w-0 sm:px-2">
            <p className="mb-3 text-sm font-semibold tracking-[0.18em] text-brand uppercase">Flick through</p>
            <h2 className="text-4xl leading-[1] font-extrabold tracking-[-0.03em] sm:text-6xl"><Accent text="Where to *next?*" /></h2>
          </div>
        }
      />
    </section>
  );
}
