"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/request-password-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          redirectTo: `${window.location.origin}/reset-password`,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        setError(data?.message || "Could not send reset email. Please try again.");
        return;
      }
      setSent(true);
    } catch {
      setError("Unable to reach the reset service right now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4 py-16">
      <Link href="/sign-in" className="mb-6 inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline">
        <ArrowLeft className="size-4" /> Back to Sign in
      </Link>
      <div className="rounded-3xl border bg-card p-7 shadow-sm sm:p-9">
        {sent ? (
          <div className="text-center">
            <CheckCircle2 className="mx-auto size-12 text-emerald-500" />
            <h1 className="mt-4 font-display text-3xl font-extrabold">Check your inbox</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              If an account exists for <strong>{email}</strong>, we&apos;ve sent a password reset link.
            </p>
            <Link href="/sign-in" className="mt-6 inline-block text-sm font-bold text-brand hover:underline">Return to Sign in</Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-5">
            <div>
              <h1 className="font-display text-3xl font-extrabold">Forgot password?</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">Enter your email address and we&apos;ll send you a secure reset link.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="fp-email">Email address</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="fp-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-12 pl-10" />
              </div>
            </div>
            {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">{error}</p>}
            <Button type="submit" disabled={busy} className="h-12 w-full rounded-xl font-bold">
              {busy ? <Loader2 className="size-4 animate-spin" /> : "Send reset link"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
}
