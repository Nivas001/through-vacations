import type { Metadata } from "next";
import { getDestinations } from "@/lib/data/packages";
import { DestinationView } from "@/components/destinations/destination-view";
import { COMPANY, siteUrl } from "@/lib/site";

export async function generateStaticParams() {
  return (await getDestinations()).map((d) => ({ slug: d.slug }));
}
export async function generateMetadata({ params }: PageProps<"/destinations/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const d = (await getDestinations()).find((x) => x.slug === slug);
  if (!d) return { title: "Destination" };
  const description = d.packages[0]?.summary ?? `Explore ${d.name} tour packages and custom itineraries with ${COMPANY.brand}.`;
  return {
    title: `${d.name} Tour Packages & Travel Guide`,
    description,
    alternates: { canonical: `${siteUrl}/destinations/${d.slug}` },
    openGraph: {
      title: `${d.name} Holidays | ${COMPANY.brand}`,
      description,
      url: `${siteUrl}/destinations/${d.slug}`,
      images: [{ url: d.image, alt: `${d.name} — ${COMPANY.brand}` }],
    },
  };
}

export default async function DestinationPage({ params }: PageProps<"/destinations/[slug]">) {
  const { slug } = await params;
  const dest = (await getDestinations()).find((x) => x.slug === slug) ?? null;
  const jsonLd = dest
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "TouristDestination",
            name: dest.name,
            description: dest.packages[0]?.summary ?? `Curated ${dest.name} holiday packages by ${COMPANY.brand}.`,
            image: `${siteUrl}${dest.image}`,
            url: `${siteUrl}/destinations/${dest.slug}`,
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
              { "@type": "ListItem", position: 2, name: "Destinations", item: `${siteUrl}/destinations` },
              { "@type": "ListItem", position: 3, name: dest.name, item: `${siteUrl}/destinations/${dest.slug}` },
            ],
          },
        ],
      }
    : null;

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <DestinationView slug={slug} initial={dest} />
    </>
  );
}
