"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, Ticket } from "lucide-react";
import { signOut, useSession } from "@/lib/auth/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export function UserMenu({ over = false }: { over?: boolean }) {
  const { data } = useSession();
  const router = useRouter();
  const user = data?.user;
  if (!user) return null;

  const initial = (user.name || user.email || "T").slice(0, 1).toUpperCase();
  const role = (user as { role?: string }).role;
  const isTeam = role === "owner" || role === "staff" || ["hello@throughvacations.com", "nivassri183@gmail.com"].includes((user.email ?? "").toLowerCase());

  async function handleSignOut() {
    await signOut();
    router.refresh();
    router.push("/");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold transition",
          over ? "bg-white text-[#071b59] hover:bg-white/90" : "bg-primary text-primary-foreground hover:brightness-110",
        )}
      >
        {initial}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <span className="block truncate text-sm font-semibold text-foreground">{user.name}</span>
            <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/profile" />}><Ticket /> My profile &amp; trips</DropdownMenuItem>
        {isTeam && <DropdownMenuItem render={<Link href="/admin/website" />}><LayoutDashboard /> Travel desk</DropdownMenuItem>}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleSignOut}><LogOut /> Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
