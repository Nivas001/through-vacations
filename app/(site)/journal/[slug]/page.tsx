import type { Metadata } from "next";
import { getStory, stories } from "@/lib/mock/stories";
import { StoryView } from "@/components/journal/story-view";

/** Reads the URL, so navigation may wait on the server; opt out of instant-navigation validation. */
export const instant = false;

export function generateStaticParams() {
  return stories.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/journal/[slug]">): Promise<Metadata> {
  const s = getStory((await params).slug);
  return s ? { title: s.title, description: s.body[0] } : { title: "Journal" };
}

export default async function StoryPage({ params }: PageProps<"/journal/[slug]">) {
  return <StoryView slug={(await params).slug} />;
}
