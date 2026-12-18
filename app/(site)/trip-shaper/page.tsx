import type { Metadata } from "next";
import { getPackages } from "@/lib/data/packages";
import { TripShaper } from "@/components/shaper/trip-shaper";
import { PageIntro } from "@/components/layout/page-intro";

import { buildPageMetadata, breadcrumbListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";

const shaperTitle = "Interactive Trip Shaper & Holiday Planner";
const shaperDescription =
  "Pick your boarding city, travel style, dates & destinations to shape your custom India or international holiday ticket with Through Vacations.";

export const metadata: Metadata = buildPageMetadata({
  title: shaperTitle,
  description: shaperDescription,
  path: "/trip-shaper",
});

export default async function TripShaperPage({ searchParams }: PageProps<"/trip-shaper">) {
  const t = (await searchParams).trip;
  const packages = await getPackages();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/trip-shaper", name: shaperTitle, description: shaperDescription }),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "Trip Shaper", path: "/trip-shaper" },
      ]),
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageIntro eyebrow="Trip Shaper" title="Shape it, then *board it*">
        Pick where you board, choose your seats and shape your holiday. Then collect your trip ticket. Nothing to pay here: a planner confirms flights, seats and price.
      </PageIntro>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <TripShaper packages={packages} initial={typeof t === "string" ? t : undefined} />
      </div>
    </>
  );
}
