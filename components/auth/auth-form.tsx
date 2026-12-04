"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Loader2, Lock, Mail, User } from "lucide-react";
import { signIn, signUp } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function safeRedirect(raw: string | null, fallback = "/profile") {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}

export function AuthForm({ mode, googleEnabled = false }: { mode: "sign-in" | "sign-up"; googleEnabled?: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const redirectTo = safeRedirect(params.get("redirect_url") ?? params.get("next"));

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      if (mode === "sign-up") {
        const res = await signUp.email({
          name: name.trim() || cleanEmail.split("@")[0] || "Traveler",
          email: cleanEmail,
          password,
          callbackURL: redirectTo,
        });
        if (res.error) {
          setError(res.error.message || "Could not create your account. Check your details and try again.");
          return;
        }
      } else {
        const res = await signIn.email({
          email: cleanEmail,
          password,
          callbackURL: redirectTo,
        });
        if (res.error) {
          setError(res.error.message || "Invalid email or password.");
          return;
        }
      }
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("Unable to reach the sign-in service. Please try again shortly.");
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle() {
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      await signIn.social({ provider: "google", callbackURL: redirectTo });
    } catch {
      setError("Google sign-in is not configured yet. Please sign in with email and password.");
      setBusy(false);
    }
  }

  const switchQuery = params.get("redirect_url") ? `?redirect_url=${encodeURIComponent(redirectTo)}` : "";

  return (
    <div className="w-full max-w-[430px] rounded-3xl border border-[#dce3f7] bg-white p-7 shadow-sm sm:p-9">
      {googleEnabled && (
        <>
          <Button type="button" variant="outline" disabled={busy} onClick={onGoogle} className="h-12 w-full gap-2.5 rounded-xl border-[#d4dcf3] font-semibold text-[#152353] hover:bg-[#f5f8ff]">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.44 1.15-4.05 1.15-3.12 0-5.76-2.1-6.7-4.93H1.3v3.09A12 12 0 0 0 12 24Z" />
              <path fill="#FBBC05" d="M5.3 14.32a7.21 7.21 0 0 1 0-4.64V6.59H1.3a12 12 0 0 0 0 10.82l4-3.09Z" />
              <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0 7.31 0 3.25 2.69 1.3 6.59l4 3.09c.94-2.83 3.58-4.93 6.7-4.93Z" />
            </svg>
            Continue with Google
          </Button>
          <div className="my-6 flex items-center gap-3 text-xs font-medium text-[#7080a8]">
            <span className="h-px flex-1 bg-[#e5eafa]" />
            <span>or with email</span>
            <span className="h-px flex-1 bg-[#e5eafa]" />
          </div>
        </>
      )}

      <form onSubmit={onSubmit} className="space-y-5">
        {mode === "sign-up" && (
          <div className="space-y-2">
            <Label htmlFor="auth-name" className="text-xs font-bold tracking-wide text-[#243a81] uppercase">Full name</Label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7080a8]" />
              <Input
                id="auth-name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="h-12 rounded-xl border-[#c8d4f0] bg-[#f8faff] pl-10 text-[#152353]"
              />
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="auth-email" className="text-xs font-bold tracking-wide text-[#243a81] uppercase">Email address</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7080a8]" />
            <Input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-12 rounded-xl border-[#c8d4f0] bg-[#f8faff] pl-10 text-[#152353]"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="auth-password" className="text-xs font-bold tracking-wide text-[#243a81] uppercase">Password</Label>
            {mode === "sign-in" && (
              <Link href="/forgot-password" className="text-xs font-semibold text-[#1e4be6] hover:underline">Forgot password?</Link>
            )}
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#7080a8]" />
            <Input
              id="auth-password"
              type="password"
              autoComplete={mode === "sign-up" ? "new-password" : "current-password"}
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "sign-up" ? "At least 8 characters" : "Enter your password"}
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
          {busy ? <Loader2 className="size-4 animate-spin" /> : mode === "sign-in" ? "Sign in" : "Create account"}
          {!busy && <ArrowRight className="size-4" />}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-[#52618a]">
        {mode === "sign-in" ? (
          <>New to Through Vacations? <Link href={`/sign-up${switchQuery}`} className="font-bold text-[#1e4be6] hover:underline">Create an account</Link></>
        ) : (
          <>Already have an account? <Link href={`/sign-in${switchQuery}`} className="font-bold text-[#1e4be6] hover:underline">Sign in</Link></>
        )}
      </p>
    </div>
  );
}
