"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, CalendarRange, Heart, User, Users } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { SwipeRail } from "@/components/ui/swipe-rail";
import { cn } from "@/lib/utils";

export type BounceCardIcon = "solo" | "couples" | "family" | "group";

export type BounceCardItem = {
  href: string;
  badge: string;
  title: string;
  desc: string;
  image: string;
  icon: BounceCardIcon;
  meta: string;
  chroma: string;
  shadow: string;
};

const ICONS = {
  solo: User,
  couples: Heart,
  family: Users,
  group: CalendarRange,
} as const;

const BASE_FAN = [
  { rot: -7.5, ty: 16 },
  { rot: -2.5, ty: 2 },
  { rot: 2.8, ty: 4 },
  { rot: 7.8, ty: 18 },
];

/** React Bits Bounce Cards + Chroma Spotlight: fanned spring postcard deck on desktop, swipe rail on mobile. */
export function BounceCards({ items, className }: { items: BounceCardItem[]; className?: string }) {
  const [active, setActive] = useState<number>(-1);
  const reduce = useReducedMotion();

  return (
    <div className={cn("mt-4 sm:mt-6 lg:mt-8", className)}>
      {/* Mobile & tablet: clean horizontal swipe rail */}
      <div className="lg:hidden">
        <SwipeRail label="Ways to travel" hint="Swipe styles">
          {items.map((item) => {
            const Icon = ICONS[item.icon];
            return (
              <Link
                key={item.badge}
                href={item.href}
                className="group relative flex min-h-[210px] w-[66vw] max-w-[245px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[1.3rem] border-2 border-white/80 bg-ink p-3.5 text-white shadow-lg dark:border-white/15"
              >
                <Image src={item.image} alt={item.title} fill sizes="70vw" className="object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/35 to-black/20" />
                <span className="relative inline-flex w-fit items-center gap-1 rounded-full bg-sun px-2 py-0.5 text-[0.58rem] font-extrabold tracking-wider text-sun-foreground uppercase">
                  <Icon className="size-2.5" /> {item.badge}
                </span>
                <div className="relative mt-auto">
                  <h3 className="font-display text-base leading-tight font-extrabold">{item.title}</h3>
                  <p className="mt-0.5 line-clamp-2 text-[0.7rem] leading-snug text-white/80">{item.desc}</p>
                  <div className="mt-2.5 flex items-center justify-between text-[0.7rem] font-extrabold text-sun">
                    <span>{item.meta}</span>
                    <span className="inline-flex items-center gap-0.5">Explore <ArrowUpRight className="size-3" /></span>
                  </div>
                </div>
              </Link>
            );
          })}
        </SwipeRail>
      </div>

      {/* Desktop: React Bits Bounce Cards fanned postcard deck */}
      <div
        className="hidden lg:flex lg:items-center lg:justify-center lg:py-8"
        onMouseLeave={() => setActive(-1)}
      >
        {items.map((item, i) => {
          const Icon = ICONS[item.icon];
          const base = BASE_FAN[i % BASE_FAN.length];
          const isActive = active === i;
          const dir = i < active ? -1 : 1;
          const dist = Math.abs(i - active);

          let tx = 0;
          let ty = base.ty;
          let rot = base.rot;
          let scale = 1;
          let z = i + 1;

          if (active !== -1) {
            if (isActive) {
              ty = -14;
              rot = 0;
              scale = 1.06;
              z = 12;
            } else {
              tx = dir * (44 + dist * 12);
              ty = base.ty + 10;
              rot = base.rot + dir * 2.4;
              scale = 0.96;
              z = 5 - dist;
            }
          }

          return (
            <motion.div
              key={item.badge}
              className="-mx-5 shrink-0"
              style={{ zIndex: z }}
              initial={reduce ? false : { opacity: 0, y: 42, scale: 0.88 }}
              whileInView={reduce ? undefined : { opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.55, delay: i * 0.08, ease: [0.34, 1.56, 0.64, 1] }}
            >
              <Link
                href={item.href}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(-1)}
                className="group relative flex h-[350px] w-[275px] flex-col justify-between overflow-hidden rounded-[1.55rem] border-[3px] border-white bg-ink p-5 text-white transition-[transform,box-shadow] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sun dark:border-white/15"
                style={{
                  transform: reduce
                    ? undefined
                    : `translate3d(${tx}px, ${ty}px, 0) rotate(${rot}deg) scale(${scale})`,
                  boxShadow: isActive
                    ? `0 30px 58px -18px ${item.shadow}`
                    : "0 20px 42px -22px rgb(7 11 36 / 0.52)",
                }}
              >
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  sizes="280px"
                  className="object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/20" />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                  style={{
                    opacity: isActive ? 1 : 0,
                    background: `radial-gradient(240px circle at 50% 85%, ${item.chroma}, transparent 68%)`,
                  }}
                />
                <span className="relative inline-flex w-fit items-center gap-1.5 rounded-full bg-sun px-3 py-1 text-[0.65rem] font-extrabold tracking-wider text-sun-foreground uppercase shadow-sm">
                  <Icon className="size-3.5" /> {item.badge}
                </span>
                <div className="relative mt-auto">
                  <h3 className="font-display text-xl leading-tight font-extrabold">{item.title}</h3>
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-white/82">{item.desc}</p>
                  <div className="mt-3.5 flex items-center justify-between text-xs font-extrabold text-sun">
                    <span>{item.meta}</span>
                    <span className="inline-flex items-center gap-1">
                      Explore <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
