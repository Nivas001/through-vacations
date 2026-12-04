import { permanentRedirect } from "next/navigation";

export default function MyTripRedirectPage() {
  permanentRedirect("/profile");
}
