"use client";

import { useSession } from "@/lib/auth/client";
import { useState } from "react";
import { MessageCircle, Phone } from "lucide-react";

import { LinkButton } from "@/components/brand/link-button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { tel, whatsappLink } from "@/lib/site";
import { ChatPanel } from "./chat-panel";

export function TravelChat() {
  const { data, isPending } = useSession();
  const userId = data?.user?.id;
  const isLoaded = !isPending;
  const isSignedIn = Boolean(userId);
  const [signIn, setSignIn] = useState("/sign-in?redirect_url=%2Fmy-trip");
  function onOpen(open: boolean) {
    if (open) setSignIn(`/sign-in?redirect_url=${encodeURIComponent(location.pathname + location.search)}`);
  }
  return (
    <div className="fixed right-4 bottom-24 z-40 flex flex-col items-end gap-2 lg:right-6 lg:bottom-6 print:hidden max-lg:[body:has([data-hide-fab])_&]:bottom-36">
      <a href={tel()} aria-label="Call Through Vacations" className="grid size-11 place-items-center rounded-full bg-card text-brand shadow-lg ring-1 ring-border sm:hidden"><Phone className="size-5" /></a>
      <Dialog onOpenChange={onOpen}>
        <DialogTrigger className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground shadow-lg transition hover:bg-primary/90">
          <MessageCircle className="size-5" /> Chat with us
        </DialogTrigger>
        <DialogContent className="max-h-[95dvh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Chat with Through Vacations</DialogTitle>
            <DialogDescription>Send a message to our travel team. Your conversation stays here so you can return for replies.</DialogDescription>
          </DialogHeader>
          {!isLoaded ? <p role="status">Loading chat…</p> : isSignedIn ? <ChatPanel key={userId} /> : (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Sign in to send a message and see the team’s replies.</p>
              <div className="flex flex-wrap items-center gap-4">
                <LinkButton href={signIn}>Sign in to chat</LinkButton>
                <a href={whatsappLink()} target="_blank" rel="noreferrer" className="text-sm font-bold text-brand underline">WhatsApp</a>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
