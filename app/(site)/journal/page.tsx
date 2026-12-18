import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { IG } from "@/lib/site";
import { stories } from "@/lib/mock/stories";
import { PageIntro } from "@/components/layout/page-intro";
import { ArtJournal } from "@/components/illustrations";
import { ExternalButton } from "@/components/brand/link-button";
import { JournalList } from "@/components/journal/journal-list";
import { buildPageMetadata, breadcrumbListJsonLd, itemListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";

const journalTitle = "Travel Journal & Route Guides";
const journalDescription =
  "Travel stories, honest destination guides, and curated day-by-day route notes across India, Southeast Asia, Maldives & Dubai from Through Vacations.";

export const metadata: Metadata = buildPageMetadata({
  title: journalTitle,
  description: journalDescription,
  path: "/journal",
  image: "/media/munnar-alleppey.webp",
  imageAlt: "Through Vacations Travel Journal and Route Guides",
});

export default function JournalPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/journal", name: journalTitle, description: journalDescription, type: "Blog" }),
      itemListJsonLd({
        name: "Through Vacations Travel Journal Stories",
        items: stories.map((s) => ({
          name: s.title,
          path: `/journal/${s.slug}`,
          image: s.image,
          description: s.body[0],
        })),
      }),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "Journal", path: "/journal" },
      ]),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <PageIntro compactTitle="Travel guides" variant="editorial" art={<ArtJournal />} eyebrow="A little inspiration" title="The journey starts *before* you go">Itinerary stories, written from the routes we share on Instagram.</PageIntro>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <JournalList stories={stories} />
        <div className="mt-16"><ExternalButton href={IG} className="h-12 px-7">Follow @throughvacations <ArrowUpRight /></ExternalButton></div>
      </div>
    </>
  );
}
