import type { Metadata } from "next";
import { getPackage, getPackages } from "@/lib/data/packages";
import { PackageView } from "@/components/packages/package-view";
import { COMPANY, siteUrl } from "@/lib/site";

export async function generateStaticParams() {
  return (await getPackages()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/packages/[slug]">): Promise<Metadata> {
  const pkg = await getPackage((await params).slug);
  if (!pkg) return { title: "Holiday" };
  return {
    title: `${pkg.title} Tour Package (${pkg.durationLabel})`,
    description: pkg.summary,
    alternates: { canonical: `${siteUrl}/packages/${pkg.slug}` },
    openGraph: {
      title: `${pkg.title} — ${pkg.tagline} | ${COMPANY.brand}`,
      description: pkg.summary,
      images: [{ url: pkg.image, alt: pkg.imageAlt || pkg.title }],
    },
  };
}

export default async function PackagePage({ params }: PageProps<"/packages/[slug]">) {
  const { slug } = await params;
  const pkg = await getPackage(slug);

  const jsonLd = pkg
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "TouristTrip",
            name: `${pkg.title} — ${pkg.durationLabel}`,
            description: pkg.summary,
            image: `${siteUrl}${pkg.image}`,
            touristType: pkg.styles,
            provider: { "@type": "TravelAgency", name: COMPANY.brand, url: siteUrl },
            ...(pkg.itinerary.length > 0 && {
              itinerary: {
                "@type": "ItemList",
                numberOfItems: pkg.itinerary.length,
                itemListElement: pkg.itinerary.map((step, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  name: step.title,
                  description: step.description,
                })),
              },
            }),
            ...(pkg.price && {
              offers: {
                "@type": "Offer",
                priceCurrency: "INR",
                price: pkg.price,
                url: `${siteUrl}/packages/${pkg.slug}`,
                availability: "https://schema.org/InStock",
              },
            }),
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
              {
                "@type": "ListItem",
                position: 2,
                name: pkg.region === "India" ? "Domestic Tours" : "International Tours",
                item: `${siteUrl}/${pkg.region === "India" ? "domestic" : "international"}`,
              },
              { "@type": "ListItem", position: 3, name: pkg.title, item: `${siteUrl}/packages/${pkg.slug}` },
            ],
          },
        ],
      }
    : null;

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <PackageView slug={slug} initial={pkg} />
    </>
  );
}
