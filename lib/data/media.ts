"use client";
// Photo uploads for the travel desk. A photo is resized in the browser, stored by /api/media and
// referred to everywhere by the short address it returns.
import { packages as catalogue } from "../mock/packages";

/** Every photo that ships with the site, for the library picker. */
export const mediaLibrary: string[] = [...new Set(catalogue.flatMap((p) => [p.image, ...p.gallery]))];

export type UploadedPhoto = { id: string; url: string; filename: string };

const MAX_SIDE = 1920;
const TARGET_BYTES = 900_000;

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** WebP where the browser can encode it, JPEG otherwise; steps down until the photo is light enough. */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("This photo can't be read. Please use a JPG, PNG or WebP file.");
  });
  try {
    for (const [side, quality] of [[MAX_SIDE, 0.82], [MAX_SIDE, 0.7], [1440, 0.7], [1080, 0.65]]) {
      const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d")!;
      let blob: Blob | null = null;
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      blob = await toBlob(canvas, "image/webp", quality);
      if (blob?.type !== "image/webp") {
        // JPEG has no transparency: put the photo on white first.
        context.globalCompositeOperation = "destination-over";
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        blob = await toBlob(canvas, "image/jpeg", quality);
      }
      if (blob && blob.size <= TARGET_BYTES) return blob;
    }
  } finally {
    bitmap.close();
  }
  throw new Error("This photo is too detailed to store. Please choose a smaller one.");
}

const readError = async (response: Response, fallback: string) =>
  ((await response.json().catch(() => null)) as { error?: string } | null)?.error ?? fallback;

/** Stores a photo and returns its address on this site. */
export async function uploadImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("That file is not a photo.");
  if (file.size > 25 * 1024 * 1024) throw new Error("Please choose a photo under 25 MB.");
  const photo = await compress(file);
  const body = new FormData();
  body.append("file", photo, file.name.replace(/\.[^.]+$/, "") + (photo.type === "image/webp" ? ".webp" : ".jpg"));
  const response = await fetch("/api/media", { method: "POST", body });
  if (!response.ok) throw new Error(await readError(response, "The photo could not be uploaded. Please try again."));
  return ((await response.json()) as { url: string }).url;
}

export async function listUploads(): Promise<UploadedPhoto[]> {
  const response = await fetch("/api/media", { cache: "no-store" });
  if (!response.ok) throw new Error(await readError(response, "Your uploaded photos could not be loaded."));
  return ((await response.json()) as { items: UploadedPhoto[] }).items;
}

export async function deleteUpload(id: string): Promise<void> {
  const response = await fetch(`/api/media?id=${encodeURIComponent(id)}`, { method: "DELETE" });
  if (!response.ok) throw new Error(await readError(response, "That photo could not be removed."));
}
