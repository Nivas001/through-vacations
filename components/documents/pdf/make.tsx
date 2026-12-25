"use client";

import { whatsappNumberIn } from "@/lib/documents/contact";
import { isCoverName, type Cover } from "@/lib/documents/cover";
import type { ActivityQuotation, ActivityVoucher, BankDetails, DocumentCompany, HotelQuotation, HotelVoucher, InternalSheet, TicketQuotation, TicketVoucher, TourQuotation, TransportQuotation, TransportVoucher } from "@/lib/documents/contents";

/** PDFs can't hold WebP, which is how photos are stored, so each one is redrawn as a JPG at the size it is printed. */
async function asJpeg(url: string, size = 900): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const bitmap = await createImageBitmap(await response.blob());
    const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height));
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
/** A cover photo the team added. When it can't be read, the destination's own photo is used. */
const readyCover = async (cover?: Cover) => (cover && !isCoverName(cover) ? (await asJpeg(cover, 1400)) ?? undefined : cover);
/** Four blocks of blank space around a code, as the QR standard asks, or some phones can't read it. */
const QUIET = 4;
const withQr = async (bank?: BankDetails) =>
  bank && { ...bank, qr: bank.qr?.startsWith("upi:") ? await (await import("qrcode")).default.toDataURL(bank.qr, { margin: QUIET, width: 480 }) : bank.qr };

/** Kept short, because every extra letter makes the code finer and harder to scan.
 * Opens a WhatsApp chat with the consultant, or the office when their number can't be used. */
const chatCode = async ({ consultant, company, thvId }: Pick<TourQuotation, "consultant" | "company" | "thvId">) => {
  const number = whatsappNumberIn(consultant.phone) || whatsappNumberIn(company.phone);
  return number ? (await import("qrcode")).default.toDataURL(`https://wa.me/${number}?text=${encodeURIComponent(`Quotation ${thvId}`)}`, { margin: QUIET, width: 480, color: { dark: "#0B1739" } }) : undefined;
};

export async function makeTourPdf(contents: TourQuotation): Promise<Blob> {
  const [pdf, { TourQuotationPdf }] = await Promise.all([tools(), import("./tour-quotation")]);
  const options = await Promise.all(contents.options.map(async (option) => ({ ...option, stays: await Promise.all(option.stays.map(async (stay) => ({ ...stay, photos: await ready(stay.photos) }))) })));
  return pdf(<TourQuotationPdf chatQr={await chatCode(contents)} q={{ ...contents, cover: await readyCover(contents.cover), options, bank: await withQr(contents.bank) }} media={media()} />).toBlob();
}

export async function makeHotelQuotationPdf(contents: HotelQuotation): Promise<Blob> {
  const [pdf, { HotelQuotationPdf }] = await Promise.all([tools(), import("./hotel-quotation")]);
  return pdf(<HotelQuotationPdf chatQr={await chatCode(contents)} q={{ ...contents, cover: await readyCover(contents.cover), hotel: { ...contents.hotel, photos: await ready(contents.hotel.photos) }, bank: await withQr(contents.bank) }} media={media()} />).toBlob();
}

export async function makeHotelVoucherPdf(contents: HotelVoucher): Promise<Blob> {
  const [pdf, { HotelVoucherPdf }] = await Promise.all([tools(), import("./hotel-voucher")]);
  return pdf(<HotelVoucherPdf v={{ ...contents, hotel: { ...contents.hotel, photos: await ready(contents.hotel.photos) } }} media={media()} />).toBlob();
}

export async function makeTransportQuotationPdf(contents: TransportQuotation): Promise<Blob> {
  const [pdf, { TransportQuotationPdf }] = await Promise.all([tools(), import("./transport-quotation")]);
  return pdf(<TransportQuotationPdf chatQr={await chatCode(contents)} q={{ ...contents, cover: await readyCover(contents.cover), bank: await withQr(contents.bank) }} media={media()} />).toBlob();
}

export async function makeTransportVoucherPdf(contents: TransportVoucher): Promise<Blob> {
  const [pdf, { TransportVoucherPdf }] = await Promise.all([tools(), import("./transport-voucher")]);
  return pdf(<TransportVoucherPdf v={contents} media={media()} />).toBlob();
}

export async function makeActivityQuotationPdf(contents: ActivityQuotation): Promise<Blob> {
  const [pdf, { ActivityQuotationPdf }] = await Promise.all([tools(), import("./activity-quotation")]);
  const activities = await Promise.all(contents.activities.map(async (a) => ({ ...a, photos: await ready(a.photos) })));
  return pdf(<ActivityQuotationPdf chatQr={await chatCode(contents)} q={{ ...contents, activities, cover: await readyCover(contents.cover), bank: await withQr(contents.bank) }} media={media()} />).toBlob();
}

export async function makeActivityVoucherPdf(contents: ActivityVoucher): Promise<Blob> {
  const [pdf, { ActivityVoucherPdf }] = await Promise.all([tools(), import("./activity-voucher")]);
  return pdf(<ActivityVoucherPdf v={{ ...contents, activity: { ...contents.activity, photos: await ready(contents.activity.photos) } }} media={media()} />).toBlob();
}

export async function makeTicketQuotationPdf(contents: TicketQuotation): Promise<Blob> {
  const [pdf, { TicketQuotationPdf }] = await Promise.all([tools(), import("./ticket-quotation")]);
  return pdf(<TicketQuotationPdf chatQr={await chatCode(contents)} q={{ ...contents, cover: await readyCover(contents.cover), bank: await withQr(contents.bank) }} media={media()} />).toBlob();
}

export async function makeTicketVoucherPdf(contents: TicketVoucher): Promise<Blob> {
  const [pdf, { TicketVoucherPdf }] = await Promise.all([tools(), import("./ticket-voucher")]);
  return pdf(<TicketVoucherPdf v={contents} media={media()} />).toBlob();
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
