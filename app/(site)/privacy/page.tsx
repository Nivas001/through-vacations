import { buildPageMetadata, breadcrumbListJsonLd, safeJsonLd, webPageJsonLd } from "@/lib/seo";
import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/layout/legal-page";
import { COMPANY, siteDefaults } from "@/lib/site";

const pageTitle = 'Privacy Policy';
const pageDescription = 'How Through Vacations collects, protects, and uses booking, passport, and account data — and how to request updates or data deletion.';

export const metadata: Metadata = buildPageMetadata({
  title: pageTitle,
  description: pageDescription,
  path: '/privacy',
});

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
    id: "creator-programme",
    title: "Creator Programme applications & media consent",
    body: (
      <>
        <p>When you apply to the <strong>Through Vacations Creator Programme</strong>, we collect your personal and contact information, social media profile links and creator details, content samples, travel preferences, emergency contact details, application token and status history, and programme registration/participation records.</p>
        <ul>
          <li><strong>How we use it:</strong> To review applications, verify submitted social profiles, send application/selection updates via email or WhatsApp, organise creator trips, and maintain participation records.</li>
          <li><strong>Access &amp; security:</strong> Applicant records are restricted to authorised Through Vacations team members, are never publicly displayed, and status lookup requires both your unique Application Token and registered email or mobile verification.</li>
          <li><strong>Separate media &amp; promotional consent:</strong> Permission to repost, feature, or use creator content for promotional purposes is optional and collected separately from your application declaration, with creator credit and agreed usage terms.</li>
          <li><strong>Retention &amp; deletion:</strong> Unselected creator application records are retained for up to 12 months for future batch consideration (and participation records for as long as needed for accounting and certificate verification). You may withdraw consent or request deletion at any time by emailing <a className="text-brand underline" href={`mailto:${COMPANY.emails.general}`}>{COMPANY.emails.general}</a>.</li>
        </ul>
      </>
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
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      webPageJsonLd({ path: "/privacy", name: pageTitle, description: pageDescription }),
      breadcrumbListJsonLd([
        { name: "Home", path: "" },
        { name: "Privacy Policy", path: "/privacy" },
      ]),
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <LegalPage
      eyebrow="Privacy Policy"
      title="How we protect your *details*"
      intro="Clear, transparent practices on customer data, passport documents, supplier sharing, and your privacy rights."
      updated="11 December 2026"
      sections={sections}
    />
    </>
  );
}
