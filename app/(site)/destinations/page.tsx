import type { Metadata } from "next";
import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { boardRow, getDestinations } from "@/lib/data/packages";
import { ideaDestinations } from "@/lib/mock/packages";
import { PageIntro } from "@/components/layout/page-intro";
import { ArtGlobe } from "@/components/illustrations";
import { SectionHeading } from "@/components/brand/section-heading";
import { DepartureBoard } from "@/components/destinations/departure-board";
import { CurvedRibbon, type RibbonItem } from "@/components/fx/curved-ribbon";
import { Reveal } from "@/components/fx/reveal";

import { buildPageMetadata, breadcrumbListJsonLd, itemListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";

const destTitle = "India & International Destinations";
const destDescription =
  "Explore domestic India & international destinations by Through Vacations — Pondicherry, Kashmir, Ladakh, Kerala, Andaman, Maldives, Thailand, Bali & Dubai.";

export const metadata: Metadata = buildPageMetadata({
  title: destTitle,
  description: destDescription,
  path: "/destinations",
  image: "/media/andaman.webp",
  imageAlt: "Holiday Destinations Planned by Through Vacations",
});

export default async function DestinationsPage() {
  const dests = await getDestinations();
  const rows = dests.map(boardRow);
  const bento = dests.slice(0, 7);
  const ribbonItems: RibbonItem[] = dests.map((d) => ({
    id: d.slug,
    title: d.name,
    subtitle: `${d.packages.length} published ${d.packages.length === 1 ? "route" : "routes"} · ${d.region}`,
    badge: d.region,
    meta: d.packages[0]?.facts?.code ? `${d.packages[0].facts.code} · ${d.packages[0].facts.fromChennai}` : d.region,
    image: d.image,
    href: `/destinations/${d.slug}`,
    filterKey: d.region,
  }));
  const span = ["col-span-2 sm:col-span-2 sm:row-span-2", "", "", "", "col-span-2 sm:col-span-2", "", ""];
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/destinations", name: destTitle, description: destDescription, type: "CollectionPage" }),
      itemListJsonLd({
        name: "Through Vacations Holiday Destinations",
        items: dests.map((d) => ({
          name: d.name,
          path: `/destinations/${d.slug}`,
          image: d.image,
        })),
      }),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "Destinations", path: "/destinations" },
      ]),
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageIntro art={<ArtGlobe />} eyebrow="Destinations" title="Places we plan, and places we *could*">
        Pick a row to see where it leads. Every place here has a published route; anywhere else, just ask.
      </PageIntro>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <CurvedRibbon
          items={ribbonItems}
          variant="sunlit"
          eyebrow="Panoramic Horizon · 3D Ribbon"
          title="Swipe through"
          accentWord="destinations"
          subtitle="A sunlit panoramic ribbon of every published Through Vacations destination — filter by region or drag to explore."
          filters={["India", "International"]}
          ctaLabel="Explore destination"
          className="mb-14"
        />

        <DepartureBoard rows={rows} />

        <section className="mt-16 sm:mt-28">
          <SectionHeading eyebrow="In pictures" title="A few *views* to start with" />
          <div className="mt-6 grid grid-cols-2 auto-rows-[145px] gap-2.5 sm:mt-10 sm:grid-cols-4 sm:auto-rows-[220px] sm:gap-3">
            {bento.map((d, i) => (
              <Reveal key={d.slug} delay={i * 60} className={span[i]}>
                <Link href={`/destinations/${d.slug}`} className="group relative block h-full overflow-hidden rounded-2xl bg-secondary sm:rounded-[1.5rem]">
                  <Image src={d.image} alt="" fill sizes="(min-width:640px) 25vw, 50vw" quality={85} className="object-cover transition duration-700 group-hover:scale-105" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <span className="absolute inset-x-3 bottom-3 flex items-end justify-between text-white sm:inset-x-5 sm:bottom-4">
                    <span className="serif text-xl leading-none sm:text-4xl">{d.name}</span>
                    <ArrowUpRight className="mb-0.5 size-4 opacity-0 transition group-hover:opacity-100 sm:mb-1 sm:size-5" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="mt-28">
          <SectionHeading eyebrow="Ask us" title="More places we have *planned* for">
            These do not have a published package yet. Request a quote and we will shape one.
          </SectionHeading>
          <ul className="mt-8 flex flex-wrap gap-3">
            {ideaDestinations.map((n) => (
              <li key={n}><Link href={`/plan?trip=${encodeURIComponent(n)}`} className="inline-block rounded-full border-2 bg-card px-5 py-2.5 text-sm font-medium transition hover:border-primary hover:bg-primary hover:text-primary-foreground">{n}</Link></li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
