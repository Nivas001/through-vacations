import type { Metadata } from "next";
import { getPackages } from "@/lib/data/packages";
import { TripShaper } from "@/components/shaper/trip-shaper";
import { PageIntro } from "@/components/layout/page-intro";

import { COMPANY, siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Trip Shaper",
  description: "Pick where you board, choose your seats, shape your holiday and collect your trip ticket with Through Vacations.",
  alternates: { canonical: `${siteUrl}/trip-shaper` },
  openGraph: {
    title: `Trip Shaper | ${COMPANY.brand}`,
    description: "Interactive holiday planner by Through Vacations — pick your boarding city, travel style, and destinations.",
    url: `${siteUrl}/trip-shaper`,
  },
};

export default async function TripShaperPage({ searchParams }: PageProps<"/trip-shaper">) {
  const t = (await searchParams).trip;
  const packages = await getPackages();
  return (
    <>
      <PageIntro eyebrow="Trip Shaper" title="Shape it, then *board it*">
        Pick where you board, choose your seats and shape your holiday. Then collect your trip ticket. Nothing to pay here: a planner confirms flights, seats and price.
      </PageIntro>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <TripShaper packages={packages} initial={typeof t === "string" ? t : undefined} />
      </div>
    </>
  );
}
