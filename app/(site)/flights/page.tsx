import { permanentRedirect } from "next/navigation";

export default function FlightsRedirectPage() {
  permanentRedirect("/services#flights");
}
