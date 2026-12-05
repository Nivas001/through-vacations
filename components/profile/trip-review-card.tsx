"use client";

import Image from "@/components/ui/loading-image";
import { useState } from "react";
import { CheckCircle2, Clock, Sparkles, Star, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { postTravel } from "@/lib/travel/client";
import { cn } from "@/lib/utils";

async function compressReviewPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/webp", 0.78);
}

export function TripReviewCard({
  reference,
  tripTitle,
  existingReview,
  onSubmitted,
}: {
  reference: string;
  tripTitle: string;
  existingReview?: { id: string; published: boolean } | null;
  onSubmitted: () => void;
}) {
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [justSubmitted, setJustSubmitted] = useState(false);

  if (existingReview?.published) {
    return (
      <section className="rounded-2xl border border-emerald-500/35 bg-emerald-500/[0.08] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <div>
            <p className="font-display text-lg font-extrabold text-emerald-900 dark:text-emerald-200">
              Your review is published!
            </p>
            <p className="mt-1 text-sm text-emerald-900/80 dark:text-emerald-200/80">
              Thank you for sharing your story about {tripTitle}. Your <strong>Trip Stories</strong> holographic achievement card is unlocked in your Achievements tab.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (existingReview || justSubmitted) {
    return (
      <section className="rounded-2xl border border-amber-500/35 bg-amber-500/[0.08] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <Clock className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-300" />
          <div>
            <p className="font-display text-lg font-extrabold text-amber-900 dark:text-amber-200">
              Review received — awaiting desk approval
            </p>
            <p className="mt-1 text-sm text-amber-900/80 dark:text-amber-200/80">
              Once our Puducherry team approves and publishes your review for {tripTitle}, it will appear on Through Vacations and automatically unlock your <strong>Trip Stories</strong> holographic card.
            </p>
          </div>
        </div>
      </section>
    );
  }

  async function onFiles(files: FileList | null) {
    if (!files) return;
    setError("");
    const added: string[] = [];
    for (const file of Array.from(files).slice(0, Math.max(0, 4 - photos.length))) {
      try {
        added.push(await compressReviewPhoto(file));
      } catch {
        setError("One of those photos couldn't be read. Try JPG, PNG, or WebP.");
      }
    }
    if (added.length) setPhotos((prev) => [...prev, ...added].slice(0, 4));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (quote.trim().length < 20) {
      setError("Please share at least a couple of sentences (20+ characters) about your trip.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await postTravel("review", { reference, rating, quote: quote.trim(), photos });
      setJustSubmitted(true);
      toast.success("Review submitted for approval!");
      onSubmitted();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not submit your review right now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-brand/25 bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[0.65rem] font-extrabold tracking-[0.18em] text-brand uppercase">
            <Sparkles className="size-3.5" /> Unlocks Trip Stories Badge
          </p>
          <h3 className="mt-1 font-display text-xl font-extrabold">How was {tripTitle}?</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Share an honest review and up to 4 favourite trip photos. Once approved, it joins our verified traveller wall.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">Your rating</p>
          <div className="mt-1.5 flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`Rate ${n} out of 5 stars`}
                onClick={() => setRating(n)}
                className="rounded-lg p-1 transition hover:scale-110"
              >
                <Star className={cn("size-7", n <= rating ? "fill-amber-400 text-amber-500" : "text-muted-foreground/30")} />
              </button>
            ))}
            <span className="ml-2 text-sm font-bold">{rating} / 5</span>
          </div>
        </div>

        <div>
          <label htmlFor="trip-review-quote" className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
            Your experience
          </label>
          <Textarea
            id="trip-review-quote"
            rows={4}
            required
            minLength={20}
            maxLength={2000}
            value={quote}
            onChange={(e) => setQuote(e.target.value)}
            placeholder="Tell future travellers what stood out — hotels, driver/coordinator support, pace, or favourite stop..."
            className="mt-1.5"
          />
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
              Trip photos ({photos.length}/4 optional)
            </span>
            {photos.length < 4 && (
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border bg-background px-3 text-xs font-bold hover:bg-muted">
                <Upload className="size-3.5" /> Add photo(s)
                <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => void onFiles(e.target.files)} />
              </label>
            )}
          </div>
          {photos.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {photos.map((src, i) => (
                <div key={`${src.slice(0, 24)}-${i}`} className="relative aspect-[4/3] overflow-hidden rounded-xl border bg-muted">
                  <Image src={src} alt={`Trip photo ${i + 1}`} fill unoptimized sizes="140px" className="object-cover" />
                  <button
                    type="button"
                    aria-label={`Remove photo ${i + 1}`}
                    onClick={() => setPhotos((prev) => prev.filter((_, idx) => idx !== i))}
                    className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-black/75 text-white hover:bg-rose-600"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {error && <p role="alert" className="text-xs font-semibold text-destructive">{error}</p>}

        <Button type="submit" disabled={busy} className="h-11 rounded-full px-6 font-bold">
          {busy ? "Submitting review…" : "Submit verified review"}
        </Button>
      </form>
    </section>
  );
}
