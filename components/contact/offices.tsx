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
            <div className="flex flex-1 flex-col p-6 sm:p-8">
              <p className="text-xs font-bold tracking-[0.2em] text-brand uppercase">Head office · Est. 19 April 2025</p>
              <h3 className="mt-1 text-3xl font-extrabold">{b.name}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li className="flex gap-2.5"><MapPin className="mt-0.5 size-4 shrink-0 text-brand" /><span>{b.address}</span></li>
                <li className="flex gap-2.5"><Clock className="mt-0.5 size-4 shrink-0 text-brand" /><span>{b.hours}</span></li>
                <li className="flex gap-2.5"><Phone className="mt-0.5 size-4 shrink-0 text-brand" /><a data-no-sync href={tel(b.phone)} className="hover:text-brand">{b.phone}</a></li>
                {b.email && <li className="flex gap-2.5"><Mail className="mt-0.5 size-4 shrink-0 text-brand" /><a data-no-sync href={`mailto:${b.email}`} className="break-all hover:text-brand">{b.email}</a></li>}
                {b.manager && <li className="flex gap-2.5"><User className="mt-0.5 size-4 shrink-0 text-brand" /><span>Managed by {b.manager}</span></li>}
              </ul>
              <div className="mt-auto flex flex-wrap gap-2.5 pt-6">
                <a data-no-sync href={`https://wa.me/${b.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent("Hi Through Vacations! I'd like to plan a trip.")}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#25D366] px-4 text-sm font-bold text-white transition hover:brightness-95"><MessageCircle className="size-4" /> WhatsApp</a>
                <a href={mapLink(query)} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full border-2 border-foreground px-4 text-sm font-bold transition hover:bg-foreground hover:text-background"><Navigation className="size-4" /> Directions</a>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
