import type { Metadata } from "next";
import { getDestinations } from "@/lib/data/packages";
import { DestinationView } from "@/components/destinations/destination-view";

export async function generateStaticParams() {
  return (await getDestinations()).map((d) => ({ slug: d.slug }));
}
export async function generateMetadata({ params }: PageProps<"/destinations/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const d = (await getDestinations()).find((x) => x.slug === slug);
  return d ? { title: d.name, description: d.packages[0].summary } : { title: "Destination" };
}

export default async function DestinationPage({ params }: PageProps<"/destinations/[slug]">) {
  const { slug } = await params;
  return <DestinationView slug={slug} initial={(await getDestinations()).find((x) => x.slug === slug) ?? null} />;
}
