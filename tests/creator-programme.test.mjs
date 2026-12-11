import assert from "node:assert/strict";
import { isPartneredCreatorStatus } from "../lib/creators/types.ts";
import { describe, it } from "node:test";
import { isSafeHttpUrl } from "../lib/url-safety.ts";
import {
  calculateAgeFromDob,
  creatorApplicationInput,
  creatorTrackInput,
  formatCreatorToken,
  normalizeCreatorEmail,
  normalizeCreatorPhone,
} from "../lib/creators/schemas.ts";

function buildValidPayload(overrides = {}) {
  return {
    fullName: "Aarav Sharma",
    dob: "2000-05-14",
    gender: "Male",
    mobile: "+91 98765 43210",
    whatsapp: "+91 98765 43210",
    email: "Aarav.Creator@Example.com",
    city: "Chennai",
    state: "Tamil Nadu",
    country: "India",
    socials: {
      instagram: {
        username: "@aaravtravels",
        url: "https://instagram.com/aaravtravels",
        followers: 12500,
      },
    },
    categories: ["Travel", "Photography"],
    experienceLevel: "1–3 years",
    sampleLinks: [
      "https://www.instagram.com/reel/C8abc123/",
      "https://youtu.be/dQw4w9WgXcQ",
    ],
    motivation: "I love documenting coastal architecture, sunrise rides, and local food stories across South India.",
    comfortableReels: true,
    preferredDestination: "Pondicherry",
    preferredMonth: "January 2027",
    comfortableGroup: true,
    hasTwoWheelerLicence: "yes",
    interestedCommunityActivity: true,
    emergencyName: "Priya Sharma",
    emergencyRelation: "Sister",
    emergencyPhone: "+91 98765 00001",
    additionalNotes: "Vegetarian meals preferred.",
    referralSource: "Instagram",
    declarationsAccepted: true,
    mediaConsentOptIn: false,
    ...overrides,
  };
}

describe("Through Vacations Creator Programme — Validation & Token Tests", () => {
  it("formats sequential tokens in TV-CR-YYYY-NNNN format", () => {
    assert.equal(formatCreatorToken(2026, 1), "TV-CR-2026-0001");
    assert.equal(formatCreatorToken(2026, 42), "TV-CR-2026-0042");
    assert.equal(formatCreatorToken(2027, 1005), "TV-CR-2027-1005");
  });

  it("calculates exact age from DOB and rejects under-18 applicants", () => {
    const ref = new Date("2026-12-11T00:00:00Z");
    assert.equal(calculateAgeFromDob("2008-12-11", ref), 18);
    assert.equal(calculateAgeFromDob("2008-12-12", ref), 17);
    assert.equal(calculateAgeFromDob("2026-02-30", ref), null);

    const underAge = creatorApplicationInput.safeParse(buildValidPayload({ dob: "2012-01-01" }));
    assert.equal(underAge.success, false);
  });

  it("accepts a valid application without Instagram if YouTube is provided", () => {
    const res = creatorApplicationInput.safeParse(
      buildValidPayload({
        socials: {
          youtube: {
            channelName: "Aarav Vlogs",
            url: "https://youtube.com/@aaravvlogs",
            subscribers: 4800,
          },
        },
      }),
    );
    assert.equal(res.success, true);
  });

  it("rejects applications with zero social URLs or XSS javascript: URLs", () => {
    const noSocial = creatorApplicationInput.safeParse(buildValidPayload({ socials: {} }));
    assert.equal(noSocial.success, false);

    const xssSocial = creatorApplicationInput.safeParse(
      buildValidPayload({
        socials: {
          instagram: { url: "javascript:alert(1)", followers: 100 },
        },
      }),
    );
    assert.equal(xssSocial.success, false);
    assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);

    const xssSample = creatorApplicationInput.safeParse(
      buildValidPayload({
        sampleLinks: ["data:text/html,<script>alert(1)</script>"],
      }),
    );
    assert.equal(xssSample.success, false);
  });

  it("keeps optional media consent separate from mandatory declarations", () => {
    const withoutMediaConsent = creatorApplicationInput.safeParse(
      buildValidPayload({ declarationsAccepted: true, mediaConsentOptIn: false }),
    );
    assert.equal(withoutMediaConsent.success, true);
    if (withoutMediaConsent.success) {
      assert.equal(withoutMediaConsent.data.mediaConsentOptIn, false);
    }

    const withoutMandatory = creatorApplicationInput.safeParse(
      buildValidPayload({ declarationsAccepted: false, mediaConsentOptIn: true }),
    );
    assert.equal(withoutMandatory.success, false);
  });

  it("normalizes Indian phone numbers and emails consistently for token tracking", () => {
    assert.equal(normalizeCreatorPhone("+91 98765 43210"), "9876543210");
    assert.equal(normalizeCreatorPhone("09876543210"), "9876543210");
    assert.equal(normalizeCreatorEmail("  Creator@ThroughVacations.com "), "creator@throughvacations.com");

    const validTrack = creatorTrackInput.safeParse({
      token: "tv-cr-2026-0001",
      contact: "creator@throughvacations.com",
    });
    assert.equal(validTrack.success, true);
    if (validTrack.success) {
      assert.equal(validTrack.data.token, "TV-CR-2026-0001");
    }

    const badToken = creatorTrackInput.safeParse({
      token: "INVALID-TOKEN",
      contact: "creator@throughvacations.com",
    });
    assert.equal(badToken.success, false);
  });
});

describe("Partnered Creator profile badge eligibility", () => {
  it("unlocks Partnered Creator badge strictly for selected/confirmed/completed statuses", () => {
    assert.equal(isPartneredCreatorStatus("selected"), true);
    assert.equal(isPartneredCreatorStatus("registration_pending"), true);
    assert.equal(isPartneredCreatorStatus("registration_confirmed"), true);
    assert.equal(isPartneredCreatorStatus("completed"), true);

    assert.equal(isPartneredCreatorStatus("application_received"), false);
    assert.equal(isPartneredCreatorStatus("under_review"), false);
    assert.equal(isPartneredCreatorStatus("shortlisted"), false);
    assert.equal(isPartneredCreatorStatus("not_selected"), false);
    assert.equal(isPartneredCreatorStatus("withdrawn"), false);
  });
});
