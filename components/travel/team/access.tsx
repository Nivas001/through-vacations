"use client";

import { createContext, useContext } from "react";
import type { Permission, TeamMember } from "@/lib/auth/permissions";

const NOBODY: TeamMember = { email: "", name: "", role: "staff", can: [] };
const Access = createContext<TeamMember>(NOBODY);

/** Who is using the admin. Hiding a button is a courtesy; the server refuses what a person may not do. */
export const AccessProvider = Access.Provider;
export const useMember = () => useContext(Access);
export function useCan(): (permission: Permission) => boolean {
  const { can } = useContext(Access);
  return (permission) => can.includes(permission);
}
