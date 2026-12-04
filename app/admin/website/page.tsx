import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { UserMenu } from "@/components/auth/user-menu";
import { WebsiteDesk } from "@/components/travel/website-desk";
import { getPackages } from "@/lib/data/packages";
import { travelTeamAccess } from "@/lib/travel/access";

export default function WebsiteDeskPage() {
  return <Suspense fallback={<p className="p-8" role="status">Opening the travel desk…</p>}><ProtectedDesk /></Suspense>;
}

async function ProtectedDesk() {
  const { session, allowed } = await travelTeamAccess();
  if (!session.userId) redirect("/sign-in?redirect_url=%2Fadmin%2Fwebsite");
  if (!allowed) return (
    <main className="mx-auto max-w-xl p-8">
      <h1 className="text-3xl font-extrabold">Team access required</h1>
      <p className="mt-3 text-muted-foreground">Sign in with an approved Through Vacations team account (e.g. hello@throughvacations.com) to open the travel desk.</p>
      <div className="mt-5 flex items-center gap-4"><UserMenu /><Link href="/" className="font-bold text-brand underline">Back to the website</Link></div>
    </main>
  );
  return (
    <main className="mx-auto max-w-7xl p-5 sm:p-8">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-sm font-bold text-brand hover:underline">← Back to Website</Link>
          <Link href="/profile" className="text-sm font-semibold text-muted-foreground hover:underline">My Profile</Link>
        </div>
        <UserMenu />
      </div>
      <div className="mt-6 mb-6">
        <p className="font-mono text-xs font-extrabold tracking-[0.18em] text-brand uppercase">Cloudflare D1 · Live Operations</p>
        <h1 className="mt-1 font-display text-4xl font-extrabold sm:text-5xl">Through Vacations Travel Desk</h1>
      </div>
      <WebsiteDesk packages={await getPackages()} />
    </main>
  );
}
