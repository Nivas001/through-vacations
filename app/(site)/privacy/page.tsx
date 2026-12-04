import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/layout/legal-page";
import { COMPANY, siteDefaults, siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What Through Vacations collects, how passport and booking details are safeguarded, and how to request updates or deletion.",
  alternates: { canonical: `${siteUrl}/privacy` },
};

const sections: LegalSection[] = [
  {
    id: "collect",
    title: "What we collect",
    body: (
      <>
        <p>When you send a booking request, custom quote, flight enquiry, passport assistance request, B2B brief, message, call-back request, or newsletter sign-up, we collect the details you submit: your name, phone number, email, city, travel dates, traveller counts, and preferences.</p>
        <p>When you sign in on throughvacations.com using passwordless Google (Gmail) login or email verification code, our authentication system stores your name, email address, phone number, city, and session details in our Cloudflare D1 database so you can view your trips and website chats across devices.</p>
      </>
    ),
  },
  {
    id: "passport",
    title: "Passport & identity documents",
    body: (
      <p>Passport information and government identity documents are collected <strong>only when required</strong> for flight ticketing, hotel check-in, permit applications, visa guidance, or passport application assistance. They are restricted to authorised Through Vacations personnel and relevant official portals/suppliers and are never used for marketing.</p>
    ),
  },
  {
    id: "use",
    title: "How we use your information",
    body: (
      <>
        <ul>
          <li>To prepare quotations, verify supplier availability, and coordinate your travel services.</li>
          <li>To confirm bookings, issue vouchers/itineraries, and provide on-trip support.</li>
          <li>To send seasonal offers only when you explicitly subscribe (with one-click unsubscribe).</li>
        </ul>
        <p>We <strong>never sell or rent</strong> customer data to third parties.</p>
      </>
    ),
  },
  {
    id: "share",
    title: "Sharing with travel suppliers",
    body: (
      <p>Hotels, airlines, transport operators, sightseeing partners, and local destination suppliers receive only the minimum passenger information necessary to deliver your confirmed booking.</p>
    ),
  },
  {
    id: "retention",
    title: "Data protection & retention",
    body: (
      <p>We retain booking and accounting records only for as long as needed to support your travel and satisfy applicable Indian legal/tax record-keeping requirements. Enquiry data is retained for a reasonable period to assist with follow-ups and future trips.</p>
    ),
  },
  {
    id: "rights",
    title: "Your rights & contact",
    body: (
      <p>To access, update, or request deletion of your personal details, email <a className="text-brand underline" href={`mailto:${COMPANY.emails.general}`}>{COMPANY.emails.general}</a> or contact our head office at {COMPANY.address} ({siteDefaults.phone}).</p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy Policy"
      title="How we protect your *details*"
      intro="Clear, transparent practices on customer data, passport documents, supplier sharing, and your privacy rights."
      updated="3 December 2026"
      sections={sections}
    />
  );
}
