import type { Metadata } from "next";

export const metadata: Metadata = { title: { default: "Travel desk", template: "%s | Travel desk" }, robots: { index: false, follow: false } };

export default function AdminRoot({ children }: LayoutProps<"/admin">) {
  return children;
}
