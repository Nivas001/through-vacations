import type { Metadata } from "next";
import { getDestinations } from "@/lib/data/packages";
import { getPackageCoordinates } from "@/lib/data/package-coordinates";
import { DestinationView } from "@/components/destinations/destination-view";
import { COMPANY, siteUrl } from "@/lib/site";
import {
  absoluteUrl,
  breadcrumbListJsonLd,
  buildPageMetadata,
  formatDestinationSeoDescription,
  formatDestinationSeoTitle,
  itemListJsonLd,
  safeJsonLd,
} from "@/lib/seo";

export async function generateStaticParams() {
  return (await getDestinations()).map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({ params }: PageProps<"/destinations/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const d = (await getDestinations()).find((x) => x.slug === slug);
  if (!d) {
    return {
      title: "Destination",
      robots: { index: false, follow: true },
    };
  }
  const title = formatDestinationSeoTitle(d.name);
  const description = formatDestinationSeoDescription(d);
  return buildPageMetadata({
    title,
    description,
    path: `/destinations/${d.slug}`,
    ogTitle: `${d.name} Holidays & Travel Guide | ${COMPANY.brand}`,
    image: d.image,
    imageAlt: `${d.name} travel guide and holiday packages by ${COMPANY.brand}`,
  });
}

export default async function DestinationPage({ params }: PageProps<"/destinations/[slug]">) {
  const { slug } = await params;
  const dest = (await getDestinations()).find((x) => x.slug === slug) ?? null;
  const primaryPkg = dest?.packages[0];
  const coords = primaryPkg ? getPackageCoordinates(primaryPkg) : null;
  const description = dest ? formatDestinationSeoDescription(dest) : "";

  const jsonLd = dest
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "TouristDestination",
            "@id": `${siteUrl}/destinations/${dest.slug}#destination`,
            name: dest.name,
            description,
            image: absoluteUrl(dest.image),
            url: `${siteUrl}/destinations/${dest.slug}`,
            ...(coords && {
              geo: {
                "@type": "GeoCoordinates",
                latitude: coords[0],
                longitude: coords[1],
              },
            }),
          },
          ...(dest.packages.length > 0
            ? [
                itemListJsonLd({
                  name: `${dest.name} Tour Packages`,
                  items: dest.packages.map((pkg) => ({
                    name: `${pkg.title} (${pkg.durationLabel})`,
                    path: `/packages/${pkg.slug}`,
                    image: pkg.image,
                    description: pkg.summary,
                  })),
                }),
              ]
            : []),
          breadcrumbListJsonLd([
            { name: "Home", path: "" },
            { name: "Destinations", path: "/destinations" },
            { name: dest.name, path: `/destinations/${dest.slug}` },
          ]),
        ],
      }
    : null;

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />}
      <DestinationView slug={slug} initial={dest} />
    </>
  );
}
