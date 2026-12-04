"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, Ticket } from "lucide-react";
import { signOut, useSession } from "@/lib/auth/client";
import { UserAvatar } from "@/components/profile/avatar-picker";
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

  const role = (user as { role?: string }).role;
  const isTeam = role === "owner" || role === "staff" || ["hello@throughvacations.com", "info@throughvacations.com", "nivassri183@gmail.com"].includes((user.email ?? "").toLowerCase());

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
          "grid size-9 shrink-0 place-items-center overflow-hidden rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sun",
          over ? "ring-2 ring-white/80 hover:ring-sun" : "ring-2 ring-primary/25 hover:ring-primary",
        )}
      >
        <UserAvatar
          src={user.image}
          name={user.name || user.email}
          className={cn(
            "size-9 rounded-full",
            over ? "bg-white text-[#071b59]" : "bg-primary text-primary-foreground",
          )}
          textClassName="text-sm"
        />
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
