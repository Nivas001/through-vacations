"use client";

import { useSession } from "@/lib/auth/client";
import { ArrowRight, CalendarDays, Ticket } from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";
import { LinkButton } from "@/components/brand/link-button";
import { Button } from "@/components/ui/button";
import { requestStatusLabels, type TravelRequest } from "@/lib/travel/types";
import { useTravelFeed } from "./use-travel-feed";

type RenderTrip = (trip: TravelRequest, back: () => void) => ReactNode;

export function AccountTrips({ renderTrip }: { renderTrip: RenderTrip }) {
  const { data, isPending } = useSession();
  const userId = data?.user?.id;
  if (isPending) return <p role="status" className="p-6 text-muted-foreground">Loading your account…</p>;
  if (!userId) return (
    <section className="rounded-3xl border bg-card p-7 sm:p-10">
      <Ticket className="mb-3 size-7 text-brand" />
      <h2 className="text-3xl font-extrabold">Keep your trips in one place</h2>
      <p className="mt-2 text-muted-foreground">Sign in before booking or requesting a quote to see its status here from any device.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <LinkButton href="/sign-in?redirect_url=%2Fmy-trip">Sign in <ArrowRight /></LinkButton>
        <LinkButton href="/sign-up?redirect_url=%2Fmy-trip" variant="outline">Create an account</LinkButton>
      </div>
    </section>
  );
  return <AccountHistory key={userId} renderTrip={renderTrip} />;
}

function AccountHistory({ renderTrip }: { renderTrip: RenderTrip }) {
  const [page, setPage] = useState(0);
  return <AccountPage key={page} page={page} setPage={setPage} renderTrip={renderTrip} />;
}

function AccountPage({ page, setPage, renderTrip }: { page: number; setPage: (page: number) => void; renderTrip: RenderTrip }) {
  const { data, error, refresh } = useTravelFeed<{ requests: TravelRequest[]; hasMore: boolean }>(`account?offset=${page * 50}`);
  const [selected, setSelected] = useState<TravelRequest | null>(null);
  if (selected) return renderTrip(selected, () => setSelected(null));
  return (
    <section>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-3xl font-extrabold">Bookings and custom trips</h2>
        <div className="flex flex-wrap gap-2">
          <LinkButton href="/upcoming"><CalendarDays /> Upcoming tours</LinkButton>
          <LinkButton href="/plan" variant="outline">Request a custom trip</LinkButton>
        </div>
      </div>
      {error && <p role="alert" className="mb-4 text-destructive">{error} <button type="button" onClick={refresh} className="underline">Try again</button></p>}
      {!data && !error && <p role="status" className="p-6 text-muted-foreground">Loading your trips…</p>}
      {data && !data.requests.length && <p className="rounded-2xl border bg-card p-6 text-muted-foreground">Your bookings and custom trip requests will appear here.</p>}
      <ul className="grid gap-3 md:grid-cols-2">
        {data?.requests.map((trip) => (
          <li key={trip.row.reference}>
            <button type="button" className="flex h-full w-full flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-5 text-left hover:border-brand" onClick={() => setSelected(trip)}>
              <span className="min-w-0">
                <span className="block font-mono text-xs text-muted-foreground">{trip.row.reference}</span>
                <span className="mt-1 block break-words text-xl font-bold">{trip.kind === "booking" ? trip.row.packageTitle : trip.row.destinations}</span>
                <span className="text-sm text-muted-foreground">{trip.kind === "booking" ? trip.row.startDate : "Custom trip request"}</span>
              </span>
              <span className="flex items-center gap-2 text-sm font-bold text-brand">{requestStatusLabels[trip.row.status]} <ArrowRight className="size-4" /></span>
            </button>
          </li>
        ))}
      </ul>
      {(page > 0 || data?.hasMore) && (
        <div className="mt-4 flex gap-2">
          <Button variant="outline" disabled={!page} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button variant="outline" disabled={!data?.hasMore} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
    </section>
  );
}
