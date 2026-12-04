import { getServerSession, isTeamMember } from "@/lib/auth/server";

export async function travelTeamAccess() {
  const session = await getServerSession();
  const user = session?.user ?? null;
  const allowed = await isTeamMember(user);
  return {
    session: { userId: user?.id ?? null, user },
    allowed,
  };
}
