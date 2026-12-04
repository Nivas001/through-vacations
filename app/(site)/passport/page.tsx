import { permanentRedirect } from "next/navigation";

export default function PassportRedirectPage() {
  permanentRedirect("/services#passport");
}
