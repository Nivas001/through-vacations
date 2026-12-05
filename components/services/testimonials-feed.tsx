"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Clock, MapPin, Quote, ShieldCheck, Star } from "lucide-react";
import SlideTextButton from "@/components/kokonutui/slide-text-button";
import { TestimonialPhotos } from "./testimonial-photos";
import { TestimonialsHero } from "./testimonials-hero";
import { DEFAULT_TESTIMONIALS, type TestimonialItem } from "@/lib/data/testimonials";
import { GOOGLE_REVIEW_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

function destinationGroup(dest: string) {
  const lower = dest.toLowerCase();
  if (lower.includes("vietnam") || lower.includes("phu quoc") || lower.includes("da nang")) return "Vietnam";
  if (lower.includes("thailand")) return "Thailand";
  if (lower.includes("malaysia")) return "Malaysia";
  if (lower.includes("singapore")) return "Singapore";
  if (lower.includes("india") || lower.includes("manali") || lower.includes("shimla") || lower.includes("puducherry") || lower.includes("kerala")) return "India";
  return dest.split(",")[0]?.trim() || "Other";
}

export function TestimonialsFeed() {
  const [reviews, setReviews] = useState<TestimonialItem[]>(DEFAULT_TESTIMONIALS);
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/services?kind=testimonials", { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { testimonials?: TestimonialItem[] } | null) => {
        if (!controller.signal.aborted && d?.testimonials && d.testimonials.length > 0) {
          setReviews(d.testimonials);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    reviews.forEach((r) => set.add(destinationGroup(r.destination)));
    return ["All", ...Array.from(set)];
  }, [reviews]);

  const visible = useMemo(
    () => (filter === "All" ? reviews : reviews.filter((r) => destinationGroup(r.destination) === filter)),
    [reviews, filter],
  );

  const heroReviews = useMemo(() => reviews.slice(0, 12), [reviews]);
  const photoCount = useMemo(() => reviews.reduce((sum, r) => sum + r.photos.length, 0), [reviews]);
  const averageRating = reviews.length ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1) : null;

  return (
    <>
      <TestimonialsHero reviews={heroReviews} pageHeading />
      <div className="mx-auto max-w-7xl space-y-8 px-4 pt-12 pb-16 sm:px-6">
        <h2 className="font-display text-3xl font-extrabold">Browse all reviews</h2>
        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <div className="no-scrollbar -mx-4 flex w-[calc(100%+2rem)] flex-nowrap gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0" role="group" aria-label="Filter testimonials by destination">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={filter === cat}
                onClick={() => setFilter(cat)}
                className={cn(
                  "min-h-9 shrink-0 rounded-full px-4 text-xs font-extrabold tracking-wide whitespace-nowrap uppercase transition sm:min-h-10 sm:px-5",
                  filter === cat ? "bg-primary text-primary-foreground shadow-sm" : "border bg-card hover:border-primary/40",
                )}
              >
                {cat}
              </button>
            ))}
          </div>
          <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <ShieldCheck className="size-4 text-brand" /> {visible.length} verified {visible.length === 1 ? "story" : "stories"}
          </p>
        </div>

        {/* Spacious Editorial Review Grid */}
        <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
          {visible.map((r) => (
            <article id={`review-${r.id}`} key={r.id} className="flex min-w-0 scroll-mt-32 flex-col justify-between overflow-hidden rounded-[1.45rem] border bg-card p-4 shadow-xs motion-safe:transition motion-safe:hover:shadow-md sm:rounded-[1.75rem] sm:p-8">
              <div>
                {/* Top Meta Row */}
                <div className="flex flex-wrap items-start justify-between gap-2.5 sm:gap-3">
                  <div>
                    <h3 className="font-display text-xl font-extrabold sm:text-2xl">{r.customerName}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-muted-foreground sm:mt-1.5">
                      <span className="inline-flex items-center gap-1 text-brand"><MapPin className="size-3.5" /> {r.destination}</span>
                      {r.tripDuration && <span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> {r.tripDuration}</span>}
                      {r.travelDate && <span>{r.travelDate}</span>}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-0.5" role="img" aria-label={`${r.rating} out of 5 stars`}>
                      {Array.from({ length: r.rating }).map((_, idx) => <Star key={idx} aria-hidden="true" className="size-3.5 fill-amber-400 text-amber-400 sm:size-4" />)}
                    </div>
                    <span className="rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-bold text-secondary-foreground sm:text-[11px]">{r.source || "Google Reviews"}</span>
                  </div>
                </div>

                {/* Quote */}
                <div className="mt-3.5 sm:mt-5">
                  <Quote aria-hidden="true" className="mb-1.5 size-4 text-brand/35 sm:mb-2 sm:size-5" />
                  <p className="line-clamp-5 text-sm leading-relaxed text-foreground/90 sm:line-clamp-none sm:text-[0.95rem]">{r.quote}</p>
                </div>
              </div>

              <TestimonialPhotos
                photos={r.photos}
                caption={`${r.customerName} in ${r.destination}`}
                className="mt-4 overflow-hidden rounded-xl border sm:mt-6"
              />
            </article>
          ))}
        </div>

        <section aria-labelledby="google-review-heading" className="relative isolate overflow-hidden rounded-3xl bg-[linear-gradient(145deg,#193883,#152854_58%,#101a33)] p-8 text-white shadow-sm sm:p-12">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[11px] font-extrabold tracking-[.16em] text-sun uppercase">
                <Star className="size-3.5 fill-sun text-sun" /> Verified Google Reviews
              </p>
              <h2 id="google-review-heading" className="mt-4 font-display text-[clamp(2rem,4vw,3.15rem)] leading-[1.02] font-extrabold tracking-tight">
                Trusted by travellers across India &amp; abroad
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-blue-50/90 sm:text-base">
                Travelled with Through Vacations? Share your experience with other travellers on Google.
              </p>
              <dl className="mt-6 flex flex-wrap gap-6 text-xs">
                <div><dt className="text-white/70 uppercase tracking-wider">Reviews shown</dt><dd className="mt-0.5 font-display text-2xl font-extrabold text-sun">{reviews.length}</dd></div>
                {averageRating && <div><dt className="text-white/70 uppercase tracking-wider">Average shown rating</dt><dd className="mt-0.5 font-display text-2xl font-extrabold text-white">{averageRating} ★</dd></div>}
                <div><dt className="text-white/70 uppercase tracking-wider">Customer photos</dt><dd className="mt-0.5 font-display text-2xl font-extrabold text-white">{photoCount}</dd></div>
              </dl>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={GOOGLE_REVIEW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-sun px-7 text-sm font-extrabold text-sun-foreground transition hover:bg-white"
              >
                Write a Google Review <ArrowUpRight className="size-4" />
              </a>
              <SlideTextButton
                href="/plan"
                text="Plan your trip"
                hoverText="Get a quote →"
                variant="ghost"
                animateIn={false}
                className="h-12 rounded-full border-white/25 px-6 text-sm text-white hover:bg-white/10 md:min-w-44"
              />
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
