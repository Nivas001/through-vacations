"use client";
import { Clock, Mail, MapPin, MessageCircle, Navigation, Phone, User } from "lucide-react";
import { useLiveBranches } from "@/lib/data/live";
import { mapEmbed, mapLink, tel } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Puducherry Head Office card with embedded map. */
export function Offices({ compact, className }: { compact?: boolean; className?: string }) {
  const branches = useLiveBranches().filter((b) => b.id === "pondicherry");
  const single = branches.length <= 1;
  return (
    <div className={cn("grid gap-5", !single && "md:grid-cols-2", className)}>
      {branches.map((b) => {
        const query = b.address ? `${b.address}, ${b.city}` : b.mapQuery;
        return (
          <article key={b.id} className={cn("card-lift flex min-w-0 flex-col overflow-hidden rounded-[1.5rem] border bg-card", !compact && single && "lg:grid lg:grid-cols-[1.1fr_0.9fr]")}>
            {!compact && (
              <div className="relative aspect-[16/10] bg-muted lg:aspect-auto lg:min-h-[320px]">
                <iframe title={`Map showing ${b.name}`} src={mapEmbed(query)} className="absolute inset-0 size-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              </div>
            )}
            <div className="flex flex-1 flex-col p-4 sm:p-6 lg:p-8">
              <p className="text-[0.62rem] font-bold tracking-[0.18em] text-brand uppercase lg:text-xs lg:tracking-[0.2em]">Head office · Est. 19 April 2025</p>
              <h3 className="mt-1 text-xl font-extrabold sm:text-2xl lg:text-3xl">{b.name}</h3>
              <ul className="mt-3 space-y-2 text-xs sm:mt-4 sm:space-y-2.5 sm:text-sm">
                <li className="flex gap-2 lg:gap-2.5"><MapPin className="mt-0.5 size-3.5 shrink-0 text-brand lg:size-4" /><span>{b.address}</span></li>
                <li className="flex gap-2 lg:gap-2.5"><Clock className="mt-0.5 size-3.5 shrink-0 text-brand lg:size-4" /><span>{b.hours}</span></li>
                <li className="flex gap-2 lg:gap-2.5"><Phone className="mt-0.5 size-3.5 shrink-0 text-brand lg:size-4" /><a data-no-sync href={tel(b.phone)} className="hover:text-brand">{b.phone}</a></li>
                {b.email && <li className="flex gap-2 lg:gap-2.5"><Mail className="mt-0.5 size-3.5 shrink-0 text-brand lg:size-4" /><a data-no-sync href={`mailto:${b.email}`} className="break-all hover:text-brand">{b.email}</a></li>}
                {b.manager && <li className="flex gap-2 lg:gap-2.5"><User className="mt-0.5 size-3.5 shrink-0 text-brand lg:size-4" /><span>Managed by {b.manager}</span></li>}
              </ul>
              <div className="mt-auto flex flex-wrap gap-2 pt-4 sm:gap-2.5 sm:pt-6">
                <a data-no-sync href={`https://wa.me/${b.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent("Hi Through Vacations! I'd like to plan a trip.")}`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 text-xs font-bold text-white transition hover:brightness-95 lg:h-10 lg:gap-2 lg:px-4 lg:text-sm"><MessageCircle className="size-3.5 lg:size-4" /> WhatsApp</a>
                <a href={mapLink(query)} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full border-2 border-foreground px-3.5 text-xs font-bold transition hover:bg-foreground hover:text-background lg:h-10 lg:gap-2 lg:px-4 lg:text-sm"><Navigation className="size-3.5 lg:size-4" /> Directions</a>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
