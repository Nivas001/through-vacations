import { cn } from "@/lib/utils";

/** Splits "Find the trip that *fits*" into words for the heading reveal. */
function words(title: string) {
  return title.split(/(\*[^*]+\*)/g).flatMap((part) => {
    const accent = part.startsWith("*") && part.endsWith("*") && part.length > 2;
    return (accent ? part.slice(1, -1) : part).split(/\s+/).filter(Boolean).map((w) => ({ w, accent }));
  });
}

/**
 * The shared page header on the paper background, with the same entrance as the homepage hero:
 * the title rises in word by word, the highlighted phrase fills in, then the intro and art follow.
 */
export function PageIntro({
  compactTitle,
  eyebrow,
  title,
  children,
  aside,
  art,
  variant = "brand",
  className,
}: {
  eyebrow: string;
  compactTitle?: string;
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
    <section className={cn("mx-auto max-w-7xl px-4 pt-2.5 pb-4 sm:px-6 sm:pt-6 sm:pb-7 lg:pt-8 lg:pb-9", className)}>
      <div className={cn("grid items-end gap-4 sm:gap-7 lg:gap-10", (aside || art) && "lg:grid-cols-[1.1fr_0.9fr]")}>
        <div>
          <p className={cn(compactTitle && "max-lg:hidden", "fade-up mb-2 inline-flex items-center gap-1.5 rounded-full bg-sun px-2.5 py-0.5 font-mono text-[0.58rem] font-bold tracking-[0.15em] text-sun-foreground uppercase sm:mb-3 sm:gap-2 sm:px-3 sm:py-1 sm:text-[0.64rem] lg:mb-4 lg:px-3.5 lg:py-1.5 lg:text-[0.68rem] lg:tracking-[0.16em]")}>
            <span className="xmas-only text-[0.75rem] leading-none" aria-hidden="true">❄</span>
            {eyebrow}
          </p>
          <h1
            className={cn(
              "max-w-4xl",
              !compactTitle && "text-[1.85rem] sm:text-5xl lg:text-7xl",
              !compactTitle && (isEditorial ? "font-editorial leading-[1.06] tracking-[-0.02em] lg:leading-[1.04]" : "leading-[1.02] font-extrabold tracking-[-0.032em] lg:leading-[0.98]"),
            )}
            aria-label={title.replace(/\*/g, "")}
          >
            {compactTitle && (
              <span className="block py-2 font-display text-[clamp(2rem,7vw,3rem)] leading-tight font-extrabold tracking-tight lg:hidden">
                {compactTitle}
              </span>
            )}
            <span
              className={cn(
                compactTitle ? "hidden lg:inline lg:text-7xl" : "inline",
                compactTitle && (isEditorial ? "font-editorial lg:leading-[1.04] tracking-[-0.02em]" : "font-extrabold tracking-[-0.032em] lg:leading-[0.98]"),
              )}
            >
              {list.map(({ w, accent }, i) => (
                <span key={i} aria-hidden>
                  <span
                    className={cn(
                      "pi-word word-rise",
                      accent && (isEditorial ? "font-editorial-italic marker-highlight" : "marker-highlight"),
                    )}
                    style={{ "--d": `${80 + i * 70}ms` } as React.CSSProperties}
                  >
                    {w}
                  </span>
                  {i < list.length - 1 && " "}
                </span>
              ))}
            </span>
          </h1>
          {children && (
            <p className={cn(compactTitle && "max-lg:hidden", "fade-up mt-2 max-w-[58ch] text-xs leading-[1.55] text-muted-foreground sm:mt-4 sm:text-base lg:mt-5 lg:text-lg lg:leading-[1.6]")} style={{ animationDelay: `${after}ms` }}>
              {children}
            </p>
          )}
        </div>
        {aside && <div className="fade-up min-w-0" style={{ animationDelay: `${after + 80}ms` }}>{aside}</div>}
        {!aside && art && <div className="fade-up mx-auto -mb-4 hidden w-full max-w-xs lg:block lg:max-w-md" style={{ animationDelay: `${after + 80}ms` }}>{art}</div>}
      </div>
    </section>
  );
}
