import { cn } from "@/lib/utils";
import { BlurText } from "@/components/fx/blur-text";

/** Wraps *word* in the slanted brand accent, e.g. "Journeys we *love*". */
export function Accent({ text, className }: { text: string; className?: string }) {
  return (
    <>
      {text.split(/(\*[^*]+\*)/g).map((part, i) =>
        part.startsWith("*") ? (
          <em key={i} className={cn("accent-word text-brand", className)}>{part.slice(1, -1)}</em>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  children,
  align = "left",
  variant = "brand",
  className,
}: {
  eyebrow?: string;
  title: string;
  children?: React.ReactNode;
  align?: "left" | "center";
  variant?: "brand" | "editorial";
  className?: string;
}) {
  const isEditorial = variant === "editorial";
  return (
    <div className={cn("max-w-3xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow && (
        <p className="mb-2.5 inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 font-mono text-[0.62rem] font-bold tracking-[0.18em] text-secondary-foreground uppercase sm:mb-4 sm:px-3.5 sm:py-1.5 sm:text-[0.68rem]">
          <span className="size-2 rounded-full bg-sun ring-2 ring-sun/40" />
          {eyebrow}
        </p>
      )}
      <h2 className={cn("text-3xl sm:text-6xl", isEditorial ? "font-editorial leading-[1.04] tracking-[-0.02em]" : "leading-[1.02] font-extrabold")}>
        <BlurText text={title} accentClassName={isEditorial ? "font-editorial-italic" : undefined} />
      </h2>
      {children && <p className="mt-2.5 max-w-[60ch] text-sm leading-[1.6] text-muted-foreground sm:mt-4 sm:text-lg sm:leading-[1.65]">{children}</p>}
    </div>
  );
}
