"use client";
import { FormSkeleton } from "@/components/ui/loading-skeletons";

import Image from "next/image";
import { useState } from "react";
import { Megaphone, Send, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { postTravel } from "@/lib/travel/client";
import type { FloatingBannerConfig, PublishedDeparture } from "@/lib/travel/types";
import type { TravelPackage } from "@/lib/types";
import { useTravelFeed } from "./use-travel-feed";

const EMPTY_BANNER: FloatingBannerConfig = {
  id: "",
  enabled: false,
  badge: "Limited Seats",
  title: "Manali Stranger Trip — 10 seats left!",
  description: "Join our 4N/5D snow & Solang Valley group escape. Read the trip rules and reserve your spot.",
  image: "/media/manali.webp",
  ctaLabel: "View trip & rules",
  href: "/upcoming",
  updatedAt: "",
};

/**
 * Admin control panel + live Screenshot 1 preview for the bottom-right Floating Notification Card.
 * Supports 1-click fill from any Upcoming Departure and "Re-broadcast" (generates a fresh banner ID
 * so visitors who dismissed an older banner will see the newly pushed announcement).
 */
function makeBannerId(depId: string) {
  return `banner-${depId}-${Date.now().toString(36)}`;
}

export function FloatingBannerCms({ packages }: { packages: TravelPackage[] }) {
  const { data, error, refresh } = useTravelFeed<{ key: string; data: FloatingBannerConfig | null }>("cms?key=floating_banner");
  const { data: departures } = useTravelFeed<PublishedDeparture[]>("schedule");
  const [draft, setDraft] = useState<FloatingBannerConfig | null>(null);
  const [saving, setSaving] = useState(false);

  const current: FloatingBannerConfig = draft ?? data?.data ?? EMPTY_BANNER;

  function fillFromDeparture(dep: PublishedDeparture) {
    const pkg = packages.find((p) => p.slug === dep.packageSlug);
    const left = dep.status === "closed" || dep.status === "full"
      ? 0
      : Math.max(0, dep.seatsTotal - dep.seatsBooked - dep.websiteSeats);
    setDraft({
      id: makeBannerId(dep.id),
      enabled: true,
      departureId: dep.id,
      badge: left > 0 ? `${left}/${dep.seatsTotal} seats left` : "Upcoming Trip",
      title: `${dep.title || pkg?.title || "Stranger Trip"}`,
      description: `Starts ${dep.startDate} from ${dep.from}. Limited seats — read trip rules & apply now.`,
      image: pkg?.image || "/media/manali.webp",
      ctaLabel: "View rules & join",
      href: `/upcoming/${dep.id}`,
      updatedAt: new Date().toISOString(),
    });
  }

  async function save(rebroadcast: boolean) {
    if (!current.title.trim()) {
      toast.error("Please enter a banner title.");
      return;
    }
    if (!current.href.trim().startsWith("/")) {
      toast.error("Banner link must be an internal path starting with / (e.g. /upcoming/...)");
      return;
    }
    setSaving(true);
    try {
      const payload: FloatingBannerConfig = {
        ...current,
        id: rebroadcast || !current.id ? `banner-${Date.now()}` : current.id,
        title: current.title.trim(),
        description: current.description.trim(),
        ctaLabel: current.ctaLabel.trim() || "View trip",
        href: current.href.trim(),
        updatedAt: new Date().toISOString(),
      };
      await postTravel("cms", { key: "floating_banner", data: payload });
      setDraft(payload);
      refresh();
      toast.success(
        rebroadcast
          ? "Floating banner pushed live to all website visitors!"
          : "Floating banner settings saved.",
      );
    } catch {
      toast.error("Could not save floating banner.");
    } finally {
      setSaving(false);
    }
  }

  if (!data) return error ? <div role="alert" className="space-y-3 p-6"><p>{error}</p><Button onClick={refresh}>Try again</Button></div> : <FormSkeleton label="Loading banner settings…" />;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_440px]">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Megaphone className="size-5 text-brand" /> Floating Bottom-Right Notification Card
          </CardTitle>
          <CardDescription>
            Appears cleanly above the WhatsApp button across the website. When a visitor clicks Dismiss, their browser remembers it and won&apos;t show that banner again until you push a new one.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Enable switch */}
          <div className="flex items-center justify-between rounded-xl border bg-muted/30 px-4 py-3">
            <div>
              <p className="text-sm font-semibold">Show floating banner on website</p>
              <p className="text-xs text-muted-foreground">Toggle off anytime to hide it globally for all visitors.</p>
            </div>
            <Switch
              checked={current.enabled}
              onCheckedChange={(checked) => setDraft({ ...current, enabled: checked })}
            />
          </div>

          {/* 1-click populate from Upcoming Departures */}
          {departures && departures.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
                Quick-fill from Upcoming Stranger Trips
              </p>
              <div className="flex flex-wrap gap-2">
                {departures.map((d) => {
                  const left = Math.max(0, d.seatsTotal - d.seatsBooked - d.websiteSeats);
                  return (
                    <Button
                      key={d.id}
                      type="button"
                      size="sm"
                      variant={current.departureId === d.id ? "default" : "outline"}
                      onClick={() => fillFromDeparture(d)}
                    >
                      <Sparkles className="size-3.5" />
                      {d.title || d.packageSlug} ({left}/{d.seatsTotal} left)
                    </Button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-xs font-bold">Headline *</span>
              <Input
                value={current.title}
                onChange={(e) => setDraft({ ...current, title: e.target.value })}
                placeholder="Manali Stranger Trip — Only 10 seats left!"
              />
            </label>
            <label className="space-y-1.5 sm:col-span-2">
              <span className="text-xs font-bold">Short description *</span>
              <Textarea
                rows={2}
                value={current.description}
                onChange={(e) => setDraft({ ...current, description: e.target.value })}
                placeholder="4N/5D snow adventure from Delhi. Check trip rules and block your seats."
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-bold">Badge pill (optional)</span>
              <Input
                value={current.badge ?? ""}
                onChange={(e) => setDraft({ ...current, badge: e.target.value })}
                placeholder="10/30 seats left"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-bold">CTA button text</span>
              <Input
                value={current.ctaLabel}
                onChange={(e) => setDraft({ ...current, ctaLabel: e.target.value })}
                placeholder="View rules & join"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-bold">Destination link (path)</span>
              <Input
                value={current.href}
                onChange={(e) => setDraft({ ...current, href: e.target.value })}
                placeholder="/upcoming/dep-manali-stranger-2026"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-bold">Photo path</span>
              <select
                value={current.image}
                onChange={(e) => setDraft({ ...current, image: e.target.value })}
                className="h-9 w-full rounded-md border bg-background px-2.5 text-sm"
              >
                {packages.map((p) => (
                  <option key={p.slug} value={p.image}>{p.title} ({p.image})</option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <Button type="button" disabled={saving} onClick={() => save(true)}>
              <Send className="size-4" />
              {saving ? "Pushing…" : "Push Live to All Visitors"}
            </Button>
            <Button type="button" variant="outline" disabled={saving} onClick={() => save(false)}>
              Save Edits Only
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Live Preview matching Screenshot 1 */}
      <div className="space-y-3">
        <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">Live Bottom-Right Preview</p>
        <div className="relative overflow-hidden rounded-2xl border bg-muted/40 p-5">
          <div className="relative flex overflow-hidden rounded-2xl border border-border/80 bg-card text-card-foreground shadow-lg">
            <div className="relative w-[124px] shrink-0 bg-secondary">
              <Image
                src={current.image || "/media/manali.webp"}
                alt=""
                fill
                sizes="130px"
                className="object-cover"
              />
              {current.badge && (
                <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-ink/85 px-2 py-0.5 font-mono text-[0.55rem] font-extrabold text-sun uppercase">
                  <Sparkles className="size-2.5" /> {current.badge}
                </span>
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-between p-3.5">
              <div className="pr-5">
                <p className="text-sm leading-snug font-bold text-foreground">{current.title || "Banner title"}</p>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{current.description || "Short description"}</p>
              </div>
              <span className="absolute top-2.5 right-2.5 text-muted-foreground"><X className="size-3.5" /></span>
              <div className="mt-3 flex items-center gap-2">
                <span className="inline-flex h-8 items-center rounded-lg border bg-background px-3 text-xs font-semibold">Dismiss</span>
                <span className="inline-flex h-8 items-center rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground">
                  {current.ctaLabel || "View trip"}
                </span>
              </div>
            </div>
          </div>
          <p className="mt-3 text-[0.72rem] text-muted-foreground">
            Banner ID: <code className="font-mono">{current.id || "(generated on push)"}</code> · Status:{" "}
            <strong>{current.enabled ? "Active" : "Paused"}</strong>
          </p>
        </div>
      </div>
    </div>
  );
}
