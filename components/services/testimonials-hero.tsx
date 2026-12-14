"use client";

import Image from "next/image";
import { ArrowUpRight, Heart, Star } from "lucide-react";
import { useId, useMemo, type ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { TestimonialItem } from "@/lib/data/testimonials";
import { GOOGLE_REVIEW_URL } from "@/lib/site";
import { isSafeTestimonialPhoto } from "@/lib/url-safety";
import { cn } from "@/lib/utils";
import { TestimonialPhotos } from "./testimonial-photos";
import "./testimonials-hero.css";

const preferredCovers: Record<string, string[]> = {
  "rev-bhuvaneswar-phuquoc": ["/media/testimonials/image1.png", "/media/testimonials/image2.png", "/media/testimonials/image3.png"],
  "rev-vijayaprathap-malaysia": ["/media/testimonials/image16.png", "/media/testimonials/image14.png", "/media/testimonials/image15.png"],
  "rev-senthamizh-manali": ["/media/testimonials/image7.png", "/media/testimonials/image8.png", "/media/testimonials/image9.png"],
  "rev-ashin-thailand": ["/media/testimonials/image5.png", "/media/testimonials/image4.png", "/media/testimonials/image6.png"],
  "rev-livin-singapore": ["/media/testimonials/image10.png", "/media/testimonials/image11.png", "/media/testimonials/image12.png"],
};

function getSafePhoto(review: TestimonialItem): string | null {
  const preferred = (preferredCovers[review.id] ?? []).filter(
    (src) => review.photos.includes(src) && isSafeTestimonialPhoto(src),
  );
  if (preferred[0]) return preferred[0];
  const fallback = review.photos.find((src) => isSafeTestimonialPhoto(src));
  return fallback ?? null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TV";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

function StarRow({ rating, size = "sm", className }: { rating: number; size?: "xs" | "sm"; className?: string }) {
  const iconClass = size === "xs" ? "size-3" : "size-3.5";
  return (
    <div
      className={cn("inline-flex items-center gap-0.5", className)}
      role="img"
      aria-label={`${rating} out of 5 stars`}
    >
      {Array.from({ length: 5 }, (_, idx) => (
        <Star
          key={idx}
          aria-hidden="true"
          className={cn(
            iconClass,
            idx < rating ? "fill-brand text-brand" : "fill-brand/20 text-brand/20",
          )}
        />
      ))}
    </div>
  );
}

function AvatarCircle({
  src,
  name,
  className,
}: {
  src: string | null;
  name: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand/15 font-display text-xs font-extrabold text-brand",
        className,
      )}
    >
      {src ? (
        <Image src={src} alt={name} fill unoptimized sizes="64px" className="object-cover" />
      ) : (
        <span aria-hidden="true">{getInitials(name)}</span>
      )}
    </span>
  );
}

function ReviewDialogCard({
  review,
  children,
  className,
}: {
  review: TestimonialItem;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Dialog>
      <DialogTrigger
        className={cn(
          "tv-card-trigger group block w-full cursor-pointer text-left focus-visible:outline-none",
          className,
        )}
        aria-label={`Read full review from ${review.customerName} about ${review.destination}`}
      >
        {children}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
          <DialogTitle className="font-display text-2xl leading-tight font-extrabold">
            {review.customerName}
          </DialogTitle>
          <StarRow rating={review.rating} />
        </div>
        <DialogDescription>
          {review.destination}
          {review.tripDuration ? ` · ${review.tripDuration}` : ""}
          {review.travelDate ? ` · ${review.travelDate}` : ""}
        </DialogDescription>
        <blockquote className="text-sm leading-relaxed text-foreground/90 sm:text-base">
          <p>{review.quote}</p>
          <cite className="mt-3 block text-xs font-semibold text-muted-foreground not-italic">
            {review.source || "Google Reviews"}
          </cite>
        </blockquote>
        <TestimonialPhotos
          photos={review.photos}
          caption={`${review.customerName} in ${review.destination}`}
          className="overflow-hidden rounded-xl border"
        />
      </DialogContent>
    </Dialog>
  );
}

/** Archetype 1 (Top-Left): Stars + centered quote + royal-blue arch footer with overlapping circular avatar. */
function ArchFooterCard({ review }: { review: TestimonialItem }) {
  const photo = getSafePhoto(review);
  return (
    <ReviewDialogCard review={review}>
      <article className="tv-card-surface flex flex-col justify-between overflow-hidden rounded-[22px] pt-5">
        <div className="px-5 text-center">
          <StarRow rating={review.rating} />
          <p className="mt-3.5 line-clamp-5 text-[13px] leading-relaxed text-foreground/85">
            {review.quote}
          </p>
        </div>
        <div className="relative mt-9 rounded-t-[20px] bg-brand px-4 pt-8 pb-4 text-center text-white">
          <AvatarCircle
            src={photo}
            name={review.customerName}
            className="absolute -top-6 left-1/2 size-12 -translate-x-1/2 border-2 border-white bg-card shadow-sm"
          />
          <p className="truncate text-sm font-bold leading-tight">{review.customerName}</p>
          <p className="mt-0.5 truncate text-[11px] text-white/80">{review.destination}</p>
        </div>
      </article>
    </ReviewDialogCard>
  );
}

/** Archetype 2 (Bottom-Left): Photo top + solid royal-blue quote footer + overlapping bottom-right 5-star pill. */
function PhotoBlueFooterCard({ review }: { review: TestimonialItem }) {
  const photo = getSafePhoto(review);
  return (
    <ReviewDialogCard review={review} className="pb-3.5">
      <article className="tv-card-surface relative rounded-[22px]">
        <div className="overflow-hidden rounded-[20.75px]">
          <div className="relative aspect-[4/3] w-full bg-brand/10">
            {photo ? (
              <Image
                src={photo}
                alt={`Trip photo from ${review.destination}`}
                fill
                unoptimized
                sizes="(max-width: 1024px) 100vw, 280px"
                className="object-cover"
              />
            ) : (
              <div className="grid size-full place-items-center font-display text-2xl font-extrabold text-brand/40">
                {getInitials(review.customerName)}
              </div>
            )}
          </div>
          <div className="bg-brand px-4 pt-3.5 pb-6 text-white">
            <p className="line-clamp-3 text-xs leading-relaxed text-white/95">{review.quote}</p>
            <p className="mt-2.5 truncate text-[11px] font-bold">
              {review.customerName}{" "}
              <span className="font-normal text-white/75">· {review.destination}</span>
            </p>
          </div>
        </div>
        <div className="absolute right-3.5 -bottom-3.5 rounded-full border-[1.25px] border-brand/80 bg-card px-3 py-1 shadow-sm">
          <StarRow rating={review.rating} size="xs" />
        </div>
      </article>
    </ReviewDialogCard>
  );
}

/** Archetype 3 (Top-Center-Left): White speech bubble with right pointer + floating circular avatar beside it. */
function SpeechBubbleRightCard({ review }: { review: TestimonialItem }) {
  const photo = getSafePhoto(review);
  return (
    <ReviewDialogCard review={review}>
      <div className="flex items-start gap-3">
        <article className="tv-card-surface tv-bubble-tail-right relative min-w-0 flex-1 rounded-[18px] p-4">
          <p className="truncate text-sm font-extrabold text-brand">{review.destination}</p>
          <p className="mt-2 line-clamp-4 text-xs leading-relaxed text-foreground/85">
            {review.quote}
          </p>
          <div className="mt-3.5 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-[11px] font-bold text-brand">{review.customerName}</p>
              <p className="truncate text-[10px] text-muted-foreground">
                {review.source || "Google Reviews"}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">
              <Star className="size-2.5 fill-white text-white" aria-hidden="true" />
              {review.rating.toFixed(1)}
            </span>
          </div>
        </article>
        <AvatarCircle
          src={photo}
          name={review.customerName}
          className="mt-1 size-12 border-[1.25px] border-brand/80 shadow-sm sm:size-13"
        />
      </div>
    </ReviewDialogCard>
  );
}

/** Archetype 4 (Top-Center-Right): White quote card with large blue “ mark + floating royal-blue name pill below. */
function QuoteBubblePillCard({ review }: { review: TestimonialItem }) {
  const photo = getSafePhoto(review);
  return (
    <ReviewDialogCard review={review}>
      <div className="flex flex-col">
        <article className="tv-card-surface rounded-[18px] p-4 sm:p-5">
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="shrink-0 font-serif text-4xl leading-[0.8] font-black text-brand select-none"
            >
              &ldquo;
            </span>
            <p className="line-clamp-4 text-xs leading-relaxed text-foreground/85 sm:text-[13px]">
              {review.quote}
            </p>
          </div>
        </article>
        <div className="mt-2.5 flex justify-end">
          <div className="inline-flex max-w-full items-center gap-2.5 rounded-full bg-brand py-1.5 pr-4 pl-1.5 text-white shadow-sm">
            <AvatarCircle
              src={photo}
              name={review.customerName}
              className="size-8 border-2 border-white bg-white/20 text-white"
            />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-bold">{review.customerName}</p>
              <p className="truncate text-[10px] text-white/80">{review.destination}</p>
            </div>
          </div>
        </div>
      </div>
    </ReviewDialogCard>
  );
}

/** Archetype 5 (Middle-Center wide card): Royal-blue bookmark star ribbon + bold title + quote + stars & avatar stack. */
function FeaturedRibbonCard({
  review,
  stackAvatars,
  totalCount,
}: {
  review: TestimonialItem;
  stackAvatars: Array<{ src: string | null; name: string }>;
  totalCount: number;
}) {
  return (
    <ReviewDialogCard review={review}>
      <article className="tv-card-surface relative rounded-[20px] px-5 pt-5 pb-4 sm:px-6 sm:pt-6 sm:pb-5">
        <div
          aria-hidden="true"
          className="tv-bookmark-ribbon absolute top-0 right-5 flex h-9 w-6 items-start justify-center bg-brand pt-1.5 text-white"
        >
          <Star className="size-3 fill-white text-white" />
        </div>

        <p className="pr-10 text-lg font-extrabold tracking-tight text-brand sm:text-xl">
          {review.destination}
        </p>
        <p className="mt-2.5 line-clamp-4 text-[13px] leading-relaxed text-foreground/85 sm:text-sm">
          {review.quote}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <StarRow rating={review.rating} />
            <p className="mt-1 text-xs font-bold text-foreground">
              {review.customerName}{" "}
              <span className="font-normal text-muted-foreground">
                · {review.source || "Google Reviews"}
              </span>
            </p>
          </div>
          <div className="flex items-center">
            <div className="flex -space-x-2">
              {stackAvatars.slice(0, 3).map((item, idx) => (
                <AvatarCircle
                  key={`${item.name}-${idx}`}
                  src={item.src}
                  name={item.name}
                  className="size-8 border-2 border-card shadow-xs"
                />
              ))}
            </div>
            {totalCount > 3 && (
              <span className="ml-1.5 text-[11px] font-bold text-muted-foreground">
                +{totalCount - 3}
              </span>
            )}
          </div>
        </div>
      </article>
    </ReviewDialogCard>
  );
}

/** Archetype 6 (Top-Right): Tall photo card + centered quote + bottom-center royal-blue heart medallion. */
function TallPhotoHeartCard({ review }: { review: TestimonialItem }) {
  const photo = getSafePhoto(review);
  return (
    <ReviewDialogCard review={review} className="pb-5">
      <article className="tv-card-surface relative rounded-[22px] pb-7">
        <div className="relative aspect-[4/3.6] w-full overflow-hidden rounded-t-[20.75px] bg-brand/10">
          {photo ? (
            <Image
              src={photo}
              alt={`Trip photo from ${review.destination}`}
              fill
              unoptimized
              sizes="(max-width: 1024px) 100vw, 300px"
              className="object-cover"
            />
          ) : (
            <div className="grid size-full place-items-center font-display text-3xl font-extrabold text-brand/40">
              {getInitials(review.customerName)}
            </div>
          )}
        </div>
        <div className="px-5 pt-4 text-center">
          <p className="line-clamp-4 text-xs leading-relaxed text-foreground/85 sm:text-[13px]">
            &ldquo;{review.quote}&rdquo;
          </p>
          <p className="mt-3 text-xs font-extrabold text-foreground">
            {review.customerName}{" "}
            <span className="font-semibold text-muted-foreground">· {review.destination}</span>
          </p>
        </div>
        <span
          aria-hidden="true"
          className="absolute -bottom-5 left-1/2 grid size-10 -translate-x-1/2 place-items-center rounded-full border-[1.25px] border-brand/80 bg-brand text-white ring-4 ring-card shadow-sm"
        >
          <Heart className="size-4 fill-white text-white" />
        </span>
      </article>
    </ReviewDialogCard>
  );
}

/** Archetype 7 (Bottom-Right): Compact white card with floating royal-blue top-left tab & ★ rating badge. */
function GoogleSummaryTabCard({
  averageRating,
  totalCount,
}: {
  averageRating: string;
  totalCount: number;
}) {
  return (
    <div className="pt-3">
      <div className="tv-card-surface relative rounded-[18px] px-4 pt-6 pb-4">
        <span className="absolute -top-3.5 left-3.5 inline-flex items-center gap-1 rounded-full bg-brand px-3.5 py-1 text-[11px] font-bold text-white shadow-xs">
          Through Vacations <span className="font-normal text-white/80">@google</span>
        </span>
        <p className="text-xs leading-relaxed text-foreground/85">
          Verified traveller reviews from {totalCount} real trips across Vietnam, Thailand, Malaysia, Singapore, and India.
        </p>
        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-brand/20 pt-2.5">
          <a
            href={GOOGLE_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-bold italic text-brand underline-offset-4 hover:underline"
          >
            Write a review <ArrowUpRight className="size-3" aria-hidden="true" />
          </a>
          <span className="inline-flex items-center gap-0.5 rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-bold text-white">
            <Star className="size-2.5 fill-white text-white" aria-hidden="true" />
            {averageRating}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Archetype 8 (Extra reviews): Floating avatar above + upward speech-bubble pointer + royal-blue bottom pill. */
function TopBubbleExtraCard({ review }: { review: TestimonialItem }) {
  const photo = getSafePhoto(review);
  return (
    <ReviewDialogCard review={review}>
      <div className="flex flex-col items-center">
        <AvatarCircle
          src={photo}
          name={review.customerName}
          className="mb-3 size-14 border-[1.25px] border-brand/80 shadow-sm"
        />
        <article className="tv-card-surface tv-bubble-tail-top relative w-full rounded-[18px] px-5 pt-5 pb-4 text-center">
          <p className="text-base font-extrabold text-brand">{review.destination}</p>
          <p className="mt-2 line-clamp-4 text-xs leading-relaxed text-foreground/85">
            {review.quote}
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand px-3.5 py-1 text-[11px] font-bold text-white">
            <span className="max-w-[140px] truncate">{review.customerName}</span>
            <span className="inline-flex items-center gap-0.5 text-white/90">
              <Star className="size-2.5 fill-white text-white" aria-hidden="true" />
              {review.rating.toFixed(1)}
            </span>
          </div>
        </article>
      </div>
    </ReviewDialogCard>
  );
}

export function TestimonialsHero({
  reviews,
  pageHeading = false,
}: {
  reviews: TestimonialItem[];
  pageHeading?: boolean;
}) {
  const headingId = useId();
  const Heading = pageHeading ? "h1" : "h2";

  const { primarySlots, extras, stackAvatars, averageRating } = useMemo(() => {
    const avg = reviews.length
      ? (reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length).toFixed(1)
      : "5.0";
    const avatars = reviews
      .map((r) => ({ src: getSafePhoto(r), name: r.customerName }))
      .filter((a) => a.src !== null);

    // Order the first 6 reviews so photo-rich cards land in the photo-led archetypes
    const withPhoto = reviews.filter((r) => getSafePhoto(r) !== null);
    const withoutPhoto = reviews.filter((r) => getSafePhoto(r) === null);
    const ordered = [...withPhoto, ...withoutPhoto];

    return {
      primarySlots: ordered.slice(0, 6),
      extras: ordered.slice(6),
      stackAvatars: avatars.length > 0 ? avatars : reviews.slice(0, 3).map((r) => ({ src: null, name: r.customerName })),
      averageRating: avg,
    };
  }, [reviews]);

  if (!reviews.length) return null;

  // Map slots:
  // [0] -> TallPhotoHeartCard (Top-Right)
  // [1] -> SpeechBubbleRightCard (Top-Center-Left)
  // [2] -> ArchFooterCard (Top-Left)
  // [3] -> PhotoBlueFooterCard (Bottom-Left)
  // [4] -> FeaturedRibbonCard (Center-Bottom wide)
  // [5] -> QuoteBubblePillCard (Top-Center-Right, works great even without a photo)
  const tallRight = primarySlots[0];
  const speechCenterLeft = primarySlots[1];
  const archTopLeft = primarySlots[2];
  const photoBottomLeft = primarySlots[3];
  const ribbonCenterWide = primarySlots[4];
  const quoteCenterRight = primarySlots[5];

  return (
    <section
      className="tv-testimonials-stage py-10 sm:py-14 lg:py-18"
      aria-labelledby={headingId}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <header className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center justify-center gap-2 text-[11px] font-extrabold tracking-[.16em] text-brand uppercase">
            <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
            Traveller reviews
          </p>
          <Heading id={headingId} className="tv-testimonials-title font-display font-extrabold">
            Real trips. <span>Real stories.</span>
          </Heading>
          <p className="mx-auto mt-3 max-w-[50ch] text-xs text-muted-foreground sm:text-sm">
            Tap any story to read the full verified review and browse real trip photos.
          </p>
        </header>

        {/* 3-column asymmetric testimonial collage matching the royal-blue & white reference */}
        <div className="mt-8 grid grid-cols-1 items-start gap-6 md:grid-cols-2 lg:mt-11 lg:grid-cols-12 lg:gap-6">
          {/* Left column: Arch Footer card + Photo Blue Footer card */}
          <div className="flex flex-col gap-6 lg:col-span-3">
            {archTopLeft && <ArchFooterCard review={archTopLeft} />}
            {photoBottomLeft && <PhotoBlueFooterCard review={photoBottomLeft} />}
          </div>

          {/* Center column: 2 speech/quote cards on top + wide bookmark ribbon card below */}
          <div className="flex flex-col gap-6 md:col-span-2 lg:col-span-6">
            {(speechCenterLeft || quoteCenterRight) && (
              <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
                {speechCenterLeft && <SpeechBubbleRightCard review={speechCenterLeft} />}
                {quoteCenterRight && <QuoteBubblePillCard review={quoteCenterRight} />}
              </div>
            )}
            {ribbonCenterWide && (
              <FeaturedRibbonCard
                review={ribbonCenterWide}
                stackAvatars={stackAvatars}
                totalCount={reviews.length}
              />
            )}
          </div>

          {/* Right column: Tall Photo + Heart Medallion card + Compact Google Summary Tab card */}
          <div className="flex flex-col gap-6 lg:col-span-3">
            {tallRight && <TallPhotoHeartCard review={tallRight} />}
            <GoogleSummaryTabCard averageRating={averageRating} totalCount={reviews.length} />
          </div>
        </div>

        {/* Overflow reviews when more than 6 testimonials are published */}
        {extras.length > 0 && (
          <div className="mt-8 grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {extras.map((review) => (
              <TopBubbleExtraCard key={review.id} review={review} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
