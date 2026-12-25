"use client";

import dynamic from "next/dynamic";
import { PageSkeleton } from "@/components/ui/loading-skeletons";

/** The desk is only drawn in the browser. On the server it would add over 1 MB of code to read before any page can be answered. */
export const WebsiteDeskLoader = dynamic(() => import("./website-desk").then((m) => m.WebsiteDesk), { ssr: false, loading: () => <PageSkeleton variant="dashboard" /> });
