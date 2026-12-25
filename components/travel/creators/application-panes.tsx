import { ArrowUpRight } from "lucide-react";
import type { CreatorApplicationRecord } from "@/lib/creators/types";
import { formatIndianPhoneDisplay } from "@/lib/phone";
import { formatDay } from "@/lib/travel/dates";
import { isSafeHttpUrl } from "@/lib/url-safety";
import { cn } from "@/lib/utils";
import { FOCUS, Pane } from "../booking/parts";
import { STATUS_NAMES, type CreatorDetail } from "./draft";

export const followers = (n: number | null | undefined, word = "followers") => (n ? `${n.toLocaleString("en-IN")} ${word}` : `${word === "followers" ? "Followers" : "Subscribers"} not given`);

const LINK = cn("flex min-h-[56px] items-center justify-between gap-3 rounded-2xl bg-[var(--cb-well)] px-4 py-2.5 transition hover:bg-[var(--cb-line)]", FOCUS);

export function WorkPane({ app }: { app: CreatorApplicationRecord }) {
  const { instagram, youtube, facebook, other } = app.socials;
  const profiles = [
    { name: "Instagram", url: instagram?.url, who: instagram?.username, reach: followers(instagram?.followers) },
    { name: "YouTube", url: youtube?.url, who: youtube?.channelName, reach: followers(youtube?.subscribers, "subscribers") },
    { name: "Facebook", url: facebook?.url, who: "", reach: followers(facebook?.followers) },
    { name: other?.platformName || "Other", url: other?.url, who: "", reach: followers(other?.followers) },
  ].filter((p) => p.url && isSafeHttpUrl(p.url));
  const samples = app.sampleLinks.filter((link) => isSafeHttpUrl(link));
  return (
    <Pane title="Their work">
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {profiles.map((p, i) => (
          <li key={i}>
            <a href={p.url} target="_blank" rel="noopener noreferrer" className={LINK}>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{p.name}{p.who ? `, ${p.who}` : ""}</span>
                <span className="block text-[13px] text-[var(--cb-muted)]">{p.reach}</span>
              </span>
              <ArrowUpRight className="size-4 shrink-0 text-[var(--cb-muted)]" />
            </a>
          </li>
        ))}
      </ul>
      <h3 className="mt-5 text-base font-bold">Samples they sent</h3>
      {samples.length === 0 ? <p className="mt-1 text-sm text-[var(--cb-muted)]">None.</p> : (
        <ul className="mt-2 space-y-2">
          {samples.map((link, i) => (
            <li key={i}><a href={link} target="_blank" rel="noopener noreferrer" className={cn(LINK, "min-h-11 text-sm")}><span className="truncate">{link.replace(/^https?:\/\/(www\.)?/, "")}</span><ArrowUpRight className="size-4 shrink-0 text-[var(--cb-muted)]" /></a></li>
          ))}
        </ul>
      )}
      <h3 className="mt-5 text-base font-bold">Why they want to join</h3>
      <p className="mt-1 text-sm leading-relaxed whitespace-pre-line">{app.motivation || "They did not say."}</p>
    </Pane>
  );
}

const LICENCE = { yes: "Yes", no: "No", not_applicable: "Does not ride" } as const;
const yesNo = (value: boolean) => (value ? "Yes" : "No");

export function AnswersPane({ app }: { app: CreatorApplicationRecord }) {
  const rows: [string, string][] = [
    ["Kind of content", app.categories.join(", ")],
    ["Experience", app.experienceLevel],
    ["Wants to go to", app.preferredDestination],
    ["Travel month", app.preferredMonth],
    ["Other notes", app.additionalNotes],
    ["Happy to make reels", yesNo(app.comfortableReels)],
    ["Happy in a group", yesNo(app.comfortableGroup)],
    ["Two-wheeler licence", LICENCE[app.hasTwoWheelerLicence]],
    ["Joins beach clean-ups", yesNo(app.interestedCommunityActivity)],
    ["We may use their content", app.mediaConsentOptIn ? "Yes, they agreed" : "No"],
    ["Date of birth", `${formatDay(app.dob)} (${app.ageAtApply} when they applied)`],
    ["Gender", app.gender],
    ["Mobile", formatIndianPhoneDisplay(app.mobileRaw)],
    ["WhatsApp", app.whatsappNorm === app.mobileNorm ? "Same as mobile" : formatIndianPhoneDisplay(app.whatsappRaw)],
    ["Emergency contact", `${app.emergencyName} (${app.emergencyRelation}), ${formatIndianPhoneDisplay(app.emergencyPhone)}`],
    ["Heard about us from", app.referralSource],
    ["Accepted the rules", formatDay(app.declarationsAcceptedAt)],
  ];
  return (
    <Pane title="Their answers">
      <dl className="mt-3 grid grid-cols-[9rem_minmax(0,1fr)] gap-x-3 gap-y-2.5 text-sm">
        {rows.filter(([, value]) => value).map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-[var(--cb-muted)]">{label}</dt>
            <dd className="font-medium break-words whitespace-pre-line">{value}</dd>
          </div>
        ))}
      </dl>
    </Pane>
  );
}

export function EarlierPane({ list, onOpen }: { list: CreatorDetail["previousApplications"]; onOpen: (id: string) => void }) {
  if (!list.length) return null;
  return (
    <Pane title="Their other applications">
      <ul className="mt-3 space-y-2">
        {list.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onOpen(p.id)} className={cn(LINK, "w-full text-left text-sm")}>
              <span className="min-w-0"><span className="block font-semibold">{p.preferredDestination}</span><span className="block text-[13px] text-[var(--cb-muted)]">{formatDay(p.createdAt)} · {p.token}</span></span>
              <span className="shrink-0 font-medium">{STATUS_NAMES[p.status]}</span>
            </button>
          </li>
        ))}
      </ul>
    </Pane>
  );
}
