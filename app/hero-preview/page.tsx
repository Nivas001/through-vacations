import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HeroPreview } from "./preview";

export const metadata: Metadata = {
  title: "Homepage hero previews",
  robots: { index: false, follow: false },
};

export default function PreviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <HeroPreview />;
}
