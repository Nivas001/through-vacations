"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { TestimonialsHero } from "@/components/services/testimonials-hero";
import { DEFAULT_TESTIMONIALS, type TestimonialItem } from "@/lib/data/testimonials";
import { GOOGLE_REVIEW_URL } from "@/lib/site";

const initialFeatured = DEFAULT_TESTIMONIALS.filter((t) => t.featured).slice(0, 3);

export function HomeTestimonials() {
  const [items, setItems] = useState<TestimonialItem[]>(initialFeatured);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/services?kind=testimonials&featured=1", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { testimonials?: TestimonialItem[] } | null) => {
        if (!controller.signal.aborted && d?.testimonials && d.testimonials.length > 0) {
          setItems(d.testimonials.slice(0, 3));
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (!items.length) return null;

  return (
    <section id="traveller-reviews" className="scroll-mt-32 pt-16 pb-16 sm:pt-24" aria-label="Customer testimonials">
      <TestimonialsHero reviews={items} />

      <div className="mx-auto mt-8 flex w-[calc(100%-2rem)] max-w-7xl flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card/70 px-5 py-4 text-sm sm:w-[calc(100%-3rem)]">
        <p className="text-muted-foreground">
          Travelled with Through Vacations? Share your experience on Google.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href={GOOGLE_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-bold text-brand underline-offset-4 hover:underline"
          >
            Write a Google Review <ArrowUpRight className="size-4" />
          </a>
          <Link
            href="/testimonials"
            className="inline-flex items-center gap-1.5 font-bold text-foreground underline-offset-4 hover:underline"
          >
            View all reviews <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
