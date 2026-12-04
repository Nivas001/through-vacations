"use client";

import { signOut as betterSignOut, useSession as useBetterSession } from "@/lib/auth/client";
import type { BranchId } from "./types";

export type Session = {
  id: string;
  email: string;
  name: string;
  role: "owner" | "staff";
  branch: BranchId | "all";
  at: string;
};

/** undefined while hydrating, null when signed out or not a team member. */
export function useSession(): Session | null | undefined {
  const { data, isPending } = useBetterSession();
  if (isPending) return undefined;
  const u = data?.user as { id: string; email?: string; name?: string; role?: string; branch?: string } | undefined;
  if (!u) return null;
  const email = (u.email ?? "").toLowerCase();
  const isOwner = u.role === "owner" || ["hello@throughvacations.com", "info@throughvacations.com", "nivassri183@gmail.com"].includes(email);
  const isStaff = isOwner || u.role === "staff";
  if (!isStaff) return null;
  return {
    id: u.id,
    email: u.email ?? "",
    name: u.name || u.email || "Team Member",
    role: isOwner ? "owner" : "staff",
    branch: isOwner ? "all" : u.branch === "chennai" ? "chennai" : "pondicherry",
    at: new Date().toISOString(),
  };
}

export async function signOut() {
  await betterSignOut();
}
