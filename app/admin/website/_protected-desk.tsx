import "@/app/admin/corbel-theme.css";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { UserMenu } from "@/components/auth/user-menu";
import { WebsiteDesk } from "@/components/travel/website-desk";
import { getPackages } from "@/lib/data/packages";
import { travelTeamAccess } from "@/lib/travel/access";
import { adminSectionHref, type AdminSectionId } from "@/lib/travel/admin-sections";

export async function ProtectedWebsiteDesk({ section }: { section: AdminSectionId }) {
  const { session, allowed } = await travelTeamAccess();
  if (!session.userId) {
    const target = encodeURIComponent(adminSectionHref(section));
    redirect(`/sign-in?redirect_url=${target}`);
  }
  if (!allowed) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center p-8 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-destructive/10 text-destructive">
          <ShieldAlert className="size-7" />
        </span>
        <h1 className="mt-5 font-display text-3xl font-extrabold">Admin access required</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          The Through Vacations Travel Desk is restricted to authorized administrators (<strong>hello@throughvacations.com</strong> &amp; <strong>nivassri183@gmail.com</strong>).
        </p>
        <div className="mt-6 flex items-center gap-4">
          <UserMenu />
          <Link href="/" className="text-sm font-bold text-brand underline underline-offset-4">
            Back to website
          </Link>
        </div>
      </main>
    );
  }
  return (
    <WebsiteDesk
      packages={await getPackages()}
      adminEmail={session.user?.email ?? undefined}
      initialSection={section}
    />
  );
}
