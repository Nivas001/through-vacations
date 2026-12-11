export const CREATOR_STATUSES = [
  "application_received",
  "under_review",
  "shortlisted",
  "selected",
  "not_selected",
  "registration_pending",
  "registration_confirmed",
  "completed",
  "withdrawn",
] as const;

export type CreatorApplicationStatus = (typeof CREATOR_STATUSES)[number];

export const CREATOR_STATUS_LABELS: Record<CreatorApplicationStatus, string> = {
  application_received: "Application Received",
  under_review: "Under Review",
  shortlisted: "Shortlisted",
  selected: "Selected",
  not_selected: "Not Selected",
  registration_pending: "Registration Pending",
  registration_confirmed: "Registration Confirmed",
  completed: "Completed",
  withdrawn: "Withdrawn",
};

export const CREATOR_STATUS_DESCRIPTIONS: Record<CreatorApplicationStatus, string> = {
  application_received: "We have received your application and assigned your unique token.",
  under_review: "Our team is reviewing your social profiles, content samples, and travel preferences.",
  shortlisted: "You have been shortlisted for the upcoming creator batch.",
  selected: "Congratulations! You have been selected. Check your email or WhatsApp for confirmation details.",
  not_selected: "Thank you for applying. You were not selected for this batch, and we welcome you to apply again.",
  registration_pending: "Selection confirmed — please complete your registration formalities within the shared deadline.",
  registration_confirmed: "Your seat is confirmed! Itinerary and pre-trip instructions will be shared ahead of departure.",
  completed: "Thank you for travelling and creating with Through Vacations!",
  withdrawn: "This application has been marked as withdrawn.",
};

export const CREATOR_CATEGORIES = [
  "Travel",
  "Lifestyle",
  "Food",
  "Photography",
  "Videography",
  "Entertainment",
  "Fashion",
  "Vlogging",
  "Other",
] as const;

export type CreatorCategory = (typeof CREATOR_CATEGORIES)[number];

export const CREATOR_EXPERIENCE_LEVELS = [
  "Beginner",
  "Less than 1 year",
  "1–3 years",
  "More than 3 years",
] as const;

export type CreatorExperienceLevel = (typeof CREATOR_EXPERIENCE_LEVELS)[number];

export const LICENCE_OPTIONS = ["yes", "no", "not_applicable"] as const;
export type TwoWheelerLicenceStatus = (typeof LICENCE_OPTIONS)[number];

export const PAYMENT_STATUSES = [
  "not_applicable",
  "pending",
  "partial",
  "paid",
  "refunded",
] as const;
export type CreatorPaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const CONTENT_RECEIVED_STATUSES = ["pending", "partial", "received"] as const;
export type ContentReceivedStatus = (typeof CONTENT_RECEIVED_STATUSES)[number];

export const CONTENT_APPROVAL_STATUSES = ["pending", "changes_requested", "approved"] as const;
export type ContentApprovalStatus = (typeof CONTENT_APPROVAL_STATUSES)[number];

export const BATCH_STATUSES = ["open", "upcoming", "closed"] as const;
export type CreatorBatchStatus = (typeof BATCH_STATUSES)[number];

export type CreatorSocials = {
  instagram?: { username?: string; url?: string; followers?: number | null };
  youtube?: { channelName?: string; url?: string; subscribers?: number | null };
  facebook?: { url?: string; followers?: number | null };
  other?: { platformName?: string; url?: string; followers?: number | null };
};

export type CreatorBatch = {
  id: string;
  slug: string;
  title: string;
  destination: string;
  durationLabel: string;
  status: CreatorBatchStatus;
  travelDatesLabel: string;
  participationFeeInr: number | null;
  feeDisplayText: string;
  summary: string;
  highlights: string[];
  experiences: string[];
  welcomeKit: string[];
  exclusions: string[];
  maxSeats: number | null;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CreatorApplicationRecord = {
  id: string;
  token: string;
  batchId: string | null;
  programmeName: string;
  fullName: string;
  dob: string;
  ageAtApply: number;
  gender: string;
  mobileRaw: string;
  mobileNorm: string;
  whatsappRaw: string;
  whatsappNorm: string;
  emailRaw: string;
  emailNorm: string;
  city: string;
  state: string;
  country: string;
  socials: CreatorSocials;
  primaryPlatform: string;
  maxFollowers: number;
  categories: string[];
  experienceLevel: string;
  sampleLinks: string[];
  motivation: string;
  comfortableReels: boolean;
  preferredDestination: string;
  preferredMonth: string;
  comfortableGroup: boolean;
  hasTwoWheelerLicence: TwoWheelerLicenceStatus;
  interestedCommunityActivity: boolean;
  emergencyName: string;
  emergencyRelation: string;
  emergencyPhone: string;
  additionalNotes: string;
  referralSource: string;
  declarationsAcceptedAt: string;
  mediaConsentOptIn: boolean;
  mediaConsentUpdatedAt: string | null;
  status: CreatorApplicationStatus;
  publicMessage: string;
  internalNotes: string;
  createdAt: string;
  updatedAt: string;
};

export type CreatorRegistrationRecord = {
  id: string;
  applicationId: string;
  batchId: string | null;
  programmeBatchLabel: string;
  confirmedTravelDates: string;
  participationFeeInr: number;
  paymentStatus: CreatorPaymentStatus;
  amountReceivedInr: number;
  balanceAmountInr: number;
  paymentReference: string;
  confirmedAt: string | null;
  voucherCode: string;
  updatedAt: string;
};

export type CreatorDeliverablesRecord = {
  id: string;
  applicationId: string;
  agreedDeliverablesText: string;
  reelLinks: string[];
  storiesCompleted: boolean;
  submissionDeadline: string;
  contentReceivedStatus: ContentReceivedStatus;
  contentApprovalStatus: ContentApprovalStatus;
  mediaUsageConsent: boolean;
  participationCompleted: boolean;
  certificateCode: string;
  certificateIssuedAt: string | null;
  updatedAt: string;
};

export type CreatorStatusAuditRecord = {
  id: string;
  applicationId: string;
  fromStatus: string | null;
  toStatus: string;
  changedByEmail: string;
  publicMessage: string;
  internalNote: string;
  createdAt: string;
};

export type CreatorNotificationLogRecord = {
  id: string;
  applicationId: string;
  channel: "email" | "whatsapp";
  templateKey: string;
  recipient: string;
  subject: string;
  status: "sent" | "failed" | "manual_ready";
  providerRef: string | null;
  errorMessage: string | null;
  attempts: number;
  lastAttemptAt: string;
  createdAt: string;
};

/** Safe public projection returned by POST /api/creators/track (Doc §8). */
/** Statuses that unlock the official "Partnered Creator" badge in /profile. */
export const PARTNERED_CREATOR_STATUSES: readonly CreatorApplicationStatus[] = [
  "selected",
  "registration_pending",
  "registration_confirmed",
  "completed",
] as const;

export function isPartneredCreatorStatus(status: CreatorApplicationStatus): boolean {
  return PARTNERED_CREATOR_STATUSES.includes(status);
}

/** Safe creator application summary shown inside a signed-in user's /profile dashboard. */
export type UserCreatorSummary = CreatorTrackResult & {
  batchTitle?: string | null;
  travelDatesLabel?: string | null;
  isPartnered: boolean;
};

export type CreatorTrackResult = {
  applicantName: string;
  token: string;
  programmeName: string;
  preferredDestination: string;
  submittedAt: string;
  status: CreatorApplicationStatus;
  statusLabel: string;
  updatedAt: string;
  publicMessage: string;
};

export type CreatorDashboardStats = {
  total: number;
  application_received: number;
  under_review: number;
  shortlisted: number;
  selected: number;
  not_selected: number;
  registration_pending: number;
  registration_confirmed: number;
  completed: number;
  withdrawn: number;
  failedNotifications: number;
};

export const DEFAULT_PONDICHERRY_BATCH: CreatorBatch = {
  id: "batch-pondicherry-1n2d",
  slug: "pondicherry-1n2d",
  title: "Explore Pondicherry | Creator Group Experience",
  destination: "Pondicherry",
  durationLabel: "1 Night / 2 Days",
  status: "open",
  travelDatesLabel: "To be announced for each batch",
  participationFeeInr: null,
  feeDisplayText: "To be announced for each batch",
  summary: "Experience the charm of Pondicherry through a specially organised creator group trip.",
  highlights: [
    "1-night shared accommodation",
    "Welcome drink on arrival",
    "1 breakfast",
    "1 group dinner",
    "Drinking water during the programme, as specified",
    "2-day bike rental, subject to availability and eligibility",
    "Helmet and basic bike assistance",
    "Suggested sightseeing route",
    "Creator welcome kit",
    "Group photography opportunities",
    "Creator networking and community activities",
    "Participation certificate for eligible participants",
  ],
  experiences: [
    "White Town exploration",
    "French Colony heritage walk",
    "Rock Beach visit",
    "Sunrise experience",
    "Auroville visit, subject to access and applicable entry requirements",
    "Group photography sessions",
    "Organised beach clean-up or community activity, where scheduled",
  ],
  welcomeKit: [
    "Through Vacations sunglasses",
    "Branded water bottle",
    "Tote bag",
    "Creator ID card",
    "Travel sticker pack",
    "Welcome note",
  ],
  exclusions: [
    "Travel to and from Pondicherry is not included unless specifically mentioned",
    "Lunch is not included unless specifically mentioned",
    "Bike fuel is not included unless specifically mentioned",
    "Bike security deposit, damage charges, traffic fines and penalties are the participant's responsibility",
    "Entry tickets and paid activities are excluded unless specified",
    "Personal expenses are not included",
    "Any service not specifically listed in the confirmed package is excluded",
    "Bike rental is subject to availability, valid driving licence and rental provider conditions",
    "The final package price, dates and inclusions will be communicated before registration confirmation",
  ],
  maxSeats: 20,
  featured: true,
  createdAt: "2026-12-11T00:00:00.000Z",
  updatedAt: "2026-12-11T00:00:00.000Z",
};

export const CREATOR_PROGRAMME_RULES: Array<{ number: number; title: string; points: string[] }> = [
  {
    number: 1,
    title: "Eligibility",
    points: [
      "Participants must be at least 18 years old.",
      "Applicants must provide correct and genuine information.",
      "False information may result in rejection or cancellation of participation.",
    ],
  },
  {
    number: 2,
    title: "Application and Selection",
    points: [
      "Submitting an application does not guarantee selection.",
      "An application token is only proof of successful submission.",
      "Only official selection communication from Through Vacations confirms selection.",
      "Selection decisions are based on programme requirements and the review process.",
    ],
  },
  {
    number: 3,
    title: "Travel Schedule",
    points: [
      "Participants must follow the confirmed itinerary and activity timings.",
      "Late arrivals or missed activities may not be accommodated.",
      "Changes to the itinerary may be made due to weather, safety, availability or operational requirements.",
    ],
  },
  {
    number: 4,
    title: "Accommodation",
    points: [
      "Accommodation will be provided according to the confirmed sharing basis.",
      "Room allocation is subject to hotel availability and property policies.",
      "Participants must respect hotel rules and other guests.",
    ],
  },
  {
    number: 5,
    title: "Vehicle and Bike Safety",
    points: [
      "A valid driving licence is mandatory for anyone operating a rented bike.",
      "Helmets must be worn as required by law and rental conditions.",
      "Participants must follow traffic laws and safe riding practices.",
      "Traffic fines, penalties, damage caused by negligence and applicable rental charges are the responsibility of the participant.",
      "Security deposits and rental conditions will be communicated before confirmation.",
      "Participants must not allow unauthorised individuals to operate the rented vehicle.",
    ],
  },
  {
    number: 6,
    title: "Behaviour and Responsibility",
    points: [
      "Participants must behave respectfully towards other creators, organisers, service providers and local communities.",
      "Harassment, abusive behaviour, illegal activities or serious misconduct will not be tolerated.",
      "Alcohol or prohibited substances must not be used during programme activities where prohibited by the programme rules or applicable law.",
      "Through Vacations may remove a participant from the programme for serious misconduct, subject to applicable terms and safety requirements.",
    ],
  },
  {
    number: 7,
    title: "Content Creation and Photography",
    points: [
      "Participants must create original content.",
      "Copyrighted music, images or footage must not be used without appropriate permission or licence.",
      "Participants must respect the privacy of other guests and local residents.",
      "Obtain consent before filming or publishing identifiable footage of other participants or individuals where appropriate.",
      "Do not misrepresent the programme or publish knowingly false information.",
    ],
  },
  {
    number: 8,
    title: "Content Deliverables",
    points: [
      "Selected creators must complete the deliverables agreed before registration.",
      "Content formats and submission deadlines will be communicated in advance.",
      "Any reposting, advertising, editing, licensing or extended commercial use of creator content must follow separately agreed usage terms.",
    ],
  },
  {
    number: 9,
    title: "Expenses and Exclusions",
    points: [
      "Personal expenses and services not included in the confirmed package are the participant's responsibility.",
      "Any additional charges must be communicated clearly before the participant agrees to them.",
    ],
  },
  {
    number: 10,
    title: "Cancellation and Changes",
    points: [
      "Cancellation, refund, rescheduling and replacement rules will be shared in the individual programme terms before payment or confirmation.",
      "Any changes made by the participant must be communicated to Through Vacations.",
      "Force majeure, weather conditions, supplier restrictions and other operational circumstances may require programme changes.",
    ],
  },
  {
    number: 11,
    title: "Certificate",
    points: [
      "Participation certificates may be issued to eligible participants who complete the programme requirements.",
      "Certificate eligibility and conditions will be communicated for each programme.",
    ],
  },
  {
    number: 12,
    title: "Final Authority",
    points: [
      "Through Vacations reserves the right to manage programme operations, verify applications, make selection decisions and take reasonable action to protect participant safety and programme standards, subject to applicable law and the published terms.",
    ],
  },
];

export const CREATOR_PROGRAMME_FAQS: Array<{ q: string; a: string }> = [
  {
    q: "What is the Through Vacations Creator Programme?",
    a: "It is a travel and content creation programme that brings creators and travel enthusiasts together to explore destinations and create travel-related content.",
  },
  {
    q: "Who can apply?",
    a: "Anyone aged 18 or above who is interested in travel and content creation and meets the programme requirements can apply.",
  },
  {
    q: "Do I need a minimum number of followers?",
    a: "No fixed follower count is required unless a particular opportunity specifies otherwise. Content quality, creativity and engagement may be considered.",
  },
  {
    q: "Is Instagram compulsory?",
    a: "No. Applicants can submit an active Instagram, YouTube, Facebook or other relevant social media profile.",
  },
  {
    q: "Is applying free?",
    a: "Application charges, if any, will be clearly mentioned on the relevant programme page. Applying does not automatically confirm participation.",
  },
  {
    q: "Does submitting the application guarantee selection?",
    a: "No. Every application is reviewed based on the requirements of the specific programme.",
  },
  {
    q: "What is an Application Token?",
    a: "It is a unique number generated after successful submission. It can be used to track the application status.",
  },
  {
    q: "How will I know if I am selected?",
    a: "Selected applicants will be contacted through their registered email address or WhatsApp number.",
  },
  {
    q: "Are travel and accommodation expenses covered?",
    a: "Inclusions differ for each opportunity. The final package details and any participation fee will be communicated before registration.",
  },
  {
    q: "Can beginners apply?",
    a: "Yes. Beginners with genuine interest and creativity are welcome to apply.",
  },
  {
    q: "Can I apply for multiple destinations?",
    a: "Yes, subject to the application options and availability of each programme.",
  },
  {
    q: "Will I receive a participation certificate?",
    a: "Eligible participants who complete the programme requirements may receive a certificate.",
  },
  {
    q: "Can I check my application status?",
    a: "Yes. Use the Track Your Application page with your token number and registered contact verification.",
  },
  {
    q: "Will Through Vacations use my content?",
    a: "Any reposting or promotional use must follow the separate media consent and usage terms agreed with the creator.",
  },
];
