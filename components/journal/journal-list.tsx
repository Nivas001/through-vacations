"use client";
import Image from "@/components/ui/loading-image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Story, StoryCategory } from "@/lib/mock/stories";
import { useLiveStories } from "@/lib/data/live";
import { cn } from "@/lib/utils";

const cats: (StoryCategory | "All")[] = ["All", "Islands & beaches", "Mountains & hills", "Cities & culture"];

export function JournalList({ stories: published }: { stories: Story[] }) {
  const stories = useLiveStories(published);
  const [cat, setCat] = useState<(typeof cats)[number]>("All");
  const list = stories.filter((s) => cat === "All" || s.category === cat);
  const [lead, ...rest] = list;
  return (
    <div>
      <div className="no-scrollbar -mx-4 flex flex-nowrap gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0" role="tablist" aria-label="Story category">
        {cats.map((c) => (
          <button key={c} role="tab" aria-selected={cat === c} type="button" onClick={() => setCat(c)} className={cn("shrink-0 rounded-full border-2 px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition sm:px-4 sm:py-2 sm:text-sm", cat === c ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/60")}>{c}</button>
        ))}
      </div>

      {lead && (
        <Link key={lead.slug} href={`/journal/${lead.slug}`} className="group mt-6 grid overflow-hidden rounded-[1.45rem] bg-[#070b24] text-white sm:mt-8 sm:rounded-[1.75rem] lg:grid-cols-[1.3fr_1fr]">
          <div className="relative aspect-[16/10] lg:aspect-auto lg:min-h-[420px]">
            <Image src={lead.image} alt="" fill priority sizes="(min-width:1024px) 60vw, 100vw" quality={85} className="object-cover transition duration-700 group-hover:scale-105" />
          </div>
          <div className="flex flex-col justify-center p-5 sm:p-7 lg:p-12">
            <p className="text-[0.65rem] font-bold tracking-[0.2em] text-sun uppercase sm:text-xs">Latest · {lead.kicker} · {lead.read}</p>
            <h2 className="serif mt-2.5 text-2xl leading-[1.05] sm:mt-4 sm:text-4xl lg:text-5xl">{lead.title}</h2>
            <p className="max-lg:hidden mt-3 line-clamp-2 text-sm text-white/75 sm:mt-5 sm:line-clamp-3 sm:text-base">{lead.body[0]}</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-sun sm:mt-7 sm:text-sm">Read the story <ArrowUpRight className="size-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span>
          </div>
        </Link>
      )}

      <div className="mt-6 grid grid-cols-2 gap-x-2.5 gap-y-4 sm:mt-10 sm:gap-x-6 sm:gap-y-8 lg:grid-cols-3">
        {rest.map((s) => (
          <Link key={s.slug} href={`/journal/${s.slug}`} className="group card-lift block rounded-[1.25rem] border bg-card p-1.5 transition hover:-translate-y-1 hover:border-primary/60 sm:rounded-[1.5rem] sm:p-2">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[0.95rem] bg-secondary sm:aspect-[5/4] sm:rounded-[1.1rem]">
              <Image src={s.image} alt="" fill sizes="(min-width:1024px) 33vw, 50vw" quality={85} className="object-cover transition duration-700 group-hover:scale-105" />
              <span className="glass-tag absolute top-2 left-2 rounded-full px-2 py-0.5 text-[0.55rem] font-bold tracking-wider uppercase sm:top-3 sm:left-3 sm:px-3 sm:py-1 sm:text-[0.65rem]">{s.category}</span>
            </div>
            <div className="p-2 sm:p-4">
              <p className="truncate text-[0.6rem] font-bold tracking-[0.16em] text-brand uppercase sm:text-xs sm:tracking-[0.2em]">{s.kicker} · {s.read}</p>
              <h3 className="serif mt-1 flex items-start justify-between gap-1.5 text-base leading-[1.12] sm:mt-2 sm:gap-3 sm:text-2xl sm:leading-[1.08]">
                <span className="line-clamp-2 sm:line-clamp-none">{s.title}</span>
                <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-brand sm:mt-1 sm:size-5" />
              </h3>
              <p className="mt-2 hidden line-clamp-2 text-sm text-muted-foreground lg:block">{s.body[0]}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
