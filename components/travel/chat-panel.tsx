"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { postTravel } from "@/lib/travel/client";
import type { ChatMessage } from "@/lib/travel/types";
import { cn } from "@/lib/utils";
import { useTravelFeed } from "./use-travel-feed";

export function ChatPanel({ travelerId }: { travelerId?: string }) {
  const resource = travelerId ? `reply?traveler=${encodeURIComponent(travelerId)}` : "chat";
  const { data, setData, error, refresh } = useTravelFeed<ChatMessage[]>(resource, 6000);
  const [body, setBody] = useState("");
  const [sendError, setSendError] = useState("");
  const [sending, setSending] = useState(false);
  const pending = useRef<{ id: string; body: string } | null>(null);
  const scrollArea = useRef<HTMLDivElement>(null);
  const sender = travelerId ? "team" : "traveler";
  const lastMessage = data?.at(-1)?.id;

  useEffect(() => {
    const area = scrollArea.current;
    if (area) area.scrollTop = area.scrollHeight;
  }, [lastMessage]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const clean = body.trim();
    if (!clean || sending) return;
    if (pending.current?.body !== clean) pending.current = { id: crypto.randomUUID(), body: clean };
    setSending(true);
    setSendError("");
    try {
      const messages = await postTravel<ChatMessage[]>(travelerId ? "reply" : "chat", { ...pending.current, ...(travelerId && { travelerId }) });
      setData(messages);
      setBody("");
      pending.current = null;
      refresh();
    } catch (cause) {
      setSendError(cause instanceof Error ? cause.message : "Couldn’t send your message. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-w-0">
      <div ref={scrollArea} role="log" aria-label="Conversation" aria-live="polite" tabIndex={0}
        className="flex h-[min(38dvh,22rem)] min-h-36 flex-col gap-3 overflow-y-auto overscroll-contain rounded-2xl border bg-muted/40 p-3">
        {!data && !error && <p className="text-sm text-muted-foreground">Loading conversation…</p>}
        {data?.length === 0 && <p className="m-auto max-w-xs text-center text-sm text-muted-foreground">Ask about a tour, a booking, or a trip you’d like us to plan.</p>}
        {data?.map((message) => (
          <div key={message.id} className={cn("max-w-[88%] rounded-2xl px-3 py-2 text-sm", message.sender === sender ? "self-end bg-primary text-primary-foreground" : "self-start border bg-card")}>
            <p className="text-xs font-bold">{message.sender === sender ? "You" : travelerId ? "Traveler" : "Through Vacations"}</p>
            <p className="mt-1 whitespace-pre-wrap break-words">{message.body}</p>
            <time className="mt-1 block text-xs" dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>
          </div>
        ))}
      </div>
      {(error || sendError) && <p role="alert" className="mt-2 text-sm text-destructive">{sendError || error} {error && <button onClick={refresh} type="button" className="underline">Retry</button>}</p>}
      <form className="mt-3 grid gap-2" onSubmit={submit}>
        <label htmlFor={travelerId ? "team-chat-body" : "traveler-chat-body"} className="text-sm font-bold">Your message</label>
        <Textarea id={travelerId ? "team-chat-body" : "traveler-chat-body"} value={body} onChange={(event) => setBody(event.target.value)} maxLength={2000} rows={2} disabled={sending} />
        <Button type="submit" className="justify-self-end" disabled={!body.trim() || sending || !data}><Send /> {sending ? "Sending…" : "Send message"}</Button>
      </form>
    </div>
  );
}
