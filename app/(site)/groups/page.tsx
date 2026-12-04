import { permanentRedirect } from "next/navigation";

export default function GroupsRedirectPage() {
  permanentRedirect("/services#groups");
}
