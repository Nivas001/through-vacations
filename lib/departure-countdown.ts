export type DepartureCountdownParts = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  state: "counting" | "today" | "departed" | "unavailable";
};

/** Departures are date-only values; their countdown ends at midnight in India. */
export function getDepartureCountdown(startDate: string, now: number): DepartureCountdownParts {
  const target = Date.parse(`${startDate}T00:00:00+05:30`);
  const empty = { days: 0, hours: 0, minutes: 0, seconds: 0 };
  if (!Number.isFinite(target) || !Number.isFinite(now)) return { ...empty, state: "unavailable" };
  if (now >= target) return { ...empty, state: now < target + 86_400_000 ? "today" : "departed" };

  const totalSeconds = Math.ceil((target - now) / 1000);
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
    state: "counting",
  };
}
