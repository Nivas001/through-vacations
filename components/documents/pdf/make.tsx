"use client";

import type { TourQuotation } from "@/lib/documents/contents";

/** PDFs can't hold WebP, which is how photos are stored, so each one is redrawn as a JPG at the size it is printed. */
async function asJpeg(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const bitmap = await createImageBitmap(await response.blob());
    const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return canvas.toDataURL("image/jpeg", 0.82);
  } catch {
    return null;
  }
}

let fontsReady = false;

export async function makeTourPdf(contents: TourQuotation): Promise<Blob> {
  // The PDF tools are large, so they load only when a PDF is made.
  const [{ pdf }, { registerFonts }, { TourQuotationPdf }] = await Promise.all([import("@react-pdf/renderer"), import("./kit"), import("./tour-quotation")]);
  if (!fontsReady) registerFonts(window.location.origin);
  fontsReady = true;

  const urls = [...new Set(contents.options.flatMap((option) => option.stays.flatMap((stay) => stay.photos ?? [])))];
  const photos = new Map(await Promise.all(urls.map(async (url) => [url, await asJpeg(url)] as const)));
  const qr = contents.bank?.qr?.startsWith("upi:") ? await (await import("qrcode")).default.toDataURL(contents.bank.qr, { margin: 1, width: 400 }) : contents.bank?.qr;
  const ready: TourQuotation = {
    ...contents,
    bank: contents.bank && { ...contents.bank, qr },
    options: contents.options.map((option) => ({
      ...option,
      stays: option.stays.map((stay) => ({ ...stay, photos: stay.photos?.flatMap((url) => photos.get(url) ?? []) })),
    })),
  };
  return pdf(<TourQuotationPdf q={ready} media={`${window.location.origin}/media`} />).toBlob();
}

export const pdfName = ({ thvId, title }: Pick<TourQuotation, "thvId" | "title">) =>
  `${["Through Vacations", thvId, title].filter(Boolean).join(" ").replace(/[^\p{L}\p{N} ._-]/gu, "").slice(0, 100)}.pdf`;

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
