import { cn } from "@/lib/utils";

/** Splits "Find the trip that *fits*" into words; accented words keep the brand stroke. */
function words(title: string) {
  return title.split(/(\*[^*]+\*)/g).flatMap((part) => {
    const accent = part.startsWith("*") && part.endsWith("*") && part.length > 2;
    return (accent ? part.slice(1, -1) : part).split(/\s+/).filter(Boolean).map((w) => ({ w, accent }));
  });
}

/**
 * The shared page header on the paper background, with the same entrance as the homepage hero:
 * the title rises in word by word, the accent stroke draws under its *word*, then the intro and art follow.
 */
export function PageIntro({
  eyebrow,
  title,
  children,
  aside,
  art,
  className,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
  aside?: React.ReactNode;
  /** A small illustration shown beside the title on larger screens. */
  art?: React.ReactNode;
  className?: string;
}) {
  const list = words(title);
  const after = 120 + list.length * 70;
  return (
    <section className={cn("mx-auto max-w-7xl px-4 pt-6 pb-10 sm:px-6 sm:pt-10", className)}>
      <div className={cn("grid items-end gap-10", (aside || art) && "lg:grid-cols-[1.1fr_0.9fr]")}>
        <div>
          <p className="fade-up mb-5 inline-flex items-center gap-2 rounded-full bg-sun px-3.5 py-1.5 text-[0.7rem] font-bold tracking-[0.18em] text-sun-foreground uppercase">{eyebrow}</p>
          <h1 className="max-w-4xl text-5xl leading-[0.96] font-extrabold tracking-[-0.03em] sm:text-7xl" aria-label={title.replace(/\*/g, "")}>
            {list.map(({ w, accent }, i) => (
              <span key={i} aria-hidden>
                <span className={cn("pi-word word-rise", accent && "accent-word text-brand")} style={{ "--d": `${80 + i * 70}ms` } as React.CSSProperties}>{w}</span>
                {i < list.length - 1 && " "}
              </span>
            ))}
          </h1>
          {children && <p className="fade-up mt-6 max-w-xl text-base text-muted-foreground sm:text-lg" style={{ animationDelay: `${after}ms` }}>{children}</p>}
        </div>
        {aside && <div className="fade-up" style={{ animationDelay: `${after + 80}ms` }}>{aside}</div>}
        {!aside && art && <div className="fade-up mx-auto -mb-4 hidden w-full max-w-xs sm:block lg:max-w-md" style={{ animationDelay: `${after + 80}ms` }}>{art}</div>}
      </div>
    </section>
  );
}
