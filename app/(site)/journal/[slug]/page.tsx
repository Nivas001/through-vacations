import type { Metadata } from "next";
import { getLiveStory } from "@/lib/data/stories";
import { stories } from "@/lib/mock/stories";
import { StoryView } from "@/components/journal/story-view";
import { COMPANY, siteUrl } from "@/lib/site";
import {
  absoluteUrl,
  breadcrumbListJsonLd,
  buildPageMetadata,
  organizationRef,
  safeJsonLd,
  SITE_CONTENT_DATE,
  truncateMeta,
} from "@/lib/seo";

export function generateStaticParams() {
  return stories.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const s = await getLiveStory((await params).slug);
  if (!s) {
    return {
      title: "Travel Journal",
      robots: { index: false, follow: true },
    };
  }
  const seoTitle = s.title.length <= 44 ? s.title : truncateMeta(s.title, 44);
  return buildPageMetadata({
    title: seoTitle,
    description: s.body[0],
    path: `/journal/${s.slug}`,
    ogTitle: `${s.title} | ${COMPANY.brand}`,
    image: s.image,
    imageAlt: s.title,
    type: "article",
    publishedTime: COMPANY.establishedIso,
    modifiedTime: SITE_CONTENT_DATE,
    section: s.category,
  });
}

export default async function StoryPage({ params }: PageProps<"/journal/[slug]">) {
  const slug = (await params).slug;
  const s = await getLiveStory(slug);
  const jsonLd = s
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "BlogPosting",
            "@id": `${siteUrl}/journal/${s.slug}#article`,
            mainEntityOfPage: {
              "@type": "WebPage",
              "@id": `${siteUrl}/journal/${s.slug}`,
            },
            headline: s.title,
            description: truncateMeta(s.body[0], 200),
            image: absoluteUrl(s.image),
            url: `${siteUrl}/journal/${s.slug}`,
            articleSection: s.category,
            inLanguage: "en-IN",
            datePublished: COMPANY.establishedIso,
            dateModified: SITE_CONTENT_DATE,
            author: {
              "@type": "Organization",
              ...organizationRef(),
              name: COMPANY.brand,
              url: siteUrl,
            },
            publisher: {
              "@type": "Organization",
              ...organizationRef(),
              name: COMPANY.brand,
              logo: { "@type": "ImageObject", url: `${siteUrl}/icons/icon-512.png`, width: 512, height: 512 },
            },
          },
          breadcrumbListJsonLd([
            { name: "Home", path: "" },
            { name: "Journal", path: "/journal" },
            { name: s.title, path: `/journal/${s.slug}` },
          ]),
        ],
      }
    : null;

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />}
      <StoryView slug={slug} />
    </>
  );
}
