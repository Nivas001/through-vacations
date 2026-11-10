import type { Metadata } from "next";
import { ArtPassport } from "@/components/illustrations";
import { PageIntro } from "@/components/layout/page-intro";
import { UpcomingBoard } from "@/components/departures/departures";

export const metadata: Metadata = {
  title: "Upcoming trips",
  description: "Fixed-date group departures from Through Vacations, with seats you can reserve today.",
};

export default function UpcomingPage() {
  return (
    <>
      <PageIntro art={<ArtPassport />} eyebrow="Upcoming trips" title="Group departures with *seats open*">
        Travel on a fixed date with fellow travellers. Reserve a seat and a planner confirms everything with you. No date that suits you? Every holiday also runs on dates you choose.
      </PageIntro>
      <div className="mx-auto max-w-7xl px-4 sm:px-6"><UpcomingBoard /></div>
    </>
  );
}
