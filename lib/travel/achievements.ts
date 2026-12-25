import type { TravelPackage } from "@/lib/types";
import { packages as defaultPackages } from "@/lib/mock/packages";
import { mergeWithStaticPackages } from "../data/packages";
import { getStoredPackages, grantAchievement, type TravelDb } from "./db";
import { indiaDate } from "./types";

export type AchievementCatalogItem = {
  id: number;
  slug: string;
  name: string;
  group: "milestones" | "destinations" | "specials";
  unlock: string;
  title: readonly string[];
  mark: string;
  palette: readonly [string, string, string];
  foil: "shards" | "swirl" | "gold" | "glitter" | "bursts" | "cosmos" | "rainbow" | "stars";
};

export const ACHIEVEMENT_CATALOG: readonly AchievementCatalogItem[] = [
  { id: 2, slug: "first-departure", name: "First Departure", group: "milestones", unlock: "Confirm your first booking.", title: ["First", "Departure"], mark: "BOOKING NO. 01", palette: ["#101b2e", "#b6d6ee", "#eff6ff"], foil: "bursts" },
  { id: 3, slug: "journey-complete", name: "Journey Complete", group: "milestones", unlock: "Complete your first booked trip.", title: ["Journey", "Complete"], mark: "TRIP NO. 01", palette: ["#402b24", "#e7ab82", "#fff1df"], foil: "swirl" },
  { id: 4, slug: "frequent-traveller", name: "Frequent Traveller", group: "milestones", unlock: "Complete three booked trips.", title: ["Frequent", "Traveller"], mark: "3 TRIPS", palette: ["#43172a", "#ef9ba2", "#fff0df"], foil: "gold" },
  { id: 5, slug: "weekend-escape", name: "Weekend Escape", group: "milestones", unlock: "Complete a trip of two nights or fewer.", title: ["Weekend", "Escape"], mark: "≤ 2 NIGHTS", palette: ["#152923", "#f6c178", "#ffedce"], foil: "glitter" },
  { id: 6, slug: "coast-chaser", name: "Coast Chaser", group: "destinations", unlock: "Complete a beach or coastal trip.", title: ["Coast", "Chaser"], mark: "COASTAL", palette: ["#073542", "#a6ebdf", "#f0fff8"], foil: "swirl" },
  { id: 7, slug: "above-the-clouds", name: "Above the Clouds", group: "destinations", unlock: "Complete a mountain getaway.", title: ["Above the", "Clouds"], mark: "MOUNTAINS", palette: ["#233052", "#c4deff", "#f3f8ff"], foil: "shards" },
  { id: 8, slug: "into-the-wild", name: "Into the Wild", group: "destinations", unlock: "Complete a wildlife or nature trip.", title: ["Into the", "Wild"], mark: "NATURE", palette: ["#162e22", "#b8d98a", "#fff3d1"], foil: "bursts" },
  { id: 9, slug: "city-after-dark", name: "City After Dark", group: "destinations", unlock: "Complete a city break.", title: ["City After", "Dark"], mark: "CITY BREAK", palette: ["#201639", "#d3adff", "#faf0ff"], foil: "cosmos" },
  { id: 11, slug: "solo-explorer", name: "Solo Explorer", group: "milestones", unlock: "Complete a booking for one traveller.", title: ["Solo", "Explorer"], mark: "1 TRAVELLER", palette: ["#392634", "#f1b6a8", "#fff0e5"], foil: "bursts" },
  { id: 12, slug: "better-together", name: "Better Together", group: "milestones", unlock: "Complete a booking for four or more travellers.", title: ["Better", "Together"], mark: "4+ TRAVELLERS", palette: ["#3d2747", "#efb5e4", "#fff3d7"], foil: "glitter" },
  { id: 13, slug: "early-bird", name: "Early Bird", group: "milestones", unlock: "Confirm a booking at least 60 days before departure.", title: ["Early Bird"], mark: "60+ DAYS AHEAD", palette: ["#4a2534", "#ffba88", "#fff1d8"], foil: "gold" },
  { id: 14, slug: "across-borders", name: "Across Borders", group: "milestones", unlock: "Complete your first international trip.", title: ["Across", "Borders"], mark: "INTERNATIONAL", palette: ["#101d2a", "#c1e6ea", "#f1f7ff"], foil: "rainbow" },
  { id: 15, slug: "three-destinations", name: "Three Destinations", group: "milestones", unlock: "Complete trips to three distinct destinations.", title: ["Three", "Destinations"], mark: "3 DESTINATIONS", palette: ["#252754", "#c0c6ff", "#fff4e3"], foil: "rainbow" },
  { id: 16, slug: "back-for-more", name: "Back for More", group: "milestones", unlock: "Revisit a destination you previously booked with us.", title: ["Back for", "More"], mark: "RETURN VISIT", palette: ["#233b35", "#efb58f", "#fff5de"], foil: "swirl" },
  { id: 17, slug: "trip-stories", name: "Trip Stories", group: "milestones", unlock: "Publish your first review after a completed trip.", title: ["Trip Stories"], mark: "FIRST REVIEW", palette: ["#383444", "#f2bcd0", "#fbf0ed"], foil: "glitter" },
  { id: 19, slug: "gta-6-quiz-special", name: "GTA 6 Quiz Special", group: "specials", unlock: "Pass the future limited-time GTA 6 trivia quiz.", title: ["GTA 6", "Quiz Special"], mark: "LIMITED-TIME TRIVIA", palette: ["#2f143f", "#ffa7e5", "#fef0f9"], foil: "cosmos" },
  { id: 20, slug: "christmas-check-in", name: "Christmas Check-In", group: "specials", unlock: "Log in on December 25 in your local time zone.", title: ["Christmas", "Check-In"], mark: "DEC 25", palette: ["#193931", "#f4d2a0", "#f8fff2"], foil: "stars" },
  { id: 21, slug: "founding-traveller", name: "Founding Traveller", group: "specials", unlock: "Join during the first 30 days of the public launch.", title: ["Founding", "Traveller"], mark: "FIRST EDITION", palette: ["#3e2c24", "#f6d49f", "#fff2db"], foil: "gold" },
  { id: 22, slug: "first-light", name: "First Light", group: "specials", unlock: "Log in on January 1 in your local time zone.", title: ["First Light"], mark: "JAN 01", palette: ["#462a42", "#ffd6a0", "#fff3e3"], foil: "stars" },
  { id: 23, slug: "diwali-lights", name: "Diwali Lights", group: "specials", unlock: "Log in during the Diwali festival event.", title: ["Diwali", "Lights"], mark: "FESTIVAL EDITION", palette: ["#4a1e46", "#ffbc76", "#fff0d9"], foil: "bursts" },
] as const;

export const ACHIEVEMENT_SLUGS = new Set(ACHIEVEMENT_CATALOG.map((c) => c.slug));

const MOUNTAIN_SLUGS = new Set(["kashmir", "ladakh", "coorg", "shimla-manali-amritsar", "munnar-alleppey"]);

type BookingDbRow = { reference: string; status: string; party_size: number; created_at: string; details: string };

/**
 * Idempotently evaluates and grants milestone & destination achievements based on a user's D1 bookings.
 */
export async function evaluateAchievementsForUser(db: TravelDb, userId: string): Promise<void> {
  try {
    const [{ results }, storedPkgs] = await Promise.all([
      db.prepare("SELECT reference, status, party_size, created_at, details FROM travel_requests WHERE traveler_id = ? AND kind = 'booking'")
        .bind(userId)
        .all<BookingDbRow>(),
      getStoredPackages(db),
    ]);
    const pkgList: TravelPackage[] = storedPkgs ? mergeWithStaticPackages(storedPkgs) : defaultPackages;
    const pkgMap = new Map(pkgList.map((p) => [p.slug, p]));

    const confirmed = results.filter((r) => ["confirmed", "paid", "completed"].includes(r.status));
    const completed = results.filter((r) => r.status === "completed");

    if (confirmed.length >= 1) {
      await grantAchievement(db, userId, "first-departure", confirmed[0].reference, "system");
    }

    for (const r of confirmed) {
      try {
        const b = JSON.parse(r.details) as { startDate?: string };
        if (b.startDate) {
          const leadDays = (new Date(`${b.startDate}T00:00:00Z`).getTime() - new Date(r.created_at).getTime()) / 86_400_000;
          if (leadDays >= 60) await grantAchievement(db, userId, "early-bird", r.reference, "system");
        }
      } catch {}
    }

    if (completed.length >= 1) {
      await grantAchievement(db, userId, "journey-complete", completed[0].reference, "system");
    }
    if (completed.length >= 3) {
      await grantAchievement(db, userId, "frequent-traveller", completed[2].reference, "system");
    }

    const destinations = new Set<string>();
    const destCounts = new Map<string, number>();

    for (const r of completed) {
      try {
        const b = JSON.parse(r.details) as { packageSlug?: string; travellerType?: string };
        const pkg = b.packageSlug ? pkgMap.get(b.packageSlug) : undefined;
        if (r.party_size === 1 || b.travellerType === "Solo") {
          await grantAchievement(db, userId, "solo-explorer", r.reference, "system");
        }
        if (r.party_size >= 4) {
          await grantAchievement(db, userId, "better-together", r.reference, "system");
        }
        if (pkg) {
          if (pkg.nights <= 2) await grantAchievement(db, userId, "weekend-escape", r.reference, "system");
          if (pkg.region === "International") await grantAchievement(db, userId, "across-borders", r.reference, "system");
          if (pkg.styles.includes("Beach")) await grantAchievement(db, userId, "coast-chaser", r.reference, "system");
          if (MOUNTAIN_SLUGS.has(pkg.slug)) await grantAchievement(db, userId, "above-the-clouds", r.reference, "system");
          if (pkg.styles.includes("Nature")) await grantAchievement(db, userId, "into-the-wild", r.reference, "system");
          if (pkg.styles.includes("City")) await grantAchievement(db, userId, "city-after-dark", r.reference, "system");

          destinations.add(pkg.destination);
          const count = (destCounts.get(pkg.destination) ?? 0) + 1;
          destCounts.set(pkg.destination, count);
          if (count >= 2) await grantAchievement(db, userId, "back-for-more", r.reference, "system");
        }
      } catch {}
    }

    if (destinations.size >= 3) {
      await grantAchievement(db, userId, "three-destinations", completed[0]?.reference ?? null, "system");
    }
  } catch (cause) {
    console.error("Achievement evaluation skipped", cause);
  }
}

/**
 * Evaluates date-based seasonal check-in badges (Dec 25, Jan 1) and Founding Traveller window (first 30 days of launch).
 */
export async function evaluateSeasonalCheckIn(db: TravelDb, userId: string): Promise<void> {
  try {
    const today = indiaDate(); // YYYY-MM-DD in Asia/Kolkata
    const mmdd = today.slice(5);
    if (mmdd === "12-25") await grantAchievement(db, userId, "christmas-check-in", today, "system");
    if (mmdd === "01-01") await grantAchievement(db, userId, "first-light", today, "system");
    // Founding Traveller window: public launch Dec 2026 -> through Jan 15, 2027
    if (today >= "2026-12-01" && today <= "2027-01-15") {
      await grantAchievement(db, userId, "founding-traveller", today, "system");
    }
  } catch {}
}
