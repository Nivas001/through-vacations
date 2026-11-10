"use client";
import { AtSign, Mail, MessageCircle, Phone } from "lucide-react";
import { useContactLinks } from "@/lib/data/live";

/** WhatsApp, phone, email and Instagram tiles, using the details saved in Site settings. */
export function ContactTiles() {
  const { settings: s, tel, mail, whatsapp } = useContactLinks();
  const handle = s.instagram.replace(/\/+$/, "").split("/").pop();
  const items = [
    { icon: MessageCircle, k: "WhatsApp", v: "Fastest reply", href: whatsapp(), tone: "bg-[#25D366] text-white" },
    { icon: Phone, k: "Call", v: s.phone, href: tel, tone: "bg-secondary text-brand" },
    { icon: Mail, k: "Email", v: s.email, href: mail, tone: "bg-secondary text-brand" },
    { icon: AtSign, k: "Instagram", v: handle ? `@${handle}` : "Instagram", href: s.instagram, tone: "bg-secondary text-brand" },
  ];
  return (
    <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map(({ icon: Icon, k, v, href, tone }) => (
        <li key={k} className="min-w-0">
          <a data-no-sync href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="card-lift flex h-full min-w-0 flex-col gap-3 rounded-2xl border bg-card p-4 transition hover:-translate-y-0.5 hover:border-primary sm:flex-row sm:items-center sm:p-5">
            <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone}`}><Icon className="size-5" /></span>
            <span className="min-w-0"><span className="block text-xs font-bold tracking-[0.16em] text-muted-foreground uppercase">{k}</span><span className="block truncate text-sm font-semibold sm:text-base">{v}</span></span>
          </a>
        </li>
      ))}
    </ul>
  );
}
