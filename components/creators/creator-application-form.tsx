"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Link2,
  Loader2,
  Mail,
  MapPin,
  PlayCircle,
  Plus,
  Radio,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { IndiaPhoneInput } from "@/components/ui/india-phone-input";
import { calculateAgeFromDob } from "@/lib/creators/schemas";
import {
  CREATOR_CATEGORIES,
  CREATOR_EXPERIENCE_LEVELS,
  type CreatorBatch,
  type CreatorCategory,
  type CreatorExperienceLevel,
  type TwoWheelerLicenceStatus,
} from "@/lib/creators/types";
import { cn } from "@/lib/utils";
import {
  StudioField,
  StudioInput,
  StudioSelect,
  StudioTextarea,
} from "./creator-studio-controls";

type SubmissionReceipt = {
  token: string;
  applicantName: string;
  programmeName: string;
  preferredDestination: string;
  submittedAt: string;
  whatsappHref: string;
};

const STEPS = [
  { id: 1, title: "Personal", subtitle: "Identity & contact" },
  { id: 2, title: "Channels", subtitle: "YouTube, IG, Twitch" },
  { id: 3, title: "Portfolio", subtitle: "Niche & best work" },
  { id: 4, title: "Trip & Safety", subtitle: "Batch & emergency" },
  { id: 5, title: "Confirm", subtitle: "Declarations & submit" },
] as const;

const MANDATORY_DECLARATIONS = [
  "I confirm that the information provided in this application is accurate.",
  "I confirm that I meet the programme's minimum age requirement (18+).",
  "I understand that submitting an application does not guarantee selection.",
  "I agree to follow the programme rules and regulations.",
  "I understand that my application token confirms receipt only and is not a selection confirmation.",
  "I agree to receive application-related updates through email or WhatsApp.",
  "I have read and understood the Privacy Policy.",
] as const;

const GENDER_OPTIONS = [
  { value: "", label: "Prefer not to say" },
  { value: "Female", label: "Female" },
  { value: "Male", label: "Male" },
  { value: "Non-binary", label: "Non-binary" },
  { value: "Other", label: "Other" },
];

const TRAVEL_MONTH_OPTIONS = [
  "Flexible / Next Available Batch",
  "January 2027",
  "February 2027",
  "March 2027",
  "April 2027",
  "May 2027",
  "June 2027",
  "July 2027",
  "August 2027",
  "September 2027",
  "October 2027",
  "November 2027",
  "December 2027",
].map((m) => ({ value: m, label: m }));

const REFERRAL_OPTIONS = [
  "Instagram (@throughvacations)",
  "YouTube",
  "Twitch / Live Stream",
  "WhatsApp Channel / Community",
  "Friend or Creator Referral",
  "Google Search",
  "Through Vacations Website",
  "Other",
].map((r) => ({ value: r, label: r }));

export function CreatorApplicationForm({
  batches,
  selectedBatchId,
  selectedDestination,
}: {
  batches: CreatorBatch[];
  selectedBatchId?: string | null;
  selectedDestination?: string;
}) {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);
  const [copied, setCopied] = useState(false);

  // Step 1: Personal
  const [fullName, setFullName] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [mobile, setMobile] = useState("+91");
  const [sameAsMobile, setSameAsMobile] = useState(true);
  const [whatsapp, setWhatsapp] = useState("+91");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [country, setCountry] = useState("India");

  // Step 2: Socials
  const [igUsername, setIgUsername] = useState("");
  const [igUrl, setIgUrl] = useState("");
  const [igFollowers, setIgFollowers] = useState("");
  const [ytChannel, setYtChannel] = useState("");
  const [ytUrl, setYtUrl] = useState("");
  const [ytSubs, setYtSubs] = useState("");
  const [fbUrl, setFbUrl] = useState("");
  const [fbFollowers, setFbFollowers] = useState("");
  const [otherPlatform, setOtherPlatform] = useState("Twitch");
  const [otherUrl, setOtherUrl] = useState("");
  const [otherFollowers, setOtherFollowers] = useState("");

  // Step 3: Creator info
  const [categories, setCategories] = useState<CreatorCategory[]>(["Travel"]);
  const [experienceLevel, setExperienceLevel] = useState<CreatorExperienceLevel>("Beginner");
  const [sampleLinks, setSampleLinks] = useState<string[]>(["", ""]);
  const [motivation, setMotivation] = useState("");
  const [comfortableReels, setComfortableReels] = useState(true);

  // Step 4: Travel prefs & Emergency
  const [customBatchId, setCustomBatchId] = useState<string | null>(null);
  const [customDestination, setCustomDestination] = useState<string | null>(null);
  const batchId = customBatchId ?? selectedBatchId ?? batches[0]?.id ?? "";
  const preferredDestination =
    customDestination ?? selectedDestination ?? batches[0]?.destination ?? "Pondicherry";
  const [preferredMonth, setPreferredMonth] = useState("Flexible / Next Available Batch");
  const [comfortableGroup, setComfortableGroup] = useState(true);
  const [hasTwoWheelerLicence, setHasTwoWheelerLicence] = useState<TwoWheelerLicenceStatus>("yes");
  const [interestedCommunityActivity, setInterestedCommunityActivity] = useState(true);
  const [emergencyName, setEmergencyName] = useState("");
  const [emergencyRelation, setEmergencyRelation] = useState("");
  const [emergencyPhone, setEmergencyPhone] = useState("+91");
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [referralSource, setReferralSource] = useState("Instagram (@throughvacations)");

  // Step 5: Declarations & Optional Media Consent
  const [checkedDeclarations, setCheckedDeclarations] = useState<boolean[]>(
    () => MANDATORY_DECLARATIONS.map(() => false),
  );
  const [mediaConsentOptIn, setMediaConsentOptIn] = useState(false);
  const [website, setWebsite] = useState("");

  const computedAge = useMemo(() => (dob ? calculateAgeFromDob(dob) : null), [dob]);
  const allDeclarationsChecked = checkedDeclarations.every(Boolean);

  const batchOptions = useMemo(
    () => [
      ...batches.map((b) => ({
        value: b.id,
        label: `${b.destination} — ${b.durationLabel}`,
        description: b.title,
      })),
      {
        value: "__future__",
        label: "Open to any upcoming destination",
        description: "We will match you with the next open creator batch",
      },
    ],
    [batches],
  );

  function toggleCategory(cat: CreatorCategory) {
    setCategories((prev) =>
      prev.includes(cat) ? (prev.length > 1 ? prev.filter((c) => c !== cat) : prev) : [...prev, cat],
    );
  }

  function validateStep(current: number): string | null {
    if (current === 1) {
      if (fullName.trim().length < 2) return "Please enter your full name.";
      if (!dob) return "Please enter your date of birth.";
      if (computedAge === null || computedAge < 18) return "Applicants must be at least 18 years old.";
      if (mobile.replace(/\D/g, "").length < 10) return "Please enter a valid 10-digit mobile number.";
      const waDigits = (sameAsMobile ? mobile : whatsapp).replace(/\D/g, "");
      if (waDigits.length < 10) return "Please enter a valid 10-digit WhatsApp number.";
      if (!email.includes("@")) return "Please enter a valid email address.";
      if (city.trim().length < 2 || stateName.trim().length < 2) return "Please enter your city and state.";
    }
    if (current === 2) {
      const urls = [igUrl, ytUrl, fbUrl, otherUrl].map((u) => u.trim()).filter(Boolean);
      if (urls.length === 0) return "Please provide at least one active social media profile URL (Instagram, YouTube, Twitch, etc.).";
      for (const u of urls) {
        if (!/^https?:\/\//i.test(u)) return `Profile URL must start with https:// (${u})`;
      }
    }
    if (current === 3) {
      if (categories.length === 0) return "Select at least one content category.";
      const validSamples = sampleLinks.map((s) => s.trim()).filter(Boolean);
      if (validSamples.length === 0) return "Please share at least 1 link to your best content (2–3 recommended).";
      for (const s of validSamples) {
        if (!/^https?:\/\//i.test(s)) return `Content sample link must start with https:// (${s})`;
      }
      if (motivation.trim().length < 20) return "Please tell us a bit more (at least 20 characters) about why you'd like to join.";
    }
    if (current === 4) {
      if (preferredDestination.trim().length < 2) return "Please choose a preferred destination.";
      if (emergencyName.trim().length < 2 || emergencyRelation.trim().length < 2) {
        return "Please enter your emergency contact person's name and relationship.";
      }
      if (emergencyPhone.replace(/\D/g, "").length < 10) return "Please enter a valid emergency contact number.";
    }
    if (current === 5) {
      if (!allDeclarationsChecked) return "Please confirm all 7 mandatory applicant declarations before submitting.";
    }
    return null;
  }

  function handleNext() {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setStep((s) => Math.min(5, s + 1));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const err = validateStep(5);
    if (err) {
      setError(err);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/creators/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId: batchId && batchId !== "__future__" ? batchId : null,
          fullName: fullName.trim(),
          dob,
          gender: gender.trim(),
          mobile,
          whatsapp: sameAsMobile ? mobile : whatsapp,
          email: email.trim(),
          city: city.trim(),
          state: stateName.trim(),
          country: country.trim() || "India",
          socials: {
            instagram: {
              username: igUsername.trim(),
              url: igUrl.trim(),
              followers: igFollowers ? Number(igFollowers.replace(/[,\s]/g, "")) : null,
            },
            youtube: {
              channelName: ytChannel.trim(),
              url: ytUrl.trim(),
              subscribers: ytSubs ? Number(ytSubs.replace(/[,\s]/g, "")) : null,
            },
            facebook: {
              url: fbUrl.trim(),
              followers: fbFollowers ? Number(fbFollowers.replace(/[,\s]/g, "")) : null,
            },
            other: {
              platformName: otherUrl.trim() ? otherPlatform.trim() || "Other" : "",
              url: otherUrl.trim(),
              followers: otherFollowers ? Number(otherFollowers.replace(/[,\s]/g, "")) : null,
            },
          },
          categories,
          experienceLevel,
          sampleLinks: sampleLinks.map((s) => s.trim()).filter(Boolean),
          motivation: motivation.trim(),
          comfortableReels,
          preferredDestination: preferredDestination.trim(),
          preferredMonth,
          comfortableGroup,
          hasTwoWheelerLicence,
          interestedCommunityActivity,
          emergencyName: emergencyName.trim(),
          emergencyRelation: emergencyRelation.trim(),
          emergencyPhone,
          additionalNotes: additionalNotes.trim(),
          referralSource,
          declarationsAccepted: true,
          mediaConsentOptIn,
          website,
        }),
      });

      const data = (await res.json().catch(() => null)) as (SubmissionReceipt & { error?: string }) | null;
      if (!res.ok || !data?.token) {
        setError(data?.error || "Could not submit your application. Please review your details and try again.");
        return;
      }

      setReceipt(data);
      toast.success(`Application submitted! Token: ${data.token}`);
    } catch {
      setError("Network error while submitting. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyToken() {
    if (!receipt?.token) return;
    try {
      await navigator.clipboard.writeText(receipt.token);
      setCopied(true);
      toast.success("Application Token copied!");
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error("Could not copy automatically — please save the token shown.");
    }
  }

  if (receipt) {
    return (
      <div className="overflow-hidden rounded-[2rem] border border-[#ffd23f]/30 bg-[#11131b] shadow-2xl">
        <div className="border-b border-white/10 bg-gradient-to-br from-[#161b29] via-[#111420] to-[#0c0e14] px-6 py-8 text-white sm:px-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-1 text-xs font-bold tracking-wider text-emerald-300 uppercase">
            <CheckCircle2 className="size-3.5" /> Application Received
          </div>
          <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            You&apos;re in the queue, {receipt.applicantName}!
          </h3>
          <p className="mt-2 max-w-xl text-sm text-zinc-300">
            Save your unique Creator Application Token below. You can track live review milestones anytime—or right inside your Through Vacations profile.
          </p>

          {/* Digital Boarding-Pass Token Stub */}
          <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-[#ffd23f]/30 bg-[#090b10] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-[11px] font-bold tracking-[0.18em] text-zinc-400 uppercase">
                Creator Application Token
              </div>
              <button
                type="button"
                onClick={copyToken}
                title="Click to copy token"
                className="mt-1 inline-flex cursor-copy items-center gap-2 font-mono text-2xl font-black tracking-wider text-[#ffd23f] transition hover:opacity-90 sm:text-3xl"
              >
                {receipt.token}
              </button>
              <div className="mt-1 text-xs text-zinc-400">
                Destination: {receipt.preferredDestination} · Status: Application Received
              </div>
            </div>
            <button
              type="button"
              onClick={copyToken}
              className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#ffd23f] px-6 text-sm font-extrabold text-[#09090b] transition hover:bg-[#ffd23f]/90"
            >
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? "Copied" : "Copy Token"}
            </button>
          </div>
        </div>

        <div className="space-y-4 p-6 sm:p-10">
          <p className="text-sm text-zinc-300">
            Our creator curation team will review your channels and samples, and reach out via your registered email or WhatsApp.
          </p>
          <p className="rounded-xl border border-white/10 bg-[#0d0f14] px-4 py-3 text-xs text-zinc-400">
            Note: Your application token confirms successful submission only. Selection notifications are issued after editorial review.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={`/creator-opportunities/track?token=${encodeURIComponent(receipt.token)}`}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#ffd23f] px-6 text-sm font-extrabold text-[#09090b] transition hover:bg-[#ffd23f]/90"
            >
              Track Your Application <ArrowRight className="size-4" />
            </Link>
            <a
              href={receipt.whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 text-sm font-semibold text-zinc-100 transition hover:bg-white/10"
            >
              Save Copy on WhatsApp
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[2rem] border border-white/12 bg-[#11131b] shadow-2xl">
      {/* Studio Step Header */}
      <div className="border-b border-white/10 bg-[#0d0f16] px-5 py-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-[11px] font-bold tracking-[0.18em] text-[#ffd23f] uppercase">
              Creator Application Studio · Step 0{step} / 05
            </p>
            <h3 className="mt-1 font-display text-xl font-extrabold text-white sm:text-2xl">
              {STEPS[step - 1].title} — {STEPS[step - 1].subtitle}
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-zinc-300">
            <Sparkles className="size-3.5 text-[#ffd23f]" /> Instant Token Issued
          </span>
        </div>

        <div className="mt-5 grid grid-cols-5 gap-2">
          {STEPS.map((s) => {
            const active = s.id === step;
            const done = s.id < step;
            const locked = s.id > step;
            return (
              <button
                key={s.id}
                type="button"
                disabled={locked}
                onClick={() => {
                  if (done) {
                    setError(null);
                    setStep(s.id);
                  }
                }}
                className={cn(
                  "flex min-h-11 flex-col justify-center rounded-xl border px-2.5 py-2 text-left transition",
                  active && "cursor-default border-[#ffd23f] bg-[#ffd23f]/12 text-[#ffd23f]",
                  done && "cursor-pointer border-emerald-400/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15",
                  locked && "cursor-not-allowed border-white/8 bg-white/[0.02] text-zinc-500",
                )}
              >
                <span className="truncate text-[11px] font-bold">
                  {done ? "✓" : `0${s.id}`} · {s.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-5 sm:p-8">
        {/* Hidden anti-spam honeypot */}
        <input
          type="text"
          name="website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-300"
          >
            {error}
          </div>
        )}

        {/* STEP 1: PERSONAL */}
        {step === 1 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <StudioField label="Full Name" htmlFor="cr-name" required>
              <StudioInput
                id="cr-name"
                leftIcon={<User className="size-4" />}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Aarav Sharma"
                autoComplete="name"
              />
            </StudioField>

            <StudioField
              label="Date of Birth"
              htmlFor="cr-dob"
              required
              hint={
                computedAge !== null
                  ? computedAge >= 18
                    ? `Age: ${computedAge} (Eligible)`
                    : `Age: ${computedAge} (Must be 18+)`
                  : "18+ required"
              }
            >
              <StudioInput
                id="cr-dob"
                type="date"
                leftIcon={<Calendar className="size-4" />}
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().slice(0, 10)}
              />
            </StudioField>

            <StudioField label="Gender" htmlFor="cr-gender" hint="Optional">
              <StudioSelect
                id="cr-gender"
                value={gender}
                onChange={setGender}
                options={GENDER_OPTIONS}
                placeholder="Select gender (optional)"
              />
            </StudioField>

            <StudioField label="Email Address" htmlFor="cr-email" required>
              <StudioInput
                id="cr-email"
                type="email"
                leftIcon={<Mail className="size-4" />}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@creatorstudio.com"
                autoComplete="email"
              />
            </StudioField>

            <div className="min-w-0 space-y-1.5">
              <label className="block text-xs font-semibold tracking-wide text-zinc-200">
                Mobile Number <span className="text-[#ffd23f]">*</span>
              </label>
              <div className="[&_input]:border-white/12 [&_input]:bg-[#0d0f14] [&_input]:text-zinc-100 [&_input]:placeholder:text-zinc-500 [&_input]:focus:border-[#ffd23f] [&_span]:border-white/12 [&_span]:bg-[#141722] [&_span]:text-zinc-300">
                <IndiaPhoneInput value={mobile} onChange={setMobile} required />
              </div>
              <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-300 select-none">
                <input
                  type="checkbox"
                  checked={sameAsMobile}
                  onChange={(e) => setSameAsMobile(e.target.checked)}
                  className="size-4 cursor-pointer rounded border-white/20 bg-[#0d0f14] accent-[#ffd23f]"
                />
                WhatsApp number is the same as mobile
              </label>
            </div>

            {!sameAsMobile && (
              <div className="min-w-0 space-y-1.5">
                <label className="block text-xs font-semibold tracking-wide text-zinc-200">
                  WhatsApp Number <span className="text-[#ffd23f]">*</span>
                </label>
                <div className="[&_input]:border-white/12 [&_input]:bg-[#0d0f14] [&_input]:text-zinc-100 [&_input]:placeholder:text-zinc-500 [&_input]:focus:border-[#ffd23f] [&_span]:border-white/12 [&_span]:bg-[#141722] [&_span]:text-zinc-300">
                  <IndiaPhoneInput value={whatsapp} onChange={setWhatsapp} required />
                </div>
              </div>
            )}

            <StudioField label="City" htmlFor="cr-city" required>
              <StudioInput
                id="cr-city"
                leftIcon={<MapPin className="size-4" />}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Bengaluru / Chennai"
              />
            </StudioField>

            <StudioField label="State" htmlFor="cr-state" required>
              <StudioInput
                id="cr-state"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="e.g., Karnataka / Tamil Nadu"
              />
            </StudioField>

            <StudioField label="Country" htmlFor="cr-country" className="sm:col-span-2">
              <StudioInput
                id="cr-country"
                leftIcon={<Globe className="size-4" />}
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="India"
              />
            </StudioField>
          </div>
        )}

        {/* STEP 2: SOCIAL CHANNELS (YouTube, Instagram, Twitch, Facebook) */}
        {step === 2 && (
          <div className="space-y-5">
            <p className="rounded-xl border border-white/10 bg-[#0d0f14] px-4 py-3 text-xs leading-relaxed text-zinc-300">
              Add at least <strong className="text-white">one active creator channel</strong> (Instagram, YouTube, Twitch, or another platform). No minimum follower count is mandatory — we value storytelling quality.
            </p>

            {/* Instagram */}
            <div className="rounded-2xl border border-pink-500/20 bg-[#0d0f14]/80 p-4 sm:p-5">
              <div className="mb-3.5 flex items-center gap-2 text-xs font-extrabold tracking-wider text-pink-400 uppercase">
                <AtSign className="size-4" /> Instagram
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <StudioField label="Handle" htmlFor="cr-ig-user">
                  <StudioInput
                    id="cr-ig-user"
                    prefix="@"
                    value={igUsername}
                    onChange={(e) => setIgUsername(e.target.value)}
                    placeholder="yourhandle"
                  />
                </StudioField>
                <StudioField label="Profile URL" htmlFor="cr-ig-url">
                  <StudioInput
                    id="cr-ig-url"
                    type="url"
                    value={igUrl}
                    onChange={(e) => setIgUrl(e.target.value)}
                    placeholder="https://instagram.com/..."
                  />
                </StudioField>
                <StudioField label="Followers" htmlFor="cr-ig-count" hint="Approx.">
                  <StudioInput
                    id="cr-ig-count"
                    inputMode="numeric"
                    value={igFollowers}
                    onChange={(e) => setIgFollowers(e.target.value)}
                    placeholder="e.g., 12500"
                  />
                </StudioField>
              </div>
            </div>

            {/* YouTube */}
            <div className="rounded-2xl border border-red-500/20 bg-[#0d0f14]/80 p-4 sm:p-5">
              <div className="mb-3.5 flex items-center gap-2 text-xs font-extrabold tracking-wider text-red-400 uppercase">
                <PlayCircle className="size-4" /> YouTube
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <StudioField label="Channel Name" htmlFor="cr-yt-name">
                  <StudioInput
                    id="cr-yt-name"
                    value={ytChannel}
                    onChange={(e) => setYtChannel(e.target.value)}
                    placeholder="Channel name"
                  />
                </StudioField>
                <StudioField label="Channel URL" htmlFor="cr-yt-url">
                  <StudioInput
                    id="cr-yt-url"
                    type="url"
                    value={ytUrl}
                    onChange={(e) => setYtUrl(e.target.value)}
                    placeholder="https://youtube.com/@..."
                  />
                </StudioField>
                <StudioField label="Subscribers" htmlFor="cr-yt-subs" hint="Approx.">
                  <StudioInput
                    id="cr-yt-subs"
                    inputMode="numeric"
                    value={ytSubs}
                    onChange={(e) => setYtSubs(e.target.value)}
                    placeholder="e.g., 8000"
                  />
                </StudioField>
              </div>
            </div>

            {/* Twitch / Other Platform */}
            <div className="rounded-2xl border border-purple-500/20 bg-[#0d0f14]/80 p-4 sm:p-5">
              <div className="mb-3.5 flex items-center gap-2 text-xs font-extrabold tracking-wider text-purple-400 uppercase">
                <Radio className="size-4" /> Twitch / X / Blog / Other
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <StudioField label="Platform Name" htmlFor="cr-other-plat">
                  <StudioInput
                    id="cr-other-plat"
                    value={otherPlatform}
                    onChange={(e) => setOtherPlatform(e.target.value)}
                    placeholder="Twitch, X, Blog, Behance..."
                  />
                </StudioField>
                <StudioField label="Channel / Profile URL" htmlFor="cr-other-url">
                  <StudioInput
                    id="cr-other-url"
                    type="url"
                    value={otherUrl}
                    onChange={(e) => setOtherUrl(e.target.value)}
                    placeholder="https://twitch.tv/..."
                  />
                </StudioField>
                <StudioField label="Followers / Readers" htmlFor="cr-other-count" hint="Approx.">
                  <StudioInput
                    id="cr-other-count"
                    inputMode="numeric"
                    value={otherFollowers}
                    onChange={(e) => setOtherFollowers(e.target.value)}
                    placeholder="e.g., 4200"
                  />
                </StudioField>
              </div>
            </div>

            {/* Facebook (Optional) */}
            <div className="rounded-2xl border border-white/10 bg-[#0d0f14]/60 p-4 sm:p-5">
              <div className="mb-3.5 flex items-center gap-2 text-xs font-bold tracking-wider text-zinc-400 uppercase">
                <Users className="size-4" /> Facebook (Optional)
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <StudioField label="Page / Profile URL" htmlFor="cr-fb-url">
                  <StudioInput
                    id="cr-fb-url"
                    type="url"
                    value={fbUrl}
                    onChange={(e) => setFbUrl(e.target.value)}
                    placeholder="https://facebook.com/..."
                  />
                </StudioField>
                <StudioField label="Followers" htmlFor="cr-fb-count">
                  <StudioInput
                    id="cr-fb-count"
                    inputMode="numeric"
                    value={fbFollowers}
                    onChange={(e) => setFbFollowers(e.target.value)}
                    placeholder="Optional"
                  />
                </StudioField>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: CREATOR PORTFOLIO & SAMPLES */}
        {step === 3 && (
          <div className="space-y-6">
            <div>
              <span className="block text-xs font-semibold tracking-wide text-zinc-200">
                Content Categories <span className="text-[#ffd23f]">*</span>
              </span>
              <p className="mt-0.5 text-xs text-zinc-400">Pick all niches that represent your style.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {CREATOR_CATEGORIES.map((cat) => {
                  const active = categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={cn(
                        "inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold transition",
                        active
                          ? "border-[#ffd23f] bg-[#ffd23f] text-[#09090b]"
                          : "border-white/12 bg-[#0d0f14] text-zinc-300 hover:border-white/30 hover:text-white",
                      )}
                    >
                      {active && <Check className="size-3.5" />}
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold tracking-wide text-zinc-200">
                Creator Experience Level <span className="text-[#ffd23f]">*</span>
              </span>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {CREATOR_EXPERIENCE_LEVELS.map((lvl) => {
                  const active = experienceLevel === lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setExperienceLevel(lvl)}
                      className={cn(
                        "min-h-11 cursor-pointer rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition",
                        active
                          ? "border-[#ffd23f] bg-[#ffd23f]/15 text-[#ffd23f]"
                          : "border-white/12 bg-[#0d0f14] text-zinc-300 hover:border-white/25 hover:text-white",
                      )}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="block text-xs font-semibold tracking-wide text-zinc-200">
                    Best Content Samples <span className="text-[#ffd23f]">*</span>
                  </span>
                  <p className="text-xs text-zinc-400">
                    Share 1–5 links to your strongest Reels, YouTube videos, Shorts, or photo stories.
                  </p>
                </div>
                {sampleLinks.length < 5 && (
                  <button
                    type="button"
                    onClick={() => setSampleLinks((prev) => [...prev, ""])}
                    className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 text-xs font-semibold text-zinc-200 transition hover:bg-white/10"
                  >
                    <Plus className="size-3.5" /> Add link
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {sampleLinks.map((link, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <div className="flex-1">
                      <StudioInput
                        type="url"
                        leftIcon={<Link2 className="size-4" />}
                        value={link}
                        onChange={(e) => {
                          const next = [...sampleLinks];
                          next[idx] = e.target.value;
                          setSampleLinks(next);
                        }}
                        placeholder={`https://instagram.com/reel/... or https://youtu.be/... (Sample ${idx + 1})`}
                      />
                    </div>
                    {sampleLinks.length > 1 && (
                      <button
                        type="button"
                        aria-label="Remove sample link"
                        onClick={() => setSampleLinks((prev) => prev.filter((_, i) => i !== idx))}
                        className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-[#0d0f14] text-zinc-400 transition hover:border-rose-500/40 hover:text-rose-400"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <StudioField
              label="Why do you want to join the Through Vacations Creator Programme?"
              htmlFor="cr-motivation"
              required
              hint={`${motivation.trim().length} / 20+ chars`}
            >
              <StudioTextarea
                id="cr-motivation"
                rows={4}
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
                placeholder="Tell us about your storytelling style, what excites you about Pondicherry or group creator travel, and what kind of content you plan to shoot..."
              />
            </StudioField>

            <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-white/12 bg-[#0d0f14] p-4 transition hover:border-white/25">
              <input
                type="checkbox"
                checked={comfortableReels}
                onChange={(e) => setComfortableReels(e.target.checked)}
                className="size-4 cursor-pointer rounded accent-[#ffd23f]"
              />
              <span className="text-xs leading-relaxed text-zinc-200 sm:text-sm">
                I am comfortable creating short-form travel videos (Reels / Shorts / Vlogs) and tagging <strong>@throughvacations</strong>.
              </span>
            </label>
          </div>
        )}

        {/* STEP 4: TRAVEL PREFERENCES & SAFETY */}
        {step === 4 && (
          <div className="space-y-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <StudioField label="Preferred Creator Batch / Destination" htmlFor="cr-batch" required>
                <StudioSelect
                  id="cr-batch"
                  value={batchId || "__future__"}
                  onChange={(val) => {
                    setCustomBatchId(val);
                    const found = batches.find((b) => b.id === val);
                    setCustomDestination(found ? found.destination : "Open to Upcoming Destinations");
                  }}
                  options={batchOptions}
                />
              </StudioField>

              <StudioField label="Preferred Travel Month" htmlFor="cr-month" required>
                <StudioSelect
                  id="cr-month"
                  value={preferredMonth}
                  onChange={setPreferredMonth}
                  options={TRAVEL_MONTH_OPTIONS}
                />
              </StudioField>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-[#0d0f14] p-4">
                <span className="block text-xs font-semibold text-zinc-200">
                  Valid Two-Wheeler Driving Licence?
                </span>
                <p className="mt-0.5 text-[11px] text-zinc-400">
                  Needed only if you plan to ride a rental scooter during the Pondicherry trip.
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "yes", label: "Yes" },
                      { id: "no", label: "No" },
                      { id: "not_applicable", label: "N/A" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setHasTwoWheelerLicence(opt.id)}
                      className={cn(
                        "h-10 cursor-pointer rounded-xl border text-xs font-bold transition",
                        hasTwoWheelerLicence === opt.id
                          ? "border-[#ffd23f] bg-[#ffd23f]/15 text-[#ffd23f]"
                          : "border-white/10 bg-[#141722] text-zinc-300 hover:border-white/25",
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 rounded-2xl border border-white/10 bg-[#0d0f14] p-4">
                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-zinc-200">
                  <input
                    type="checkbox"
                    checked={comfortableGroup}
                    onChange={(e) => setComfortableGroup(e.target.checked)}
                    className="mt-0.5 size-4 cursor-pointer accent-[#ffd23f]"
                  />
                  <span>I am comfortable travelling in a curated creator group setting.</span>
                </label>
                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-zinc-200">
                  <input
                    type="checkbox"
                    checked={interestedCommunityActivity}
                    onChange={(e) => setInterestedCommunityActivity(e.target.checked)}
                    className="mt-0.5 size-4 cursor-pointer accent-[#ffd23f]"
                  />
                  <span>Interested in group photo walks, sunrise shoots &amp; community sessions.</span>
                </label>
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#0d0f14]/80 p-4 sm:p-5">
              <div className="mb-3.5 flex items-center gap-2 text-xs font-extrabold tracking-wider text-amber-300 uppercase">
                <ShieldCheck className="size-4" /> Emergency Contact (Safety Requirement)
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <StudioField label="Contact Name" htmlFor="cr-em-name" required>
                  <StudioInput
                    id="cr-em-name"
                    value={emergencyName}
                    onChange={(e) => setEmergencyName(e.target.value)}
                    placeholder="Parent / Sibling / Friend"
                  />
                </StudioField>
                <StudioField label="Relationship" htmlFor="cr-em-rel" required>
                  <StudioInput
                    id="cr-em-rel"
                    value={emergencyRelation}
                    onChange={(e) => setEmergencyRelation(e.target.value)}
                    placeholder="e.g., Mother / Brother"
                  />
                </StudioField>
                <div className="min-w-0 space-y-1.5">
                  <label className="block text-xs font-semibold tracking-wide text-zinc-200">
                    Emergency Phone <span className="text-[#ffd23f]">*</span>
                  </label>
                  <div className="[&_input]:border-white/12 [&_input]:bg-[#0d0f14] [&_input]:text-zinc-100 [&_input]:placeholder:text-zinc-500 [&_input]:focus:border-[#ffd23f] [&_span]:border-white/12 [&_span]:bg-[#141722] [&_span]:text-zinc-300">
                    <IndiaPhoneInput value={emergencyPhone} onChange={setEmergencyPhone} required />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <StudioField label="How did you hear about us?" htmlFor="cr-ref">
                <StudioSelect
                  id="cr-ref"
                  value={referralSource}
                  onChange={setReferralSource}
                  options={REFERRAL_OPTIONS}
                />
              </StudioField>
              <StudioField label="Additional Notes / Gear / Dietary Prefs" htmlFor="cr-notes" hint="Optional">
                <StudioInput
                  id="cr-notes"
                  value={additionalNotes}
                  onChange={(e) => setAdditionalNotes(e.target.value)}
                  placeholder="Drone pilot, vegetarian, travel dates..."
                />
              </StudioField>
            </div>
          </div>
        )}

        {/* STEP 5: DECLARATIONS & SUBMIT */}
        {step === 5 && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-white/12 bg-[#0d0f14] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
                <div>
                  <h4 className="font-display text-base font-extrabold text-white">
                    Mandatory Applicant Declarations (7/7 Required)
                  </h4>
                  <p className="text-xs text-zinc-400">
                    Please confirm each statement before generating your Application Token.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCheckedDeclarations(MANDATORY_DECLARATIONS.map(() => !allDeclarationsChecked))
                  }
                  className="cursor-pointer rounded-full border border-[#ffd23f]/40 bg-[#ffd23f]/10 px-3.5 py-1.5 text-xs font-bold text-[#ffd23f] transition hover:bg-[#ffd23f]/20"
                >
                  {allDeclarationsChecked ? "Uncheck All" : "Accept All 7"}
                </button>
              </div>

              <div className="mt-4 space-y-2.5">
                {MANDATORY_DECLARATIONS.map((decl, idx) => (
                  <label
                    key={decl}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 text-xs leading-relaxed transition sm:text-sm",
                      checkedDeclarations[idx]
                        ? "border-emerald-500/35 bg-emerald-500/8 text-zinc-100"
                        : "border-white/8 bg-white/[0.02] text-zinc-300 hover:border-white/20",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checkedDeclarations[idx]}
                      onChange={(e) => {
                        const next = [...checkedDeclarations];
                        next[idx] = e.target.checked;
                        setCheckedDeclarations(next);
                      }}
                      className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[#ffd23f]"
                    />
                    <span>{decl}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Separate Optional Media Consent */}
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-white/12 bg-[#141722] p-4 transition hover:border-white/25">
              <input
                type="checkbox"
                checked={mediaConsentOptIn}
                onChange={(e) => setMediaConsentOptIn(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[#ffd23f]"
              />
              <span className="text-xs leading-relaxed text-zinc-300">
                <strong className="text-white">Optional Media Feature Consent:</strong> I allow Through Vacations to repost or feature my tagged programme reels/photos on official social channels with full creator credit. (Optional — you can opt out anytime.)
              </span>
            </label>
          </div>
        )}

        {/* Wizard Navigation Footer */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6">
          <button
            type="button"
            disabled={step === 1 || submitting}
            onClick={() => {
              setError(null);
              setStep((s) => Math.max(1, s - 1));
            }}
            className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 text-sm font-semibold text-zinc-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="size-4" /> Previous
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#ffd23f] px-7 text-sm font-extrabold text-[#09090b] shadow-lg transition hover:bg-[#ffd23f]/90"
            >
              Continue to {STEPS[step].title} <ArrowRight className="size-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting || !allDeclarationsChecked}
              className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-[#ffd23f] px-8 text-sm font-extrabold text-[#09090b] shadow-lg transition hover:bg-[#ffd23f]/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Submitting Application…
                </>
              ) : (
                <>
                  <Camera className="size-4" /> Submit &amp; Get Token <ArrowRight className="size-4" />
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
