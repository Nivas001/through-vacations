"use client";

import Link from "next/link";
import { useEffect } from "react";
import posthog from "posthog-js";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin dashboard error:", error);
    posthog.captureException(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center p-8 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-destructive/10 text-destructive">
        <AlertTriangle className="size-7" />
      </span>
      <h1 className="mt-5 font-display text-3xl font-extrabold">Travel Desk hit a snag</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {error?.message || "Something went wrong while loading the dashboard. Try reloading."}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={() => reset()} className="rounded-full px-6">
          <RotateCcw className="size-4" /> Reload dashboard
        </Button>
        <Link href="/" className="text-sm font-bold text-brand underline underline-offset-4">
          Back to website
        </Link>
      </div>
    </main>
  );
}
