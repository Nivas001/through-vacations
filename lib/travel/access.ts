import { getServerSession } from "@/lib/auth/server";
import { getTeamMember } from "@/lib/auth/team";

export async function travelTeamAccess() {
  const session = await getServerSession();
  const user = session?.user ?? null;
  const member = await getTeamMember(user);
  return {
    session: { userId: user?.id ?? null, user },
    member,
  };
}
