"use client";
import { useLivePackage } from "@/lib/data/live";
import { useHydrated } from "@/lib/data/store";
import type { TravelPackage } from "@/lib/types";
import { BookingFlow } from "@/components/booking/booking-flow";
import { PageIntro } from "@/components/layout/page-intro";
import { LinkButton } from "@/components/brand/link-button";
import { Skeleton } from "@/components/ui/skeleton";

type Initial = Parameters<typeof BookingFlow>[0]["initial"];

/** The reserve page for a holiday, including ones added from the travel desk. */
export function BookView({ slug, pkg: published, initial }: { slug: string; pkg: TravelPackage | null; initial: Initial }) {
  const pkg = useLivePackage(slug, published);
  const hydrated = useHydrated();
  if (!pkg) {
    if (!hydrated && !published) return <div className="mx-auto max-w-7xl px-4 pt-10 sm:px-6"><Skeleton className="h-96 rounded-[1.5rem]" /></div>;
    return (
      <>
        <PageIntro eyebrow="Reserve" title="This holiday isn't *available*">It may have been renamed or taken off the website. Tell us where you want to go and we will plan it.</PageIntro>
        <div className="mx-auto flex max-w-7xl gap-3 px-4 sm:px-6"><LinkButton href="/packages" className="h-11 px-6">See all holidays</LinkButton><LinkButton href="/plan" variant="outline" className="h-11 border-2 px-6">Custom quote</LinkButton></div>
      </>
    );
  }
  return (
    <>
      <PageIntro eyebrow="Reserve" title={`Let's plan ${pkg.destination}`} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6"><BookingFlow pkg={pkg} initial={initial} /></div>
    </>
  );
}
