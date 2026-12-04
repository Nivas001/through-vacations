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
  variant = "brand",
  className,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
  aside?: React.ReactNode;
  /** A small illustration shown beside the title on larger screens. */
  art?: React.ReactNode;
  variant?: "brand" | "editorial";
  className?: string;
}) {
  const list = words(title);
  const after = 120 + list.length * 70;
  const isEditorial = variant === "editorial";
  return (
    <section className={cn("mx-auto max-w-7xl px-4 pt-4 pb-6 sm:px-6 sm:pt-8 sm:pb-9", className)}>
      <div className={cn("grid items-end gap-5 sm:gap-8 lg:gap-10", (aside || art) && "lg:grid-cols-[1.1fr_0.9fr]")}>
        <div>
          <p className="fade-up mb-3 inline-flex items-center gap-2 rounded-full bg-sun px-3 py-1 font-mono text-[0.62rem] font-bold tracking-[0.16em] text-sun-foreground uppercase sm:mb-4 sm:px-3.5 sm:py-1.5 sm:text-[0.68rem]">{eyebrow}</p>
          <h1
            className={cn(
              "max-w-4xl text-3xl sm:text-5xl lg:text-7xl",
              isEditorial ? "font-editorial leading-[1.04] tracking-[-0.02em]" : "leading-[0.98] font-extrabold tracking-[-0.032em]",
            )}
            aria-label={title.replace(/\*/g, "")}
          >
            {list.map(({ w, accent }, i) => (
              <span key={i} aria-hidden>
                <span
                  className={cn(
                    "pi-word word-rise",
                    accent && (isEditorial ? "font-editorial-italic accent-word text-brand" : "accent-word text-brand"),
                  )}
                  style={{ "--d": `${80 + i * 70}ms` } as React.CSSProperties}
                >
                  {w}
                </span>
                {i < list.length - 1 && " "}
              </span>
            ))}
          </h1>
          {children && (
            <p className="fade-up mt-3 max-w-[58ch] text-sm leading-[1.6] text-muted-foreground sm:mt-5 sm:text-base lg:text-lg" style={{ animationDelay: `${after}ms` }}>
              {children}
            </p>
          )}
        </div>
        {aside && <div className="fade-up min-w-0" style={{ animationDelay: `${after + 80}ms` }}>{aside}</div>}
        {!aside && art && <div className="fade-up mx-auto -mb-4 hidden w-full max-w-xs sm:block lg:max-w-md" style={{ animationDelay: `${after + 80}ms` }}>{art}</div>}
      </div>
    </section>
  );
}
