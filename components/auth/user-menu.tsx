"use client";

import { useState } from "react";
import { useSession } from "@/lib/auth/client";
import { AccountDrawer } from "@/components/auth/account-drawer";
import { UserAvatar } from "@/components/profile/avatar-picker";
import { cn } from "@/lib/utils";

/** Compact avatar trigger that opens the slide-over Account Drawer. */
export function UserMenu({ over = false }: { over?: boolean }) {
  const { data } = useSession();
  const [open, setOpen] = useState(false);
  const user = data?.user;
  if (!user) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open account drawer"
        aria-expanded={open}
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
      </button>
      <AccountDrawer open={open} onOpenChange={setOpen} />
    </>
  );
}
