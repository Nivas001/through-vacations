import { cn } from "@/lib/utils";
import { SOCIALS } from "@/lib/site";

type SocialId = (typeof SOCIALS)[number]["id"];

/** Lightweight line-drawn brand marks (lucide no longer ships brand icons). */
function Glyph({ id }: { id: SocialId }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  switch (id) {
    case "instagram":
      return <g {...common}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.2" cy="6.8" r="0.6" fill="currentColor" /></g>;
    case "facebook":
      return <path {...common} d="M14 8h2.5V4.5H14A3.5 3.5 0 0 0 10.5 8v2H8v3.5h2.5V20H14v-6.5h2.4l.6-3.5H14V8.5c0-.3.2-.5.5-.5Z" />;
    case "x":
      return <g {...common}><path d="M4.5 4.5 19.5 19.5" /><path d="M19 4.5 5 19.5" /></g>;
    case "whatsapp":
      return <g {...common}><path d="M4 20l1.3-4.2A8 8 0 1 1 8.3 18.8L4 20Z" /><path d="M9.3 9.2c.3 2 2.3 4 4.4 4.5l1.2-1.1-1.7-1-.9.6c-.7-.3-1.4-1-1.7-1.7l.6-.9-1-1.7-.9 1.3Z" /></g>;
    case "threads":
      return <g {...common}><path d="M16.8 10.6c-.4-2.4-1.9-3.6-4.3-3.6-2.6 0-4.5 1.8-4.5 5s1.9 5 4.6 5c2.1 0 3.6-1.2 3.6-2.8 0-1.8-1.7-2.7-3.6-2.7-1.2 0-2 .5-2 1.3 0 .8.8 1.2 1.8 1.2 1.7 0 2.8-1 2.8-3.3 0-.2 0-.1-.1-.1" /></g>;
    case "linkedin":
      return <g {...common}><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M8 10.5V16M8 7.8v.1M11.5 16v-5.5M11.5 13c0-1.6 1-2.5 2.3-2.5 1.2 0 2.2.8 2.2 2.4V16" /></g>;
    case "youtube":
      return <g {...common}><rect x="3" y="6" width="18" height="12" rx="3.5" /><path d="m10.5 9.5 4 2.5-4 2.5Z" fill="currentColor" /></g>;
  }
}

export function SocialLinks({ className, itemClassName, ids }: { className?: string; itemClassName?: string; ids?: SocialId[] }) {
  const list = ids ? SOCIALS.filter((s) => ids.includes(s.id)) : SOCIALS;
  return (
    <ul className={cn("flex flex-wrap items-center gap-2", className)}>
      {list.map((s) => (
        <li key={s.id}>
          <a
            data-no-sync
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={s.label}
            title={s.label}
            className={cn("grid size-10 place-items-center rounded-full transition duration-300 hover:-translate-y-0.5 hover:scale-105 active:scale-95", itemClassName ?? "ft-tile text-white")}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[1.1rem]"><Glyph id={s.id} /></svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
