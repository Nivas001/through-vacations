import type { Metadata } from "next";
import { getPackage, getPackages } from "@/lib/data/packages";
import { DEFAULT_TESTIMONIALS, matchTestimonialsForPackage } from "@/lib/data/testimonials";
import { PackageView } from "@/components/packages/package-view";
import { COMPANY, siteUrl } from "@/lib/site";
import {
  absoluteUrl,
  breadcrumbListJsonLd,
  buildPageMetadata,
  formatPackageSeoTitle,
  organizationRef,
  safeJsonLd,
  truncateMeta,
} from "@/lib/seo";

export async function generateStaticParams() {
  return (await getPackages()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/packages/[slug]">): Promise<Metadata> {
  const pkg = await getPackage((await params).slug);
  if (!pkg) {
    return {
      title: "Holiday Package",
      robots: { index: false, follow: true },
    };
  }
  const title = formatPackageSeoTitle(pkg);
  return buildPageMetadata({
    title,
    description: pkg.summary,
    path: `/packages/${pkg.slug}`,
    ogTitle: `${pkg.title} — ${pkg.tagline} | ${COMPANY.brand}`,
    image: pkg.image,
    imageAlt: pkg.imageAlt || `${pkg.title} tour package by ${COMPANY.brand}`,
  });
}

export default async function PackagePage({ params }: PageProps<"/packages/[slug]">) {
  const { slug } = await params;
  const pkg = await getPackage(slug);
  const matchedReviews = pkg ? matchTestimonialsForPackage(DEFAULT_TESTIMONIALS, pkg) : [];
  const averageRating =
    matchedReviews.length > 0
      ? Number((matchedReviews.reduce((sum, r) => sum + r.rating, 0) / matchedReviews.length).toFixed(1))
      : null;

  const tierPrices = pkg
    ? (pkg.modes ?? [])
        .flatMap((m) => m.plans.map((pl) => pl.pricePerPerson))
        .filter((n): n is number => typeof n === "number" && n > 0)
    : [];
  const allPrices = pkg
    ? [...tierPrices, ...(typeof pkg.price === "number" && pkg.price > 0 ? [pkg.price] : [])]
    : [];
  const lowPrice = allPrices.length ? Math.min(...allPrices) : null;
  const highPrice = allPrices.length ? Math.max(...allPrices) : null;

  const offerNode =
    pkg && lowPrice !== null
      ? highPrice !== null && highPrice > lowPrice
        ? {
            "@type": "AggregateOffer",
            priceCurrency: "INR",
            lowPrice,
            highPrice,
            offerCount: Math.max(1, tierPrices.length),
            url: `${siteUrl}/packages/${pkg.slug}`,
            availability: "https://schema.org/InStock",
            seller: organizationRef(),
          }
        : {
            "@type": "Offer",
            priceCurrency: "INR",
            price: lowPrice,
            url: `${siteUrl}/packages/${pkg.slug}`,
            availability: "https://schema.org/InStock",
            seller: organizationRef(),
          }
      : null;

  const jsonLd = pkg
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "TouristTrip",
            "@id": `${siteUrl}/packages/${pkg.slug}#trip`,
            url: `${siteUrl}/packages/${pkg.slug}`,
            name: `${pkg.title} — ${pkg.durationLabel}`,
            description: truncateMeta(pkg.summary, 300),
            image: absoluteUrl(pkg.image),
            touristType: pkg.styles,
            provider: {
              "@type": "TravelAgency",
              "@id": `${siteUrl}/#organization`,
              name: COMPANY.brand,
              url: siteUrl,
            },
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
            ...(offerNode && { offers: offerNode }),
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
          breadcrumbListJsonLd([
            { name: "Home", path: "" },
            {
              name: pkg.region === "India" ? "Domestic Tours" : "International Tours",
              path: pkg.region === "India" ? "/domestic" : "/international",
            },
            ...(pkg.isCombo ? [{ name: "Combo Packages", path: "/combos" }] : []),
            { name: pkg.title, path: `/packages/${pkg.slug}` },
          ]),
        ],
      }
    : null;

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />}
      <PackageView slug={slug} initial={pkg} />
    </>
  );
}
