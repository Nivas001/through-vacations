"use client";

import Link from "next/link";
import { ArrowUpRight, Camera, Clock, MapPin, Quote, ShieldCheck, Star } from "lucide-react";
import { SectionHeading } from "@/components/brand/section-heading";
import { TestimonialPhotos } from "@/components/services/testimonial-photos";
import type { TestimonialItem } from "@/lib/data/testimonials";
import { GOOGLE_REVIEW_URL } from "@/lib/site";

export function PackageReviews({
  reviews,
  packageTitle,
}: {
  reviews: TestimonialItem[];
  packageTitle: string;
}) {
  if (reviews.length === 0) return null;

  const avgRating = (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1);
  const photoCount = reviews.reduce((sum, r) => sum + r.photos.length, 0);

  return (
    <section id="reviews" aria-label={`${packageTitle} traveller reviews`} className="scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionHeading
          eyebrow="Traveller reviews"
          title="What past *travellers* say"
        />
        <div className="inline-flex flex-wrap items-center gap-2 rounded-full border bg-card px-3.5 py-1.5 text-xs font-semibold shadow-2xs">
          <span className="inline-flex items-center gap-1 font-extrabold text-foreground">
            <Star aria-hidden="true" className="size-3.5 fill-amber-400 text-amber-400" />
            {avgRating}
          </span>
          <span className="text-muted-foreground">·</span>
          <span className="text-muted-foreground">
            {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
          </span>
          {photoCount > 0 && (
            <>
              <span className="text-muted-foreground">·</span>
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Camera aria-hidden="true" className="size-3 text-brand" />
                {photoCount} {photoCount === 1 ? "photo" : "photos"}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-4">
        {reviews.map((r) => (
          <article
            key={r.id}
            className="flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border bg-card p-4 shadow-2xs transition hover:shadow-sm sm:rounded-3xl sm:p-6"
          >
            <div>
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-extrabold sm:text-xl">{r.customerName}</h3>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-muted-foreground">
                    <span className="inline-flex items-center gap-1 text-brand">
                      <MapPin aria-hidden="true" className="size-3.5 shrink-0" />
                      {r.destination}
                    </span>
                    {r.tripDuration && (
                      <span className="inline-flex items-center gap-1">
                        <Clock aria-hidden="true" className="size-3.5 shrink-0" />
                        {r.tripDuration}
                      </span>
                    )}
                    {r.travelDate && <span>{r.travelDate}</span>}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1">
                  <div
                    className="flex items-center gap-0.5"
                    role="img"
                    aria-label={`${r.rating} out of 5 stars`}
                  >
                    {Array.from({ length: r.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        aria-hidden="true"
                        className="size-3.5 fill-amber-400 text-amber-400 sm:size-4"
                      />
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-bold text-secondary-foreground sm:text-[11px]">
                    <ShieldCheck aria-hidden="true" className="size-3 text-brand" />
                    {r.source || "Google Reviews"}
                  </span>
                </div>
              </div>

              <div className="mt-3.5 sm:mt-4">
                <Quote aria-hidden="true" className="mb-1.5 size-4 text-brand/35" />
                <p className="text-sm leading-relaxed text-foreground/90 sm:text-[0.95rem]">
                  {r.quote}
                </p>
              </div>
            </div>

            {r.photos.length > 0 && (
              <TestimonialPhotos
                photos={r.photos}
                caption={`${r.customerName} in ${r.destination}`}
                className="mt-4 overflow-hidden rounded-xl border sm:mt-5"
              />
            )}
          </article>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-secondary/35 px-4 py-3 text-xs sm:px-5">
        <p className="flex items-center gap-1.5 font-semibold text-muted-foreground">
          <ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-brand" />
          Verified stories from Through Vacations travellers
        </p>
        <div className="flex flex-wrap items-center gap-3 font-bold">
          <Link
            href="/testimonials"
            className="inline-flex items-center gap-1 text-foreground transition hover:text-brand"
          >
            All traveller stories
          </Link>
          <span aria-hidden="true" className="text-border">·</span>
          <a
            href={GOOGLE_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-brand transition hover:underline"
          >
            Write a Google Review <ArrowUpRight className="size-3.5" />
          </a>
        </div>
      </div>
    </section>
  );
}
