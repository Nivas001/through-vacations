import type { Metadata } from "next";
import { getPackage, getPackages } from "@/lib/data/packages";
import { PackageView } from "@/components/packages/package-view";

/** Reads the URL, so navigation may wait on the server; opt out of instant-navigation validation. */
export const instant = false;

export async function generateStaticParams() {
  return (await getPackages()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/packages/[slug]">): Promise<Metadata> {
  const pkg = await getPackage((await params).slug);
  return pkg ? { title: `${pkg.destination}: ${pkg.tagline}`, description: pkg.summary } : { title: "Holiday" };
}

/** Holidays added from the travel desk have no static page yet; the view finds them in the browser store. */
export default async function PackagePage({ params }: PageProps<"/packages/[slug]">) {
  const { slug } = await params;
  return <PackageView slug={slug} initial={await getPackage(slug)} />;
}
