"use client";

import { signOut as betterSignOut, useSession as useBetterSession } from "@/lib/auth/client";
import { isAdminEmail } from "@/lib/phone";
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
  const isOwner = isAdminEmail(u.email);
  if (!isOwner) return null;
  return {
    id: u.id,
    email: u.email ?? "",
    name: u.name || u.email || "Admin",
    role: "owner",
    branch: "all",
    at: new Date().toISOString(),
  };
}

export async function signOut() {
  await betterSignOut();
}
