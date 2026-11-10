"use client";
// Photo uploads for the travel desk. Until storage is connected, a photo is resized in the browser and kept
// as a compact data URL next to the record. Swap this body for a storage upload (e.g. Supabase Storage)
// that returns a public URL; every caller already treats the result as an image src.
import { packages as catalogue } from "../mock/packages";

/** Every photo that ships with the site, for the library picker. */
export const mediaLibrary: string[] = [...new Set(catalogue.flatMap((p) => [p.image, ...p.gallery]))];

const MAX_SIDE = 1600;

export async function uploadImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("That file is not an image.");
  if (file.size > 15 * 1024 * 1024) throw new Error("Please choose a photo under 15 MB.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // WebP keeps photos small enough for the browser store; JPEG where WebP encoding isn't supported.
  const webp = canvas.toDataURL("image/webp", 0.78);
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.8);
}

/** Uploaded photos are data URLs; they skip the image optimiser. */
export const isUploaded = (src: string) => src.startsWith("data:") || src.startsWith("blob:");
