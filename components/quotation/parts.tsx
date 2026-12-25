import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export const FOCUS = "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-[#0B1739]";
export const CARD = "rounded-2xl border border-[#E3E6EF] bg-white p-4 sm:p-5";
export const BTN = `inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-base font-semibold transition-opacity hover:opacity-85 disabled:opacity-60 ${FOCUS}`;

export function Section({ id, icon: Icon, title, text, children }: { id?: string; icon: LucideIcon; title: string; text?: string; children: ReactNode }) {
  return (
    <section id={id} aria-label={title} className="scroll-mt-6">
      <h2 className="flex items-center gap-3 font-display text-2xl font-bold"><span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-[#0B1739] text-[#F6CE7C]"><Icon className="size-[18px]" /></span>{title}</h2>
      {text && <p className="mt-1 text-[15px] text-[#5B6275]">{text}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Left out completely when there is nothing to say. */
export const Fact = ({ icon: Icon, label, value }: { icon?: LucideIcon; label: string; value?: string }) => value ? (
  <div className="min-w-0"><dt className="flex items-center gap-1.5 text-sm text-[#5B6275]">{Icon && <Icon aria-hidden className="size-3.5 shrink-0" />}{label}</dt><dd className="text-[15px] font-semibold break-words">{value}</dd></div>
) : null;

export const Bullets = ({ lines, className }: { lines: string[]; className?: string }) => lines.length > 0 && (
  <ul className={cn("list-disc space-y-1 pl-5 text-[15px] leading-relaxed marker:text-[#C79A3B]", className)}>{lines.map((line, i) => <li key={i}>{line}</li>)}</ul>
);
