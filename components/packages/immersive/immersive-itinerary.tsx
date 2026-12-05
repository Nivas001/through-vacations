"use client";
import { LoadingRegion } from "@/components/ui/loading-skeletons";
import { Skeleton } from "@/components/ui/skeleton";


import dynamic from "next/dynamic";
import { Route } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { ImmersiveRoute } from "@/lib/data/immersive-itineraries";
import "./immersive-itinerary.css";

const RoutePlayer = dynamic(() => import("./route-player"), {
  ssr: false,
  loading: () => <LoadingRegion label="Loading route preview…"><Skeleton className="min-h-72 w-full rounded-2xl" /></LoadingRegion>,
});

export function ImmersiveItinerary({ route }: { route: ImmersiveRoute }) {
  return (
    <Dialog>
      <DialogTrigger
        render={<Button variant="outline" />}
        className="min-h-10 max-w-full justify-start rounded-full border-primary/25 bg-secondary px-3.5 text-left font-semibold leading-snug text-secondary-foreground hover:border-primary/60 hover:bg-secondary"
      >
        <Route aria-hidden="true" className="size-4 shrink-0 text-brand" />
        Watch immersive itinerary
      </DialogTrigger>
      <DialogContent className="immersive-dialog max-h-[calc(100dvh-1rem)] min-w-0 max-w-[calc(100%-1rem)] gap-0 overflow-y-auto overscroll-contain rounded-3xl p-0 sm:max-w-5xl">
        <div className="px-4 py-4 pr-12 sm:px-6 sm:pr-14">
          <DialogTitle className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">{route.title}</DialogTitle>
          <DialogDescription className="mt-1 text-sm">{route.summary}</DialogDescription>
        </div>
        <RoutePlayer route={route} />
      </DialogContent>
    </Dialog>
  );
}
