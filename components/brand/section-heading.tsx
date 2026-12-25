import { cn } from "@/lib/utils";
import { BlurText } from "@/components/fx/blur-text";

/** Wraps *word* in the slanted brand accent, e.g. "Journeys we *love*". */
export function Accent({ text, className }: { text: string; className?: string }) {
  return (
    <>
      {text.split(/(\*[^*]+\*)/g).map((part, i) =>
        part.startsWith("*") ? (
          <em key={i} className={cn("marker-highlight", className)}>{part.slice(1, -1)}</em>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function SectionHeading({
  compactTitle,
  eyebrow,
  title,
  children,
  align = "left",
  variant = "brand",
  className,
}: {
  eyebrow?: string;
  compactTitle?: string;
  title: string;
  children?: React.ReactNode;
  align?: "left" | "center";
  variant?: "brand" | "editorial";
  className?: string;
}) {
  const isEditorial = variant === "editorial";
  return (
    <div className={cn("max-w-3xl", align === "center" && "mx-auto text-center", className)}>
      {compactTitle && <h2 className="font-display text-[clamp(1.5rem,6vw,2.2rem)] leading-tight font-extrabold tracking-tight lg:hidden">{compactTitle}</h2>}
      {eyebrow && (
        <p className={cn(compactTitle && "max-lg:hidden", "mb-1 text-sm font-semibold text-brand sm:mb-2 sm:text-base")}>
          {eyebrow}
        </p>
      )}
      <h2 className={cn(compactTitle && "max-lg:hidden", "text-[1.6rem] sm:text-4xl lg:text-6xl", isEditorial ? "font-editorial leading-[1.06] tracking-[-0.02em] lg:leading-[1.04]" : "leading-[1.05] font-extrabold lg:leading-[1.02]")}>
        <BlurText text={title} accentClassName={isEditorial ? "font-editorial-italic" : undefined} />
      </h2>
      {children && <p className={cn(compactTitle && "max-lg:hidden", "mt-1.5 max-w-[60ch] text-xs leading-[1.55] text-muted-foreground sm:mt-3 sm:text-base lg:mt-4 lg:text-lg lg:leading-[1.65]")}>{children}</p>}
    </div>
  );
}
