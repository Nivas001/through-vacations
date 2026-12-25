const DAY = /^\d{4}-\d{2}-\d{2}/;

/** "2026-12-26" or a timestamp as "26 Dec 2026", in India time. Free text such as "March 2027" is returned as it is. */
export function formatDay(value: string | null | undefined): string {
  if (!value) return "";
  if (!DAY.test(value)) return value;
  const date = new Date(value.length === 10 ? `${value}T00:00:00+05:30` : value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

/** A timestamp as "26 Dec 2026, 6:30 pm", in India time. */
export function formatDayTime(value: string | null | undefined): string {
  const date = new Date(value ?? "");
  if (!value || Number.isNaN(date.getTime())) return "";
  return `${formatDay(date.toISOString())}, ${date.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })}`;
}

/** "26 Dec 2026 to 30 Dec 2026", or the one day when there is no end. */
export function formatDays(start: string, end?: string | null): string {
  return end && end !== start ? `${formatDay(start)} to ${formatDay(end)}` : formatDay(start);
}
