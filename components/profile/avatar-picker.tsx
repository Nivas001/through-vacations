"use client";

import { useRef, useState } from "react";
import { Camera, Check, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function svgDataUri(svg: string) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export const AVATAR_PRESETS: { id: string; label: string; src: string }[] = [
  {
    id: "peaks",
    label: "Mountain Dawn",
    src: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e4be6"/><stop offset="100%" stop-color="#0a1a7a"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><circle cx="84" cy="34" r="14" fill="#ffd23f"/><path d="M8 96 L46 42 L74 80 L90 58 L114 96 Z" fill="#ffffff" fill-opacity="0.92"/><path d="M46 42 L56 56 L46 53 L36 58 Z" fill="#c7d4ff"/></svg>`),
  },
  {
    id: "island",
    label: "Island Lagoon",
    src: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#1e4be6"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><circle cx="34" cy="34" r="14" fill="#ffd23f"/><path d="M0 84 Q30 74 60 84 T120 84 V120 H0 Z" fill="#0f2573"/><path d="M62 82 C62 66 78 60 96 76 C84 82 70 84 62 82 Z" fill="#ffd23f"/></svg>`),
  },
  {
    id: "compass",
    label: "Compass Rose",
    src: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#101d37"/><circle cx="60" cy="60" r="38" fill="none" stroke="#ffd23f" stroke-width="4"/><polygon points="60,26 70,60 60,54 50,60" fill="#ffd23f"/><polygon points="60,94 70,60 60,66 50,60" fill="#bad1ff"/></svg>`),
  },
  {
    id: "sunset",
    label: "Coral Sunset",
    src: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f43f5e"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><circle cx="60" cy="64" r="22" fill="#fff3c2"/><path d="M0 78 H120 V120 H0 Z" fill="#18102b" fill-opacity="0.72"/><rect x="34" y="88" width="52" height="4" rx="2" fill="#ffd23f"/><rect x="44" y="98" width="32" height="4" rx="2" fill="#ffd23f" fill-opacity="0.7"/></svg>`),
  },
  {
    id: "forest",
    label: "Misty Hills",
    src: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#10b981"/><stop offset="100%" stop-color="#064e3b"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><circle cx="88" cy="30" r="12" fill="#ffd23f"/><path d="M0 92 Q35 58 72 86 T120 80 V120 H0 Z" fill="#042f2e"/><path d="M26 88 L42 52 L58 88 Z" fill="#a7f3d0"/></svg>`),
  },
  {
    id: "flight",
    label: "Boarding Pass",
    src: svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#1e4be6"/><path d="M18 86 Q60 22 102 44" fill="none" stroke="#ffd23f" stroke-width="4" stroke-dasharray="6 6"/><circle cx="18" cy="86" r="5" fill="#ffffff"/><path d="M74 36 L98 40 L84 54 L82 44 Z" fill="#ffd23f"/></svg>`),
  },
];

/** Displays user's avatar image with automatic fallback to initial monogram. */
export function UserAvatar({
  src,
  name,
  className,
  textClassName,
}: {
  src?: string | null;
  name?: string | null;
  className?: string;
  textClassName?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const initial = (name?.trim() || "T").slice(0, 1).toUpperCase();
  const showImg = Boolean(src && src !== failedSrc);

  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center overflow-hidden bg-primary font-display font-extrabold text-primary-foreground",
        className,
      )}
    >
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src!}
          alt={name || "Profile avatar"}
          className="size-full object-cover"
          onError={() => setFailedSrc(src ?? null)}
        />
      ) : (
        <span className={textClassName}>{initial}</span>
      )}
    </span>
  );
}

async function compressAvatarFile(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");

  const minSide = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - minSide) / 2;
  const sy = (bitmap.height - minSide) / 2;
  ctx.drawImage(bitmap, sx, sy, minSide, minSide, 0, 0, size, size);
  bitmap.close();

  const webp = canvas.toDataURL("image/webp", 0.82);
  if (webp.startsWith("data:image/webp")) return webp;
  return canvas.toDataURL("image/jpeg", 0.82);
}

/** Interactive avatar uploader & preset selector for Profile → Account. */
export function AvatarPicker({
  value,
  name,
  onChange,
}: {
  value: string;
  name: string;
  onChange: (nextImage: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);

  async function onFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) {
      setError("Please select a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Please choose an image smaller than 5 MB.");
      return;
    }
    setProcessing(true);
    try {
      const dataUrl = await compressAvatarFile(file);
      onChange(dataUrl);
    } catch {
      setError("Could not process that image. Please try another photo.");
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="space-y-4 rounded-2xl border bg-background/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative">
          <UserAvatar src={value} name={name} className="size-16 rounded-2xl border" textClassName="text-2xl" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            aria-label="Upload profile photo"
            className="absolute -right-1.5 -bottom-1.5 grid size-7 place-items-center rounded-full border-2 border-card bg-sun text-sun-foreground shadow-sm transition hover:scale-105"
          >
            <Camera className="size-3.5" />
          </button>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="text-xs font-bold tracking-wider text-muted-foreground uppercase">Profile avatar</p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={processing}
              onClick={() => fileRef.current?.click()}
              className="h-8 rounded-full text-xs font-bold"
            >
              <Upload className="size-3.5" /> {processing ? "Processing…" : "Upload photo"}
            </Button>
            {value && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => onChange("")}
                className="h-8 rounded-full text-xs font-semibold text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-3.5" /> Remove
              </Button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={onFileSelected}
            className="hidden"
          />
        </div>
      </div>

      <div>
        <p className="mb-2 text-[0.7rem] font-bold tracking-wider text-muted-foreground uppercase">Or pick a travel avatar</p>
        <div className="grid grid-cols-6 gap-2 sm:max-w-xs">
          {AVATAR_PRESETS.map((preset) => {
            const selected = value === preset.src;
            return (
              <button
                key={preset.id}
                type="button"
                title={preset.label}
                aria-label={`Choose ${preset.label} avatar`}
                aria-pressed={selected}
                onClick={() => onChange(preset.src)}
                className={cn(
                  "relative aspect-square overflow-hidden rounded-xl border-2 transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                  selected ? "border-primary ring-2 ring-primary/30" : "border-transparent",
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={preset.src} alt={preset.label} className="size-full object-cover" />
                {selected && (
                  <span className="absolute inset-0 grid place-items-center bg-black/30 text-white">
                    <Check className="size-4" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {error && <p role="alert" className="text-xs font-semibold text-destructive">{error}</p>}
    </div>
  );
}
