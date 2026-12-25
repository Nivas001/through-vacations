import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { LinkGone, QuotationPage } from "@/components/quotation/quotation-page";
import { openLink } from "@/lib/documents/links";
import { COMPANY } from "@/lib/site";
import { travelDb } from "@/lib/travel/db";
import { indiaDate } from "@/lib/travel/types";

// The same words for everyone: chat apps show them in a preview, where a name or a price would be seen by others.
const title = `Your travel quotation from ${COMPANY.brand}`;
const description = "Open it to see your plan, hotels and price.";
const image = { url: "/media/covers/travel.jpg", width: 1400, height: 1035, alt: "" };
export const metadata: Metadata = {
  title: { absolute: title }, description, referrer: "no-referrer", robots: { index: false, follow: false, nocache: true }, alternates: {},
  openGraph: { title, description, images: [image] }, twitter: { card: "summary_large_image", title, description, images: [image] },
};

export default function Page({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<main role="status" className="grid min-h-dvh place-items-center bg-[#F5F6FA] p-6 text-base text-[#0B1739]">Opening your quotation…</main>}>
      <Quotation params={params} />
    </Suspense>
  );
}

async function Quotation({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const link = await openLink(await travelDb(), token, indiaDate());
  return link ? <QuotationPage token={token} shared={link.shared} /> : <LinkGone />;
}
