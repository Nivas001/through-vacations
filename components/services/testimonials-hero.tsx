"use client";

import Image from "next/image";
import { ArrowDown, ArrowLeft, ArrowRight, Star } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type ComponentType } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { TestimonialItem } from "@/lib/data/testimonials";
import type { FlexCarouselItem, FlexCarouselProps } from "./flex-carousel/FlexCarousel";
import { TestimonialPhotos } from "./testimonial-photos";
import "./testimonials-hero.css";

const reviewCover = "/media/testimonials/review-cover.svg";
const coverChoices: Record<string, string> = {
  "rev-vijayaprathap-malaysia": "/media/testimonials/image16.png",
  "rev-ashin-thailand": "/media/testimonials/image5.png",
};
const stepButtonClass = "tv-carousel-step grid size-10 shrink-0 place-items-center rounded-full border border-white/35 bg-white/10 text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sun";

function selectCover(review: TestimonialItem): FlexCarouselItem {
  const preferred = coverChoices[review.id];
  const photo = preferred && review.photos.includes(preferred)
    ? preferred
    : review.photos.find((src) => /^(\/(?!\/)|https?:\/\/|data:image\/)/i.test(src));
  const fallbackSrc = review.id === "rev-yazhini-danang" ? "/media/testimonials/da-nang-quote.webp" : reviewCover;

  return {
    src: photo || fallbackSrc,
    fallbackSrc,
    alt: photo ? `Trip photo from ${review.destination}` : `Traveller review from ${review.destination}`,
    title: review.customerName,
    subtitle: review.destination,
  };
}

function webGL2Available() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    if (!context) return false;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function StillCover({ cover }: { cover: FlexCarouselItem }) {
  const [failedSource, setFailedSource] = useState("");
  return <Image
    src={failedSource === cover.src ? cover.fallbackSrc ?? reviewCover : cover.src}
    alt=""
    fill
    unoptimized
    className="object-scale-down"
    onError={() => setFailedSource(cover.src)}
  />;
}

function CompactReview({ id, review, pageHeading }: { id: string; review: TestimonialItem; pageHeading: boolean }) {
  const heading = useId();
  const Heading = pageHeading ? "h2" : "h3";

  return (
    <article className="tv-compact-review border bg-card text-center" id={id} aria-labelledby={heading} data-testimonial-id={review.id}>
      <div className="tv-review-stars" role="img" aria-label={`${review.rating} out of 5 stars`}>
        {Array.from({ length: 5 }, (_, index) => (
          <span key={index} data-earned={index < review.rating} className="tv-review-star" aria-hidden="true">
            <Star />
          </span>
        ))}
      </div>
      <blockquote className="tv-review-excerpt">
        <p className="tv-review-text">{review.quote}</p>
      </blockquote>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-semibold text-muted-foreground">
        <Heading id={heading} className="font-sans text-sm leading-snug font-extrabold tracking-normal text-foreground">{review.customerName}</Heading>
        <span aria-hidden="true">·</span>
        <p>{review.destination}</p>
      </div>
      <Dialog>
        <DialogTrigger className="mt-0.5 inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-xs font-extrabold text-brand underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          Read full review <ArrowRight className="size-3.5" aria-hidden="true" />
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto p-5 sm:p-7">
          <DialogTitle className="pr-8 font-display text-2xl leading-tight font-extrabold">{review.customerName}</DialogTitle>
          <DialogDescription>
            {review.destination}{review.tripDuration ? ` · ${review.tripDuration}` : ""}
          </DialogDescription>
          <blockquote className="tv-review-text leading-relaxed">
            <p>{review.quote}</p>
            <cite className="mt-3 block text-xs font-semibold text-muted-foreground not-italic">{review.source || "Google Reviews"}</cite>
          </blockquote>
          <TestimonialPhotos
            photos={review.photos}
            caption={`${review.customerName} in ${review.destination}`}
            className="overflow-hidden rounded-lg border"
          />
        </DialogContent>
      </Dialog>
    </article>
  );
}

export function TestimonialsHero({ reviews, pageHeading = false }: { reviews: TestimonialItem[]; pageHeading?: boolean }) {
  const heading = useId();
  const excerpt = useId();
  const stage = useRef<HTMLDivElement>(null);
  const navigation = useRef<((delta: -1 | 1) => void) | null>(null);
  const [activeId, setActiveId] = useState<string>();
  const [Carousel, setCarousel] = useState<ComponentType<FlexCarouselProps> | null>(null);
  const covers = useMemo(() => reviews.map(selectCover), [reviews]);
  const canBrowse = reviews.length > 1;
  const active = Math.max(0, reviews.findIndex(({ id }) => id === activeId));
  const review = reviews[active];
  const Heading = pageHeading ? "h1" : "h2";

  useEffect(() => {
    const element = stage.current;
    if (!element || !canBrowse) return;

    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let near = false;
    let stopped = false;
    let capable: boolean | undefined;

    function update() {
      if (!near) return;
      if (motion.matches) {
        setCarousel(null);
        return;
      }
      capable ??= webGL2Available();
      if (!capable) return;

      void import("./flex-carousel/FlexCarousel").then(({ default: Component }) => {
        if (!stopped && !motion.matches) setCarousel(() => Component);
      }).catch(() => {
        capable = false;
      });
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near = true;
      observer.disconnect();
      update();
    }, { rootMargin: "220px" });
    observer.observe(element);
    motion.addEventListener("change", update);
    return () => {
      stopped = true;
      observer.disconnect();
      motion.removeEventListener("change", update);
    };
  }, [canBrowse]);

  if (!review) return null;

  function move(delta: -1 | 1) {
    if (navigation.current) navigation.current(delta);
    else setActiveId(reviews[(active + delta + reviews.length) % reviews.length].id);
  }

  return (
    <>
      <section className="tv-testimonials-hero" aria-labelledby={heading}>
        <header className="tv-testimonials-intro text-center">
          <p className="flex items-center justify-center gap-2 text-[11px] font-extrabold tracking-[.15em] text-blue-100 uppercase">
            <span className="size-1.5 rounded-full bg-sun" aria-hidden="true" /> Traveller reviews
          </p>
          <Heading id={heading} className="tv-testimonials-title font-display font-extrabold">
            Real trips. <span>Real stories.</span>
          </Heading>
          <p className="mx-auto mt-3 max-w-[52ch] text-sm text-blue-100">
            Browse the moments travellers brought back and hear how their trips went.
          </p>
        </header>

        <div className="tv-carousel-frame" ref={stage} data-renderer={Carousel && canBrowse ? "webgl" : "standard"}>
          {Carousel && canBrowse ? (
            <Carousel
              items={covers}
              navigationRef={navigation}
              initialIndex={active}
              preset="liquid"
              intro="deal"
              fit="natural"
              cardHeight={0.79}
              gap={18}
              radius={12}
              bend={0.31}
              reach={0.36}
              dispersion={0.32}
              squeeze={0.16}
              captureWheel={false}
              captions={false}
              focusOnClick={false}
              onChange={(index) => setActiveId(reviews[index]?.id)}
              onUnavailable={() => setCarousel(null)}
            />
          ) : (
            <div className="tv-carousel-stills" role="group" aria-label="Select a traveller">
              {covers.map((cover, index) => (
                <button
                  key={reviews[index].id}
                  type="button"
                  aria-label={`Read ${cover.title}’s review`}
                  aria-pressed={active === index}
                  onClick={() => setActiveId(reviews[index].id)}
                  className="relative rounded-xl border border-white/25 bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sun aria-pressed:border-sun"
                >
                  <StillCover cover={cover} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="tv-carousel-rail">
          <p className="tv-carousel-hint text-xs font-semibold text-blue-100">
            {canBrowse && (Carousel ? "Drag or swipe to browse" : "Choose a photo or use the arrows")}
          </p>
          {canBrowse ? (
            <div role="group" aria-label="Browse traveller reviews" className="flex items-center gap-3">
              <button type="button" aria-label="Previous traveller" className={stepButtonClass} onClick={() => move(-1)}><ArrowLeft className="size-[18px]" aria-hidden="true" /></button>
              <span className="min-w-14 text-center text-xs font-extrabold text-blue-50 tabular-nums">
                {String(active + 1).padStart(2, "0")} / {String(reviews.length).padStart(2, "0")}
              </span>
              <button type="button" aria-label="Next traveller" className={stepButtonClass} onClick={() => move(1)}><ArrowRight className="size-[18px]" aria-hidden="true" /></button>
            </div>
          ) : <span />}
          <a className="tv-carousel-jump inline-flex min-h-9 items-center gap-1.5 text-xs font-bold text-blue-100 underline-offset-4 hover:underline" href={`#${excerpt}`}>
            Read the review <ArrowDown className="size-3.5 text-sun" aria-hidden="true" />
          </a>
        </div>
      </section>
      <CompactReview key={review.id} id={excerpt} review={review} pageHeading={pageHeading} />
    </>
  );
}
