import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { FoundersLanyard } from "./founders-lanyard";
import { COMPANY } from "@/lib/site";
import "./about-hero.css";

export function AboutHero() {
  return (
    <div className="about-intro-surface">
      <svg className="about-intro-routes" viewBox="0 0 1440 820" fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <circle cx="1130" cy="390" r="310" />
        <ellipse cx="1130" cy="390" rx="180" ry="310" />
        <ellipse cx="1130" cy="390" rx="310" ry="115" />
        <path d="M820 390h620M1130 80v620" />
        <path className="about-intro-flight-path" d="M560 755C710 715 725 615 860 624C1050 637 1385 555 1343 279C1328 185 1225 168 1185 208C1144 249 1165 304 1215 300" />
        <circle className="about-intro-route-stop" cx="560" cy="755" r="5" />
        <path className="about-intro-route-plane" d="m1202 292 38-6-23 30-1-15-14-9Z" />
      </svg>
    <section className="about-intro-hero" aria-labelledby="about-hero-title">
      <div className="about-intro-copy">
        <p className="about-intro-intro">Meet Through Vacations</p>
        <h1 id="about-hero-title">Your holiday.<br />Our full attention.</h1>
        <p className="about-intro-description">
          We’re Vijay and Pagalavan. From Puducherry to wherever you’re dreaming of,
          we plan holidays around the people taking them.
        </p>
        <p className="about-intro-detail max-lg:hidden!">
          The right stays. Time to explore. Someone to call along the way.
          We take care of the details so you can enjoy being somewhere new.
        </p>
        <div className="about-intro-actions">
          <Link href="/plan" className="about-intro-primary">Plan a holiday with us <ArrowUpRight size={18} aria-hidden="true" /></Link>
          <Link href="#meet-the-founders" className="about-intro-secondary">Meet your planners</Link>
        </div>
        <div className="about-intro-signature">
          <Image src="/media/logo.jpg" alt="" width={40} height={40} className="about-intro-logo" />
          <p><strong>Local roots. A world of possibilities.</strong><span>Founded in Puducherry, {COMPANY.established}</span></p>
        </div>
      </div>
      <FoundersLanyard />
    </section>
    </div>
  );
}
