import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "./skeleton";

/** One announcement per loading region; individual placeholder shapes stay decorative. */
export function LoadingRegion({ children, label = "Loading content…", className, ...props }: ComponentProps<"div"> & { label?: string }) {
  return (
    <div role="status" aria-label={label} aria-busy="true" className={className} {...props}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

function Lines({ children }: { children?: ReactNode }) {
  return <div className="space-y-3"><Skeleton className="h-3 w-24" /><Skeleton className="h-7 w-3/4" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" />{children}</div>;
}

export function CardGridSkeleton({ count = 3, className, gridClassName, label = "Loading journeys…" }: { count?: number; className?: string; gridClassName?: string; label?: string }) {
  return (
    <LoadingRegion label={label} className={className}>
      <div className={cn("grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3", gridClassName)}>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="overflow-hidden rounded-2xl border bg-card">
            <Skeleton className="aspect-[4/3] w-full rounded-none" />
            <div className="space-y-4 p-3 sm:p-5"><Lines /><Skeleton className="mt-5 h-9 w-full rounded-full" /></div>
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

export function ListSkeleton({ count = 3, label = "Loading records…", className }: { count?: number; label?: string; className?: string }) {
  return (
    <LoadingRegion label={label} className={className}>
      <div className="space-y-3">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="flex items-center gap-4 rounded-2xl border bg-card p-5">
            <Skeleton className="size-12 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1 space-y-3"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-3 w-1/2" /></div>
            <Skeleton className="hidden h-7 w-20 rounded-full sm:block" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

export function FormSkeleton({ label = "Loading form…" }: { label?: string }) {
  return (
    <LoadingRegion label={label}>
      <div className="space-y-6 rounded-3xl border bg-card p-6 sm:p-8">
        <Lines />
        <div className="grid gap-5 sm:grid-cols-2">
          {Array.from({ length: 6 }, (_, i) => <div key={i} className="space-y-2"><Skeleton className="h-3 w-24" /><Skeleton className="h-12 w-full rounded-xl" /></div>)}
        </div>
        <Skeleton className="h-12 w-full rounded-full" />
      </div>
    </LoadingRegion>
  );
}

export function ProfileSkeleton() {
  return (
    <LoadingRegion label="Loading your profile…">
      <div className="space-y-6">
        <div className="flex items-center gap-5 rounded-3xl border bg-card p-6 sm:p-8"><Skeleton className="size-20 shrink-0 rounded-full" /><div className="flex-1"><Lines /></div></div>
        <div className="flex gap-3 overflow-hidden">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-11 w-28 shrink-0 rounded-full" />)}</div>
        <ListSkeleton label="Loading your trips…" />
      </div>
    </LoadingRegion>
  );
}

export function HeaderSkeleton() {
  return <LoadingRegion label="Loading navigation…" className="mx-auto max-w-7xl px-4 sm:px-6"><div className="flex h-[84px] items-center justify-between gap-6"><Skeleton className="h-10 w-40" /><div className="hidden gap-5 md:flex">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-4 w-20" />)}</div><Skeleton className="size-10 rounded-full" /></div></LoadingRegion>;
}

export type PageSkeletonVariant = "content" | "catalog" | "detail" | "form" | "profile" | "dashboard" | "calendar" | "article";

export function PageSkeleton({ variant = "content", contained = false }: { variant?: PageSkeletonVariant; contained?: boolean }) {
  return (
    <div className={cn("w-full min-w-0", !contained && "mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14")}>
      {variant === "profile" ? <ProfileSkeleton /> : variant === "form" ? <div className="mx-auto max-w-3xl"><FormSkeleton /></div> : (
        <LoadingRegion label={variant === "dashboard" ? "Loading Travel Desk…" : "Loading page…"}>
          <div className="space-y-8">
            <div className="max-w-2xl space-y-4"><Skeleton className="h-3 w-24" /><Skeleton className="h-10 w-4/5 sm:h-14" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /></div>
            {variant === "detail" || variant === "article" ? (
              <><Skeleton className="aspect-[16/9] max-h-[32rem] w-full rounded-3xl" /><div className="grid gap-8 md:grid-cols-[2fr_1fr]"><div className="space-y-6"><Lines /><Lines /></div><Skeleton className="h-64 rounded-2xl" /></div></>
            ) : variant === "dashboard" ? (
              <><div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div><div className="grid gap-6 lg:grid-cols-[2fr_1fr]"><Skeleton className="h-72 rounded-2xl" /><Skeleton className="h-72 rounded-2xl" /></div><ListSkeleton /></>
            ) : variant === "calendar" ? (
              <div className="grid grid-cols-7 gap-1 sm:gap-3">{Array.from({ length: 35 }, (_, i) => <Skeleton key={i} className="h-16 rounded-lg sm:h-28" />)}</div>
            ) : variant === "catalog" ? (
              <><div className="flex flex-wrap gap-3">{[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-10 w-24 rounded-full" />)}</div><CardGridSkeleton count={6} /></>
            ) : <><Skeleton className="h-56 w-full rounded-3xl sm:h-72" /><div className="grid gap-8 md:grid-cols-2"><Lines /><Lines /></div></>}
          </div>
        </LoadingRegion>
      )}
    </div>
  );
}
