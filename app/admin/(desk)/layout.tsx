import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DeskShell } from "@/components/admin/desk-shell";
import { UserMenu } from "@/components/auth/user-menu";
import { travelTeamAccess } from "@/lib/travel/access";

export default function DeskLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-muted-foreground">Loading Travel Desk…</div>}>
      <ProtectedDeskLayout>{children}</ProtectedDeskLayout>
    </Suspense>
  );
}

async function ProtectedDeskLayout({ children }: { children: React.ReactNode }) {
  const { session, allowed } = await travelTeamAccess();
  if (!session.userId) redirect("/sign-in?redirect_url=%2Fadmin");
  if (!allowed) {
    return (
      <main className="mx-auto max-w-xl p-8">
        <h1 className="text-3xl font-extrabold">Team access required</h1>
        <p className="mt-3 text-muted-foreground">
          Sign in with an approved Through Vacations team account (e.g. <strong>hello@throughvacations.com</strong>) to open the Travel Desk.
        </p>
        <div className="mt-6 flex items-center gap-4">
          <UserMenu />
          <Link href="/" className="font-bold text-brand underline">Back to website</Link>
        </div>
      </main>
    );
  }
  return <DeskShell>{children}</DeskShell>;
}
