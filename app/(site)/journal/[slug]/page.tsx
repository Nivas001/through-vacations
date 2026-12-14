import type { Metadata } from "next";
import { getStory, stories } from "@/lib/mock/stories";
import { StoryView } from "@/components/journal/story-view";
import { COMPANY, siteUrl } from "@/lib/site";

export function generateStaticParams() {
  return stories.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const s = getStory((await params).slug);
  if (!s) return { title: "Journal" };
  return {
    title: s.title,
    description: s.body[0],
    alternates: { canonical: `${siteUrl}/journal/${s.slug}` },
    openGraph: {
      type: "article",
      title: `${s.title} | ${COMPANY.brand}`,
      description: s.body[0],
      url: `${siteUrl}/journal/${s.slug}`,
      images: [{ url: s.image, alt: s.title }],
    },
  };
}

export default async function StoryPage({ params }: PageProps<"/journal/[slug]">) {
  const slug = (await params).slug;
  const s = getStory(slug);
  const jsonLd = s
    ? {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "BlogPosting",
            headline: s.title,
            description: s.body[0],
            image: `${siteUrl}${s.image}`,
            url: `${siteUrl}/journal/${s.slug}`,
            author: { "@type": "Organization", name: COMPANY.brand, url: siteUrl },
            publisher: {
              "@type": "Organization",
              name: COMPANY.brand,
              logo: { "@type": "ImageObject", url: `${siteUrl}/icons/icon-512.png` },
            },
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
              { "@type": "ListItem", position: 2, name: "Journal", item: `${siteUrl}/journal` },
              { "@type": "ListItem", position: 3, name: s.title, item: `${siteUrl}/journal/${s.slug}` },
            ],
          },
        ],
      }
    : null;

  return (
    <>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <StoryView slug={slug} />
    </>
  );
}
