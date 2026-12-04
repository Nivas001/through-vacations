"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, Quote, Star } from "lucide-react";
import SlideTextButton from "@/components/kokonutui/slide-text-button";
import { TestimonialPhotos } from "@/components/services/testimonial-photos";
import { SectionHeading } from "@/components/brand/section-heading";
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
    <section id="traveller-reviews" className="mx-auto max-w-7xl scroll-mt-32 px-4 pt-16 pb-16 sm:px-6 sm:pt-24" aria-label="Customer testimonials">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <SectionHeading eyebrow="Customer Testimonials" title="Real trips, *real* stories">
          Google reviews and trip photos shared by Through Vacations travellers.
        </SectionHeading>
        <SlideTextButton
          href="/testimonials"
          text="View all testimonials"
          hoverText="Read all stories →"
          animateIn={false}
          className="h-12 rounded-full bg-primary px-7 text-sm font-bold text-primary-foreground hover:bg-primary/90 md:min-w-52"
        />
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {items.map((item) => (
          <article
            key={item.id}
            className="flex min-w-0 flex-col overflow-hidden rounded-[1.75rem] border bg-card shadow-sm motion-safe:transition motion-safe:hover:-translate-y-1 motion-safe:hover:shadow-lg"
          >
            <TestimonialPhotos photos={item.photos} caption={`${item.customerName} in ${item.destination}`} />
            <div className="flex flex-1 flex-col p-6 sm:p-7">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-0.5" role="img" aria-label={`${item.rating} out of 5 stars`}>
                  {Array.from({ length: item.rating }).map((_, idx) => (
                    <Star key={idx} aria-hidden="true" className="size-4 fill-amber-400 text-amber-400" />
                  ))}
                  </div>
                  <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-bold text-secondary-foreground">
                    {item.source || "Google Reviews"}
                  </span>
                </div>

                <div className="relative mt-4 flex-1">
                  <Quote aria-hidden="true" className="mb-2 size-5 text-brand/35" />
                  <p className="line-clamp-4 text-sm leading-relaxed text-foreground/90">
                    {item.quote}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between gap-3 border-t pt-4">
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-extrabold">{item.customerName}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {item.destination}
                      {item.tripDuration ? ` · ${item.tripDuration}` : ""}
                    </p>
                  </div>
                  <Link
                    href={`/testimonials#review-${item.id}`}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-extrabold text-brand underline-offset-4 hover:underline"
                    aria-label={`Read ${item.customerName}’s review`}
                  >
                    Read more <ArrowUpRight className="size-3.5" />
                  </Link>
                </div>
              </div>
            </article>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-card/70 px-5 py-4 text-sm">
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
