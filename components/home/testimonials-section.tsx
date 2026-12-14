"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { TestimonialsHero } from "@/components/services/testimonials-hero";
import { DEFAULT_TESTIMONIALS, type TestimonialItem } from "@/lib/data/testimonials";
import { GOOGLE_REVIEW_URL } from "@/lib/site";

const initialReviews = DEFAULT_TESTIMONIALS.filter((t) => t.published);

export function HomeTestimonials() {
  const [items, setItems] = useState<TestimonialItem[]>(initialReviews);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/services?kind=testimonials", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { testimonials?: TestimonialItem[] } | null) => {
        if (!controller.signal.aborted && d?.testimonials && d.testimonials.length > 0) {
          setItems(d.testimonials);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (!items.length) return null;

  return (
    <section id="traveller-reviews" className="scroll-mt-24 pt-9 pb-8 sm:pt-14 sm:pb-12 lg:scroll-mt-32 lg:pt-24 lg:pb-16" aria-label="Customer testimonials">
      <TestimonialsHero reviews={items} />

      <div className="mx-auto mt-4 flex w-[calc(100%-1.5rem)] max-w-7xl flex-wrap items-center justify-between gap-2.5 rounded-2xl border bg-card/70 px-3.5 py-3 text-xs sm:mt-6 sm:w-[calc(100%-3rem)] sm:px-5 sm:py-4 sm:text-sm lg:mt-8 lg:gap-4">
        <p className="max-lg:hidden text-muted-foreground">
          Travelled with Through Vacations? Share your experience on Google.
        </p>
        <div className="flex flex-wrap items-center gap-3.5 lg:gap-4">
          <a
            href={GOOGLE_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold text-brand underline-offset-4 hover:underline lg:gap-1.5"
          >
            Write a Google Review <ArrowUpRight className="size-3.5 lg:size-4" />
          </a>
          <Link
            href="/testimonials"
            className="inline-flex items-center gap-1 font-bold text-foreground underline-offset-4 hover:underline lg:gap-1.5"
          >
            View all reviews <ArrowUpRight className="size-3.5 lg:size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
