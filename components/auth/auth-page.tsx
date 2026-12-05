import { FormSkeleton } from "@/components/ui/loading-skeletons";
import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";

type AuthPageProps = {
  children: ReactNode;
  mode: "sign-in" | "sign-up";
};

export function AuthPage({ children, mode }: AuthPageProps) {
  return (
    <main className="min-h-screen bg-[#f5f7fc] text-[#152353]">
      <div className="mx-auto grid min-h-screen max-w-[1600px] lg:grid-cols-2">
        <section className="relative hidden min-h-screen overflow-hidden bg-[#1235aa] lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
          <Image src="/media/maldives.webp" alt="" fill priority sizes="50vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#071b59]/75 via-[#102769]/25 to-[#071b59]/90" />
          <div className="relative"><Logo light /></div>
          <div className="relative max-w-xl text-white">
            <p className="mb-5 text-sm font-bold tracking-[0.2em] uppercase text-[#ffdb65]">Through Vacations</p>
            <h1 className="font-display text-5xl leading-[1.06] font-extrabold xl:text-6xl">Travel Made Seamless.</h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-white/85">Domestic &amp; international tour packages, flight bookings, passport assistance, and South India B2B ground arrangements.</p>
          </div>
          <p className="relative text-sm text-white/75">Puducherry · Tamil Nadu · South India · Worldwide</p>
        </section>
        <section className="flex min-h-screen flex-col px-5 py-7 sm:px-10 lg:px-12">
          <div className="flex items-center justify-between gap-4">
            <div className="lg:hidden"><Logo /></div>
            <Link href="/" className="ml-auto rounded-full px-3 py-2 text-sm font-semibold text-[#243a81] hover:bg-[#e5eafa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e4be6]">Back to home</Link>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center py-10">
            <div className="mb-6 w-full max-w-[400px]">
              <p className="text-sm font-bold tracking-[0.14em] uppercase text-[#2450d9]">{mode === "sign-in" ? "Welcome back" : "Join Through Vacations"}</p>
              <p className="mt-2 text-sm leading-relaxed text-[#52618a]">{mode === "sign-in" ? "Sign in securely with Google (Gmail) to manage bookings and saved trips." : "Create your Through Vacations account in seconds with Google (Gmail)."}</p>
            </div>
            <Suspense fallback={<FormSkeleton label="Loading your account…" />}>
              {children}
            </Suspense>
          </div>
        </section>
      </div>
    </main>
  );
}
