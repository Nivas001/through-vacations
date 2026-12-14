import type { Metadata } from "next";
import { getPackage } from "@/lib/data/packages";
import { BookView } from "@/components/booking/book-view";
import type { TravellerType } from "@/lib/types";

export const metadata: Metadata = {
  title: "Book your tour seats",
  robots: { index: false, follow: false },
};

const TYPES: TravellerType[] = ["Solo", "Couples", "Family", "Group"];

export default async function BookPage({ params, searchParams }: PageProps<"/book/[slug]">) {
  const { slug } = await params;
  const pkg = await getPackage(slug);
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k][0] : sp[k]);
  const rawType = one("type");
  const initial = {
    ...(one("departure") && { departureId: one("departure") }),
    ...(one("date") && { date: one("date") }),
    ...(rawType && TYPES.includes(rawType as TravellerType) && { travellerType: rawType as TravellerType }),
    ...(one("adults") && { adults: Math.min(30, Math.max(1, Number(one("adults")) || 2)) }),
    ...(one("children") && { children: Math.min(20, Math.max(0, Number(one("children")) || 0)) }),
    ...(one("mode") && { modeId: one("mode") }),
    ...(one("nights") && { nights: Math.min(14, Math.max(1, Number(one("nights")) || 1)) }),
    ...(one("tier") && { tier: one("tier") }),
    ...(one("option") && { optionId: one("option") }),
  };
  return <BookView slug={slug} pkg={pkg} initial={initial} />;
}
