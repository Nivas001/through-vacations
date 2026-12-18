import type { Metadata } from "next";
import { TestimonialsFeed } from "@/components/services/testimonials-feed";
import { DEFAULT_TESTIMONIALS } from "@/lib/data/testimonials";
import { COMPANY, siteUrl } from "@/lib/site";
import { buildPageMetadata, breadcrumbListJsonLd, organizationRef, safeJsonLd, webPageJsonLd } from "@/lib/seo";

const testimonialsTitle = "Verified Traveller Reviews & Testimonials";
const testimonialsDescription =
  "Read verified 5-star Google traveller reviews and real trip stories for Through Vacations (Puducherry) across Vietnam, Thailand, Malaysia, Singapore & India.";

export const metadata: Metadata = buildPageMetadata({
  title: testimonialsTitle,
  description: testimonialsDescription,
  path: "/testimonials",
});

export default function TestimonialsPage() {
  const publishedReviews = DEFAULT_TESTIMONIALS.filter((r) => r.published);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({
        path: "/testimonials",
        name: testimonialsTitle,
        description: testimonialsDescription,
        type: "CollectionPage",
      }),
      {
        "@type": "ItemList",
        name: "Verified Through Vacations Traveller Reviews",
        numberOfItems: publishedReviews.length,
        itemListElement: publishedReviews.map((r, idx) => ({
          "@type": "ListItem",
          position: idx + 1,
          item: {
            "@type": "Review",
            author: { "@type": "Person", name: r.customerName },
            itemReviewed: {
              "@type": "TravelAgency",
              ...organizationRef(),
              name: COMPANY.brand,
              url: siteUrl,
            },
            reviewRating: {
              "@type": "Rating",
              ratingValue: r.rating,
              bestRating: 5,
              worstRating: 1,
            },
            reviewBody: r.quote,
            ...(r.createdAt && { datePublished: r.createdAt.slice(0, 10) }),
          },
        })),
      },
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "Reviews & Testimonials", path: "/testimonials" },
      ]),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <TestimonialsFeed />
    </>
  );
}
