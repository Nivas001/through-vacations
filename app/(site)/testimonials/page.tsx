import type { Metadata } from "next";
import { PageIntro } from "@/components/layout/page-intro";
import { ArtSuitcase } from "@/components/illustrations";
import { TestimonialsFeed } from "@/components/services/testimonials-feed";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Customer Testimonials & Verified Google Reviews",
  description: "Read verified traveller reviews for Through Vacations (Puducherry) or share your own Google Review after your trip.",
  alternates: { canonical: `${siteUrl}/testimonials` },
};

export default function TestimonialsPage() {
  return (
    <>
      <PageIntro art={<ArtSuitcase />} eyebrow="Testimonials" title="Stories from *real travellers*">
        Read reviews and browse trip photos shared by Through Vacations travellers.
      </PageIntro>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <TestimonialsFeed />
      </div>
    </>
  );
}
