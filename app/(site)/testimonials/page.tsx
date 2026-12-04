import type { Metadata } from "next";
import { TestimonialsFeed } from "@/components/services/testimonials-feed";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Customer Testimonials & Verified Google Reviews",
  description: "Read verified traveller reviews for Through Vacations (Puducherry) or share your own Google Review after your trip.",
  alternates: { canonical: `${siteUrl}/testimonials` },
};

export default function TestimonialsPage() {
  return <TestimonialsFeed />;
}
