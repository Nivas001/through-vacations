"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import posthog from "posthog-js";
import { ArrowLeft, ArrowRight, KeyRound, Loader2, Mail, RefreshCw, ShieldCheck, User } from "lucide-react";
import { authClient, emailOtp, signIn } from "@/lib/auth/client";
import { emailSchema } from "@/lib/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function safeRedirect(raw: string | null, fallback = "/profile") {
  if (
    !raw ||
    !raw.startsWith("/") ||
    raw.startsWith("//") ||
    raw.includes("\\") ||
    /[\u0000-\u001f\u007f-\u009f]/.test(raw)
  ) {
    return fallback;
  }
  const pathOnly = raw.split(/[?#]/)[0] ?? "";
  if (/%2[fF]|%5[cC]/.test(pathOnly)) return fallback;
  try {
    const resolved = new URL(raw, "https://throughvacations.invalid");
    if (
      resolved.origin !== "https://throughvacations.invalid" ||
      !resolved.pathname.startsWith("/") ||
      resolved.pathname.startsWith("//")
    ) {
      return fallback;
    }
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}

export function AuthForm({
  mode,
  googleEnabled = false,
  otpEnabled = true,
}: {
  mode: "sign-in" | "sign-up";
  googleEnabled?: boolean;
  otpEnabled?: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const redirectTo = safeRedirect(params.get("redirect_url") ?? params.get("next"));

  const [step, setStep] = useState<"email" | "otp">("email");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  async function onSendOtp(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (mode === "sign-up" && name.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    const parsedEmail = emailSchema.safeParse(email.trim().toLowerCase());
    if (!parsedEmail.success) {
      setError(parsedEmail.error.issues[0]?.message || "Please enter a valid email address.");
      return;
    }
    const cleanEmail = parsedEmail.data;

    setError("");
    setInfo("");
    setBusy(true);
    try {
      const res = await emailOtp.sendVerificationOtp({
        email: cleanEmail,
        type: "sign-in",
      });
      if (res.error) {
        setError(res.error.message || "Could not send a verification code. Please check your email and try again.");
        return;
      }
      setEmail(cleanEmail);
      setStep("otp");
      setCooldown(30);
      setInfo(`We sent a 6-digit code to ${cleanEmail}.`);
    } catch {
      setError("Unable to reach the sign-in service. Please try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  async function onVerifyOtp(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const cleanOtp = otp.replace(/\D/g, "").slice(0, 6);
    if (cleanOtp.length !== 6) {
      setError("Please enter the full 6-digit code from your email.");
      return;
    }

    setError("");
    setBusy(true);
    try {
      const res = await signIn.emailOtp({
        email: email.trim().toLowerCase(),
        otp: cleanOtp,
      });
      if (res.error) {
        setError(res.error.message || "Invalid or expired code. Please check and try again.");
        return;
      }

      const trimmedName = name.trim();
      if (trimmedName) {
        await authClient.updateUser({ name: trimmedName }).catch(() => {});
      }

      posthog.capture("user_signed_in", { method: "email_otp", mode });

      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("Unable to verify the code right now. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onResend() {
    if (busy || cooldown > 0) return;
    setError("");
    setInfo("");
    setBusy(true);
    try {
      const res = await emailOtp.sendVerificationOtp({
        email: email.trim().toLowerCase(),
        type: "sign-in",
      });
      if (res.error) {
        setError(res.error.message || "Could not resend the code right now.");
        return;
      }
      setCooldown(30);
      setInfo("A fresh 6-digit code has been sent to your inbox.");
    } catch {
      setError("Unable to resend the code right now.");
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    if (busy) return;
    if (!googleEnabled) {
      setError("Google (Gmail) sign-in is not configured on this server yet. Please use Email OTP below.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      posthog.capture("google_sign_in_started", { mode });
      await signIn.social({ provider: "google", callbackURL: redirectTo });
    } catch {
      setError("Could not start Google sign-in right now. Please use Email OTP below.");
      setBusy(false);
    }
  }

  const switchQuery = params.get("redirect_url") ? `?redirect_url=${encodeURIComponent(redirectTo)}` : "";

  return (
    <div className="w-full max-w-[430px] rounded-3xl border border-[#dce3f7] bg-white p-7 shadow-sm sm:p-9">
      {step === "email" && (
        <>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={onGoogle}
            className="h-12 w-full gap-2.5 rounded-xl border-[#d4dcf3] bg-white font-semibold text-[#152353] hover:bg-[#f5f8ff]"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.44 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.93H1.3v3.09A12 12 0 0 0 12 24Z" />
              <path fill="#FBBC05" d="M5.3 14.32a7.21 7.21 0 0 1 0-4.64V6.59H1.3a12 12 0 0 0 0 10.82l4-3.09Z" />
              <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0 7.31 0 3.25 2.69 1.3 6.59l4 3.09c.94-2.83 3.58-4.93 6.7-4.93Z" />
            </svg>
            Continue with Google (Gmail)
          </Button>

          <div className="my-6 flex items-center gap-3 text-xs font-medium text-[#7080a8]">
            <span className="h-px flex-1 bg-[#e5eafa]" />
            <span>{otpEnabled ? "or sign in with email OTP" : "instant one-tap sign-in"}</span>
            <span className="h-px flex-1 bg-[#e5eafa]" />
          </div>

          {otpEnabled ? (
            <form onSubmit={onSendOtp} noValidate className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="auth-name" className="text-xs font-bold tracking-wide text-[#243a81] uppercase">
                    Full name
                  </Label>
                  {mode === "sign-in" && (
                    <span className="text-[0.7rem] font-medium text-[#7080a8]">Optional if returning</span>
                  )}
                </div>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7080a8]" />
                  <Input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    required={mode === "sign-up"}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="h-12 rounded-xl border-[#c8d4f0] bg-[#f8faff] pl-10 text-[#152353]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="auth-email" className="text-xs font-bold tracking-wide text-[#243a81] uppercase">
                  Email address
                </Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7080a8]" />
                  <Input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="h-12 rounded-xl border-[#c8d4f0] bg-[#f8faff] pl-10 text-[#152353]"
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}

              <Button type="submit" disabled={busy} className="h-12 w-full rounded-xl bg-[#1e4be6] font-bold text-white hover:bg-[#173cc2]">
                {busy ? <Loader2 className="size-4 animate-spin" /> : "Send 6-digit code"}
                {!busy && <ArrowRight className="size-4" />}
              </Button>
            </form>
          ) : (
            <div className="space-y-3 rounded-2xl border border-[#e3e9fa] bg-[#f8faff] px-4 py-3.5 text-center text-xs leading-relaxed text-[#52618a]">
              <p>
                Sign in with your <strong>Google (Gmail)</strong> account above to unlock bookings, saved holidays, and your Profile.
              </p>
              {error && (
                <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </p>
              )}
            </div>
          )}

          <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-[#617199]">
            <ShieldCheck className="size-3.5 text-[#1e4be6]" />
            Passwordless login — no passwords to remember.
          </p>

          <p className="mt-4 text-center text-sm text-[#52618a]">
            {mode === "sign-in" ? (
              <>New to Through Vacations? <Link href={`/sign-up${switchQuery}`} className="font-bold text-[#1e4be6] hover:underline">Create an account</Link></>
            ) : (
              <>Already have an account? <Link href={`/sign-in${switchQuery}`} className="font-bold text-[#1e4be6] hover:underline">Sign in</Link></>
            )}
          </p>
        </>
      )}

      {step === "otp" && (
        <form onSubmit={onVerifyOtp} className="space-y-5">
          <button
            type="button"
            onClick={() => {
              setStep("email");
              setOtp("");
              setError("");
              setInfo("");
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2450d9] hover:underline"
          >
            <ArrowLeft className="size-3.5" /> Use a different email
          </button>

          <div>
            <p className="font-display text-2xl font-extrabold text-[#152353]">Check your inbox</p>
            <p className="mt-1 text-sm text-[#52618a]">
              Enter the 6-digit code sent to <strong className="text-[#152353]">{email}</strong>.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="auth-otp" className="text-xs font-bold tracking-wide text-[#243a81] uppercase">
              6-digit verification code
            </Label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7080a8]" />
              <Input
                id="auth-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                autoFocus
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                className="h-14 rounded-xl border-[#c8d4f0] bg-[#f8faff] pl-10 text-center font-mono text-2xl font-extrabold tracking-[0.42em] text-[#152353]"
              />
            </div>
          </div>

          {info && (
            <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
              {info}
            </p>
          )}

          {error && (
            <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <Button type="submit" disabled={busy || otp.length < 6} className="h-12 w-full rounded-xl bg-[#1e4be6] font-bold text-white hover:bg-[#173cc2]">
            {busy ? <Loader2 className="size-4 animate-spin" /> : "Verify & sign in"}
            {!busy && <ArrowRight className="size-4" />}
          </Button>

          <div className="flex items-center justify-between pt-1 text-xs text-[#52618a]">
            <span>Didn&apos;t receive the code?</span>
            <button
              type="button"
              disabled={busy || cooldown > 0}
              onClick={onResend}
              className="inline-flex items-center gap-1 font-bold text-[#1e4be6] hover:underline disabled:opacity-50"
            >
              <RefreshCw className="size-3" />
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
