import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { WorldClock } from "@/components/clock/world-clock";
import { buildPageMetadata, breadcrumbListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";

const tzTitle = "World Clock & Travel Time Zones";
const tzDescription =
  "Compare local time in India (IST) with Dubai, Maldives, Thailand, Bali, Singapore, Vietnam & worldwide — slide through the day to plan flights and calls.";

export const metadata: Metadata = buildPageMetadata({
  title: tzTitle,
  description: tzDescription,
  path: "/time-zones",
});

export default function TimeZonesPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/time-zones", name: tzTitle, description: tzDescription }),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "World Clock", path: "/time-zones" },
      ]),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageIntro eyebrow="World clock" title="What time is it *there*?">
        Every city you care about, side by side. Drag the clocks to plan a call, a flight or a surprise, and see the best time to ring home.
      </PageIntro>
      <div className="mx-auto max-w-7xl px-2 sm:px-6">
        <WorldClock />
      </div>
    </>
  );
}
