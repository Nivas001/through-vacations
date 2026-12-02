import type { Metadata } from "next";
import { MessagesAdmin } from "@/components/admin/messages";
export const metadata: Metadata = { title: "Messages" };
export default function Page() {
  return <MessagesAdmin />;
}
