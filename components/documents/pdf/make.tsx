"use client";

import type { BankDetails, DocumentCompany, HotelQuotation, HotelVoucher, InternalSheet, TourQuotation } from "@/lib/documents/contents";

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

/** The PDF tools are large, so they load only when a PDF is made. */
async function tools() {
  const [{ pdf }, { registerFonts }] = await Promise.all([import("@react-pdf/renderer"), import("./kit")]);
  if (!fontsReady) registerFonts(window.location.origin);
  fontsReady = true;
  return pdf;
}
const media = () => `${window.location.origin}/media`;
const ready = async (photos?: string[]) => (await Promise.all((photos ?? []).map(asJpeg))).filter((photo) => photo !== null);
const withQr = async (bank?: BankDetails) =>
  bank && { ...bank, qr: bank.qr?.startsWith("upi:") ? await (await import("qrcode")).default.toDataURL(bank.qr, { margin: 1, width: 400 }) : bank.qr };

export async function makeTourPdf(contents: TourQuotation): Promise<Blob> {
  const [pdf, { TourQuotationPdf }] = await Promise.all([tools(), import("./tour-quotation")]);
  const options = await Promise.all(contents.options.map(async (option) => ({ ...option, stays: await Promise.all(option.stays.map(async (stay) => ({ ...stay, photos: await ready(stay.photos) }))) })));
  return pdf(<TourQuotationPdf q={{ ...contents, options, bank: await withQr(contents.bank) }} media={media()} />).toBlob();
}

export async function makeHotelQuotationPdf(contents: HotelQuotation): Promise<Blob> {
  const [pdf, { HotelQuotationPdf }] = await Promise.all([tools(), import("./hotel-quotation")]);
  return pdf(<HotelQuotationPdf q={{ ...contents, hotel: { ...contents.hotel, photos: await ready(contents.hotel.photos) }, bank: await withQr(contents.bank) }} media={media()} />).toBlob();
}

export async function makeHotelVoucherPdf(contents: HotelVoucher): Promise<Blob> {
  const [pdf, { HotelVoucherPdf }] = await Promise.all([tools(), import("./hotel-voucher")]);
  return pdf(<HotelVoucherPdf v={{ ...contents, hotel: { ...contents.hotel, photos: await ready(contents.hotel.photos) } }} media={media()} />).toBlob();
}

export async function makeInternalPdf(sheet: InternalSheet, company: DocumentCompany): Promise<Blob> {
  const [pdf, { InternalCopyPdf }] = await Promise.all([tools(), import("./internal-copy")]);
  return pdf(<InternalCopyPdf sheet={sheet} company={company} />).toBlob();
}

export const pdfName = (...parts: string[]) => `${parts.filter(Boolean).join(" ").replace(/[^\p{L}\p{N} ._-]/gu, "").slice(0, 100)}.pdf`;

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
