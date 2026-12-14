import type { Metadata } from "next";
import { getPackage, getPackages } from "@/lib/data/packages";
import { DEFAULT_TESTIMONIALS, matchTestimonialsForPackage } from "@/lib/data/testimonials";
import { PackageView } from "@/components/packages/package-view";
import { COMPANY, siteUrl } from "@/lib/site";

export async function generateStaticParams() {
  return (await getPackages()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/packages/[slug]">): Promise<Metadata> {
  const pkg = await getPackage((await params).slug);
  if (!pkg) return { title: "Holiday" };
  const isPondicherry = pkg.slug === "pondicherry";
  const title = isPondicherry
    ? `Pondicherry Tour Packages (${pkg.durationLabel}) — Book Sightseeing & Weekend Tours`
    : `${pkg.title} Tour Package (${pkg.durationLabel})`;
  return {
    title,
    description: pkg.summary,
    alternates: { canonical: `${siteUrl}/packages/${pkg.slug}` },
    openGraph: {
      title: `${pkg.title} — ${pkg.tagline} | ${COMPANY.brand}`,
      description: pkg.summary,
      url: `${siteUrl}/packages/${pkg.slug}`,
      images: [{ url: pkg.image, alt: pkg.imageAlt || pkg.title }],
    },
  };
}

export default async function PackagePage({ params }: PageProps<"/packages/[slug]">) {
  const { slug } = await params;
  const pkg = await getPackage(slug);
  const matchedReviews = pkg ? matchTestimonialsForPackage(DEFAULT_TESTIMONIALS, pkg) : [];
  const averageRating =
    matchedReviews.length > 0
      ? Number((matchedReviews.reduce((sum, r) => sum + r.rating, 0) / matchedReviews.length).toFixed(1))
      : null;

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
            ...(matchedReviews.length > 0 &&
              averageRating !== null && {
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: averageRating,
                  reviewCount: matchedReviews.length,
                  bestRating: 5,
                  worstRating: 1,
                },
                review: matchedReviews.map((r) => ({
                  "@type": "Review",
                  author: { "@type": "Person", name: r.customerName },
                  reviewRating: {
                    "@type": "Rating",
                    ratingValue: r.rating,
                    bestRating: 5,
                    worstRating: 1,
                  },
                  reviewBody: r.quote,
                  ...(r.createdAt && { datePublished: r.createdAt.slice(0, 10) }),
                })),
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
