"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Eye, EyeOff, Palette, Save, Snowflake, Sparkles, TreePine } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { FormSkeleton } from "@/components/ui/loading-skeletons";
import { postTravel } from "@/lib/travel/client";
import {
  DEFAULT_PUBLIC_THEME_CONFIG,
  type PublicThemeConfig,
} from "@/lib/travel/types";
import {
  PALETTE_STORAGE_KEY,
  THEME_CONFIG_EVENT,
  THEME_DEFAULT_CACHE_KEY,
} from "@/components/layout/public-theme-provider";
import { Land, RiseTitle, StatusDot } from "./corbel/primitives";
import { useTravelFeed } from "./use-travel-feed";

export function ThemeControlDesk({ embedded = false }: { embedded?: boolean }) {
  const { data, error, refresh } = useTravelFeed<{
    key: string;
    data: PublicThemeConfig | null;
  }>("cms?key=theme");

  const [draft, setDraft] = useState<PublicThemeConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [localBrowserChoice, setLocalBrowserChoice] = useState<"auto" | "christmas" | "royal">(() => {
    if (typeof window === "undefined") return "auto";
    try {
      const saved = window.localStorage.getItem(PALETTE_STORAGE_KEY);
      if (saved === "christmas" || saved === "royal") return saved;
    } catch {
      // ignore
    }
    return "auto";
  });

  const v: PublicThemeConfig = {
    ...DEFAULT_PUBLIC_THEME_CONFIG,
    ...(data?.data ?? {}),
    ...(draft ?? {}),
  };

  async function saveConfig(next: PublicThemeConfig) {
    setSaving(true);
    try {
      const payload: PublicThemeConfig = {
        ...next,
        christmasDefaultForPublic: next.christmasEnabledForPublic
          ? next.christmasDefaultForPublic
          : false,
        updatedAt: new Date().toISOString(),
      };
      await postTravel("cms", { key: "theme", data: payload });
      setDraft(payload);
      try {
        window.localStorage.setItem(
          THEME_DEFAULT_CACHE_KEY,
          payload.christmasEnabledForPublic && payload.christmasDefaultForPublic
            ? "christmas"
            : "royal",
        );
        window.dispatchEvent(new Event(THEME_CONFIG_EVENT));
      } catch {
        // ignore
      }
      toast.success("Public website theme settings saved to Cloudflare D1");
      refresh();
    } catch {
      toast.error("Failed to save theme settings.");
    } finally {
      setSaving(false);
    }
  }

  function setBrowserPreview(choice: "auto" | "christmas" | "royal") {
    setLocalBrowserChoice(choice);
    try {
      if (choice === "auto") {
        window.localStorage.removeItem(PALETTE_STORAGE_KEY);
      } else {
        window.localStorage.setItem(PALETTE_STORAGE_KEY, choice);
      }
      window.dispatchEvent(new Event(THEME_CONFIG_EVENT));
      toast.success(
        choice === "auto"
          ? "This browser will follow the site default theme."
          : `This browser will preview the ${choice === "christmas" ? "Christmas Snow" : "Default"} theme on the public site.`,
      );
    } catch {
      toast.error("Could not update local browser preview preference.");
    }
  }

  if (!data) {
    if (error) {
      return (
        <div className="cb-pane p-6 text-sm">
          <p className="font-semibold text-destructive">Failed to load theme configuration: {error}</p>
          <Button type="button" variant="outline" size="sm" onClick={refresh} className="mt-3">
            Retry
          </Button>
        </div>
      );
    }
    return <FormSkeleton label="Loading public theme settings…" />;
  }

  const publicStatus = !v.christmasEnabledForPublic
    ? { status: "neutral" as const, text: "Hidden from public users (Default theme only)" }
    : v.christmasDefaultForPublic
      ? { status: "success" as const, text: "Live & set as Default for public users" }
      : { status: "warn" as const, text: "Visible in theme switcher (Default theme first)" };

  return (
    <section className="space-y-6">
      {!embedded && (
        <RiseTitle
          title="Public Website Themes"
          subtitle="Control whether the Christmas Winter Snow theme is visible to public visitors, whether it loads as their default, and toggle your own admin preview."
        />
      )}

      <div className="grid gap-5 lg:grid-cols-[1.35fr_0.9fr]">
        {/* Controls card */}
        <Land delay={0.04} className="cb-pane space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--cb-line)] pb-4">
            <div className="flex items-center gap-3">
              <div className="grid size-10 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                <Snowflake className="size-5" />
              </div>
              <div>
                <h3 className="font-display text-xl font-extrabold tracking-tight">
                  Christmas &amp; Winter Snow Theme
                </h3>
                <div className="mt-1">
                  <StatusDot status={publicStatus.status} label={publicStatus.text} />
                </div>
              </div>
            </div>

            <Link
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--cb-line)] bg-[var(--cb-glass-2)] px-3.5 text-xs font-semibold transition hover:bg-[var(--cb-glass-3)]"
            >
              Open public site
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void saveConfig(v);
            }}
            className="space-y-4"
          >
            {/* 1. Show to public toggle */}
            <div className="flex items-start justify-between gap-4 rounded-2xl border border-[var(--cb-line)] bg-[var(--cb-glass-2)] p-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold">
                  {v.christmasEnabledForPublic ? (
                    <Eye className="size-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <EyeOff className="size-4 text-muted-foreground" />
                  )}
                  <span>Show Christmas Theme to Public Users</span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--cb-ink-2)]">
                  When ON, public visitors can switch between <strong>Default</strong> and <strong>Christmas Snow</strong> in the website theme menu. When OFF, the Christmas theme is completely hidden for public users.
                </p>
              </div>
              <Switch
                checked={v.christmasEnabledForPublic}
                onCheckedChange={(checked) =>
                  setDraft({
                    ...v,
                    christmasEnabledForPublic: checked,
                    christmasDefaultForPublic: checked ? v.christmasDefaultForPublic : false,
                  })
                }
              />
            </div>

            {/* 2. Set as default for public toggle */}
            <div
              className={`flex items-start justify-between gap-4 rounded-2xl border border-[var(--cb-line)] bg-[var(--cb-glass-2)] p-4 transition ${
                !v.christmasEnabledForPublic ? "opacity-55" : ""
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <TreePine className="size-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Set Christmas Theme as Default for Public Users</span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--cb-ink-2)]">
                  When ON, visitors automatically land on the Christmas Snow theme by default (they can still switch back to Default anytime). When OFF, visitors land on the classic Royal Default theme first.
                </p>
              </div>
              <Switch
                disabled={!v.christmasEnabledForPublic}
                checked={v.christmasEnabledForPublic && v.christmasDefaultForPublic}
                onCheckedChange={(checked) =>
                  setDraft({ ...v, christmasDefaultForPublic: checked })
                }
              />
            </div>

            {/* 3. Admin personal preview toggle */}
            <div className="flex items-start justify-between gap-4 rounded-2xl border border-[var(--cb-line)] bg-[var(--cb-glass-2)] p-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <Sparkles className="size-4 text-amber-500" />
                  <span>Allow Admin Preview (Visible to Admins)</span>
                </div>
                <p className="text-xs leading-relaxed text-[var(--cb-ink-2)]">
                  When ON, signed-in admins can still see and toggle the Christmas Snow theme on the public website for themselves even while it is hidden from public visitors.
                </p>
              </div>
              <Switch
                checked={v.christmasAdminPreview}
                onCheckedChange={(checked) =>
                  setDraft({ ...v, christmasAdminPreview: checked })
                }
              />
            </div>

            {/* 4. Festive Event Label */}
            <div className="space-y-1.5 rounded-2xl border border-[var(--cb-line)] bg-[var(--cb-glass-2)] p-4">
              <label htmlFor="xmas-event-label" className="text-xs font-bold">
                Christmas Event Badge Label
              </label>
              <Input
                id="xmas-event-label"
                maxLength={80}
                placeholder="Winter & Christmas Edition"
                value={v.eventLabel}
                onChange={(e) => setDraft({ ...v, eventLabel: e.target.value })}
              />
              <p className="text-[0.7rem] text-[var(--cb-ink-2)]">
                Shown subtly in the bottom-left festive pill when the Christmas theme is active.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button type="submit" disabled={saving} className="rounded-full px-5">
                <Save className="size-4" />
                {saving ? "Saving…" : "Save Theme Settings to D1"}
              </Button>
            </div>
          </form>
        </Land>

        {/* Right column: Admin browser override + visual preview */}
        <div className="space-y-5">
          <Land delay={0.08} className="cb-pane space-y-4 p-6">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Palette className="size-4 text-primary" />
              <span>Your Browser Preview Mode</span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--cb-ink-2)]">
              Toggle how the public website appears in <strong>your own browser</strong> right now without changing what other visitors see.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "auto", label: "Site Default" },
                  { id: "christmas", label: "Christmas ❄" },
                  { id: "royal", label: "Default" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBrowserPreview(opt.id)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-bold transition ${
                    localBrowserChoice === opt.id
                      ? "border-primary bg-primary text-primary-foreground shadow-sm"
                      : "border-[var(--cb-line)] bg-[var(--cb-glass-2)] hover:bg-[var(--cb-glass-3)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </Land>

          {/* Festive preview card */}
          <Land delay={0.12} className="relative overflow-hidden rounded-[22px] border border-emerald-400/25 bg-gradient-to-br from-[#061829] via-[#0b2a34] to-[#04101f] p-6 text-white shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[0.68rem] font-bold text-emerald-200 ring-1 ring-emerald-300/30">
                <Snowflake className="size-3" />
                Christmas Snow Theme
              </span>
              <span className="font-mono text-[0.65rem] text-sky-200/70">DEC 2026</span>
            </div>

            <h4 className="font-display text-lg font-extrabold tracking-tight">
              Snow, Stars, Trees &amp; Antigravity Footer
            </h4>
            <ul className="mt-3 space-y-1.5 text-xs text-sky-100/80">
              <li>• Evergreen &amp; starlight-gold palette (Light &amp; Dark)</li>
              <li>• Subtle top fairy lights &amp; drifting snowfall across pages</li>
              <li>• Christmas trees, stars &amp; lights inside illustrations</li>
              <li>• Interactive antigravity pouring snow in the footer</li>
              <li>• Compact Winter &apos;26 holiday &amp; trending acknowledgment</li>
            </ul>

            <div className="mt-4 flex items-center gap-2 pt-3 border-t border-white/10">
              <span className="size-5 rounded-full bg-[#0e6b46] ring-2 ring-white/40" title="Alpine Evergreen" />
              <span className="size-5 rounded-full bg-[#f5b82e] ring-2 ring-white/40" title="Starlight Gold" />
              <span className="size-5 rounded-full bg-[#d62839] ring-2 ring-white/40" title="Berry Red" />
              <span className="size-5 rounded-full bg-[#8bd3ff] ring-2 ring-white/40" title="Frost Ice" />
              <span className="ml-auto text-[0.68rem] text-sky-100/65">
                {v.eventLabel || "Winter & Christmas Edition"}
              </span>
            </div>
          </Land>
        </div>
      </div>
    </section>
  );
}
