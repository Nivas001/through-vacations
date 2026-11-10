import type { Metadata } from "next";
import { getPackage } from "@/lib/data/packages";
import { BookView } from "@/components/booking/book-view";

/** Reads the URL, so navigation may wait on the server; opt out of instant-navigation validation. */
export const instant = false;

export const metadata: Metadata = { title: "Reserve your trip" };

export default async function BookPage({ params, searchParams }: PageProps<"/book/[slug]">) {
  const { slug } = await params;
  const pkg = await getPackage(slug);
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k][0] : sp[k]);
  const initial = {
    ...(one("date") && { date: one("date") }),
    ...(one("adults") && { adults: Math.min(12, Math.max(1, Number(one("adults")) || 2)) }),
    ...(one("children") && { children: Math.min(8, Math.max(0, Number(one("children")) || 0)) }),
  };
  return <BookView slug={slug} pkg={pkg} initial={initial} />;
}
