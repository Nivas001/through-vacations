import { PageSkeleton } from "@/components/ui/loading-skeletons";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { UserMenu } from "@/components/auth/user-menu";
import { travelTeamAccess } from "@/lib/travel/access";

export default function DeskLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<PageSkeleton variant="dashboard" />}>
      <ProtectedDeskLayout>{children}</ProtectedDeskLayout>
    </Suspense>
  );
}

async function ProtectedDeskLayout({ children }: { children: React.ReactNode }) {
  const { session, member } = await travelTeamAccess();
  if (!session.userId) redirect("/sign-in?redirect_url=%2Fadmin");
  if (!member) {
    return (
      <main className="mx-auto max-w-xl p-8">
        <h1 className="text-3xl font-extrabold">Team access required</h1>
        <p className="mt-3 text-muted-foreground">
          This page is for the Through Vacations team. If you work here, ask an owner to add your email address on the Team page.
        </p>
        <div className="mt-6 flex items-center gap-4">
          <UserMenu />
          <Link href="/" className="font-bold text-brand underline">Back to website</Link>
        </div>
      </main>
    );
  }
  // Every page here only leads to the new admin.
  return children;
}
