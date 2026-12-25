import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getStory, type Story } from "../mock/stories";
import { getCmsCollection, type TravelDb } from "../travel/db";

/** A journal story as the travel desk last saved it, or the one that ships with the site. */
export async function getLiveStory(slug: string): Promise<Story | undefined> {
  if (process.env.NEXT_PHASE !== "phase-production-build") {
    try {
      const { TRAVEL_DB: db } = getCloudflareContext().env as CloudflareEnv & { TRAVEL_DB?: TravelDb };
      const stored = db && (await getCmsCollection<Story[]>(db, "stories"));
      if (stored?.length) return stored.find((s) => s.slug === slug);
    } catch {
      // No database while pages are prepared ahead of time.
    }
  }
  return getStory(slug);
}
