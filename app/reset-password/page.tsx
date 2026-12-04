"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { CheckCircle2, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function ResetForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!token) return setError("Reset token is missing or expired. Please request a new reset link.");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");

    setBusy(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword: password, token }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        setError(data?.message || "This reset link is invalid or has expired.");
        return;
      }
      setDone(true);
      setTimeout(() => router.push("/sign-in"), 1800);
    } catch {
      setError("Could not reset password right now.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-3xl border bg-card p-7 shadow-sm sm:p-9">
      {done ? (
        <div className="text-center">
          <CheckCircle2 className="mx-auto size-12 text-emerald-500" />
          <h1 className="mt-4 font-display text-3xl font-extrabold">Password updated</h1>
          <p className="mt-2 text-sm text-muted-foreground">Redirecting you to Sign in…</p>
          <Link href="/sign-in" className="mt-4 inline-block text-sm font-bold text-brand hover:underline">Sign in now</Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5">
          <div>
            <h1 className="font-display text-3xl font-extrabold">Choose a new password</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">Enter a new password of at least 8 characters.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="rp-pass">New password</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="rp-pass" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pl-10" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="rp-confirm">Confirm password</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="rp-confirm" type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} className="h-12 pl-10" />
            </div>
          </div>
          {error && <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive">{error}</p>}
          <Button type="submit" disabled={busy} className="h-12 w-full rounded-xl font-bold">
            {busy ? <Loader2 className="size-4 animate-spin" /> : "Update password"}
          </Button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4 py-16">
      <Suspense fallback={<div className="text-center text-sm text-muted-foreground">Loading…</div>}>
        <ResetForm />
      </Suspense>
    </main>
  );
}
