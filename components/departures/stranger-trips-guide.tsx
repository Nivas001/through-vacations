"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Compass, Flame, ShieldCheck, Sparkles, TicketCheck, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const PICTORIAL_PILLARS = [
  {
    title: "Curated Limited-Seat Drops",
    desc: "Hand-picked seasonal & surprise routes capped at 20–30 seats so the group feels personal, never crowded.",
    image: "/media/manali-2.webp",
    alt: "Snowy mountain peaks along the Manali and Solang Valley trail",
    tag: "20–30 Seats Only",
    icon: Compass,
  },
  {
    title: "Come Solo, Leave With a Crew",
    desc: "Designed for solo travellers, friends & couples — with bonfire evenings, ice-breakers, and zero awkwardness.",
    image: "/media/ladakh.webp",
    alt: "Travellers exploring scenic Himalayan mountain valleys together",
    tag: "Solo · Friends · Couples",
    icon: Flame,
  },
  {
    title: "ID-Verified & Captain-Led",
    desc: "Every co-traveller is verified with strict comfort rules, same-gender sharing options, and a dedicated Trip Captain.",
    image: "/media/kashmir-2.webp",
    alt: "Calm scenic valley and lakeside views on a curated group getaway",
    tag: "Safe & Verified",
    icon: ShieldCheck,
  },
  {
    title: "Read Rules, Hold Free 48h",
    desc: "Review every trip rule before applying, block your seat online with ₹0 upfront, and finalize directly on WhatsApp.",
    image: "/media/coorg-2.webp",
    alt: "Lush misty hills and curated stays for weekend stranger trips",
    tag: "Zero Upfront Fee",
    icon: TicketCheck,
  },
] as const;

const COMPANION_PHOTOS = [
  { src: "/media/manali-2.webp", label: "Snow & mountain trails" },
  { src: "/media/manali-3.webp", label: "Bonfire & group vibes" },
  { src: "/media/ladakh.webp", label: "Meet new travel buddies" },
] as const;

/**
 * Pictorial visual explainer showing what Through Vacations Stranger Trips are,
 * how batches work, and why they're safe, curated, and easy to join.
 */
export function StrangerTripsGuide({
  variant = "banner",
  className,
}: {
  variant?: "banner" | "companion";
  className?: string;
}) {
  if (variant === "companion") {
    return (
      <div
        className={cn(
          "flex h-full flex-col justify-between overflow-hidden rounded-[1.5rem] border bg-card p-5 shadow-sm sm:p-7",
          className,
        )}
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 font-mono text-[0.65rem] font-extrabold tracking-[0.16em] text-brand uppercase">
              <Sparkles className="size-3.5" /> What is a Stranger Trip?
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground">
              <Users className="size-3.5 text-brand" /> 18+ · ID-verified batches
            </span>
          </div>

          <h3 className="mt-3 font-display text-2xl leading-tight font-extrabold tracking-tight sm:text-3xl">
            Travel with a curated group of{" "}
            <span className="text-brand">20–30 fellow explorers</span>
          </h3>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Our Upcoming Events feature limited-seat stranger trips to surprise &amp; seasonal destinations. Click any trip to read the rules first, see live seats, and hold your spot free for 48 hours.
          </p>

          {/* 3-photo pictorial strip */}
          <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-3">
            {COMPANION_PHOTOS.map((photo) => (
              <div key={photo.src} className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
                <Image
                  src={photo.src}
                  alt={photo.label}
                  fill
                  sizes="(min-width:1024px) 220px, 33vw"
                  className="object-cover transition duration-500 hover:scale-105"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <span className="absolute inset-x-2.5 bottom-2 text-[0.68rem] leading-tight font-bold text-white sm:text-xs">
                  {photo.label}
                </span>
              </div>
            ))}
          </div>

          {/* 4 clean visual highlight tiles */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-5 sm:gap-2.5">
            {PICTORIAL_PILLARS.map(({ title, desc, icon: Icon }) => (
              <div key={title} className="flex flex-col gap-2 rounded-2xl border bg-muted/35 p-3 sm:flex-row sm:items-start sm:gap-3 sm:p-3.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-brand sm:size-9">
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs leading-snug font-bold text-foreground sm:text-sm">{title}</p>
                  <p className="mt-0.5 line-clamp-2 text-[0.7rem] leading-relaxed text-muted-foreground sm:line-clamp-none sm:text-xs">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p className="text-xs text-muted-foreground">
            Same-gender sharing for solo travellers · Private rooms for couples
          </p>
          <Link
            href="/upcoming"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-secondary px-4 text-xs font-extrabold text-secondary-foreground transition hover:bg-primary hover:text-primary-foreground"
          >
            How stranger trips work <ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <section aria-label="How Stranger Trips work" className={cn("space-y-4", className)}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[0.68rem] font-extrabold tracking-[0.18em] text-brand uppercase">
            How Stranger Trips Work
          </p>
          <h2 className="mt-1 font-display text-2xl leading-tight font-extrabold sm:text-3xl">
            Curated small-batch adventures, built for solo travellers &amp; friends
          </h2>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
          Every upcoming drop has limited seats, clear rules shown upfront, and a dedicated Through Vacations Trip Captain.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        {PICTORIAL_PILLARS.map(({ title, desc, image, alt, tag, icon: Icon }) => (
          <article
            key={title}
            className="group overflow-hidden rounded-[1.15rem] border bg-card transition hover:-translate-y-0.5 hover:shadow-md sm:rounded-[1.35rem]"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-muted">
              <Image
                src={image}
                alt={alt}
                fill
                sizes="(min-width:1024px) 25vw, 50vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
              <span className="absolute top-2 right-2 left-2 inline-flex w-fit max-w-[calc(100%-1rem)] items-center gap-1 truncate rounded-full bg-black/65 px-2 py-0.5 text-[0.54rem] font-bold text-white backdrop-blur-sm sm:top-2.5 sm:right-auto sm:left-2.5 sm:max-w-none sm:px-2.5 sm:py-1 sm:text-[0.65rem]">
                <Icon className="size-2.5 shrink-0 text-sun sm:size-3" /> <span className="truncate">{tag}</span>
              </span>
            </div>
            <div className="p-2.5 sm:p-4">
              <h3 className="font-display text-xs leading-snug font-extrabold text-foreground sm:text-base">{title}</h3>
              <p className="mt-1 line-clamp-2 text-[0.7rem] leading-snug text-muted-foreground sm:mt-1.5 sm:line-clamp-none sm:text-xs sm:leading-relaxed">{desc}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
