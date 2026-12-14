-- Through Vacations Creator Programme (Phase 1)
-- Supports multi-batch creator opportunities, atomic TV-CR-YYYY-NNNN tokens,
-- applicant CRM, registration/payment tracking, content deliverables,
-- immutable status audit trail, and notification delivery/retry logs.

CREATE TABLE IF NOT EXISTS creator_batches (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  destination TEXT NOT NULL,
  duration_label TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'upcoming', 'closed')),
  travel_dates_label TEXT NOT NULL DEFAULT 'To be announced',
  participation_fee_inr INTEGER,
  fee_display_text TEXT NOT NULL DEFAULT 'To be announced for each batch',
  summary TEXT NOT NULL DEFAULT '',
  highlights_json TEXT NOT NULL DEFAULT '[]',
  experiences_json TEXT NOT NULL DEFAULT '[]',
  welcome_kit_json TEXT NOT NULL DEFAULT '[]',
  exclusions_json TEXT NOT NULL DEFAULT '[]',
  max_seats INTEGER,
  featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS creator_token_counters (
  year INTEGER PRIMARY KEY,
  last_seq INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS creator_applications (
  id TEXT PRIMARY KEY,
  token TEXT NOT NULL UNIQUE,
  batch_id TEXT REFERENCES creator_batches(id) ON DELETE SET NULL,
  programme_name TEXT NOT NULL DEFAULT 'Through Vacations Creator Programme',

  -- Personal Information
  full_name TEXT NOT NULL,
  dob TEXT NOT NULL,
  age_at_apply INTEGER NOT NULL CHECK (age_at_apply >= 18),
  gender TEXT NOT NULL DEFAULT '',
  mobile_raw TEXT NOT NULL,
  mobile_norm TEXT NOT NULL,
  whatsapp_raw TEXT NOT NULL,
  whatsapp_norm TEXT NOT NULL,
  email_raw TEXT NOT NULL,
  email_norm TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'India',

  -- Social Media Profiles
  socials_json TEXT NOT NULL DEFAULT '{}',
  primary_platform TEXT NOT NULL DEFAULT '',
  max_followers INTEGER NOT NULL DEFAULT 0,

  -- Creator Information
  categories_json TEXT NOT NULL DEFAULT '[]',
  experience_level TEXT NOT NULL,
  sample_links_json TEXT NOT NULL DEFAULT '[]',
  motivation TEXT NOT NULL,
  comfortable_reels INTEGER NOT NULL DEFAULT 1,

  -- Travel Preferences
  preferred_destination TEXT NOT NULL,
  preferred_month TEXT NOT NULL,
  comfortable_group INTEGER NOT NULL DEFAULT 1,
  has_two_wheeler_licence TEXT NOT NULL DEFAULT 'not_applicable'
    CHECK (has_two_wheeler_licence IN ('yes', 'no', 'not_applicable')),
  interested_community_activity INTEGER NOT NULL DEFAULT 1,

  -- Emergency Contact & Additional Info
  emergency_name TEXT NOT NULL,
  emergency_relation TEXT NOT NULL,
  emergency_phone TEXT NOT NULL,
  additional_notes TEXT NOT NULL DEFAULT '',
  referral_source TEXT NOT NULL DEFAULT '',

  -- Consent & Declarations
  declarations_accepted_at TEXT NOT NULL,
  media_consent_opt_in INTEGER NOT NULL DEFAULT 0,
  media_consent_updated_at TEXT,

  -- Workflow & Admin CRM
  status TEXT NOT NULL DEFAULT 'application_received'
    CHECK (status IN (
      'application_received',
      'under_review',
      'shortlisted',
      'selected',
      'not_selected',
      'registration_pending',
      'registration_confirmed',
      'completed',
      'withdrawn'
    )),
  public_message TEXT NOT NULL DEFAULT '',
  internal_notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_creator_apps_status_created
  ON creator_applications (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_creator_apps_destination
  ON creator_applications (preferred_destination);
CREATE INDEX IF NOT EXISTS idx_creator_apps_email_norm
  ON creator_applications (email_norm);
CREATE INDEX IF NOT EXISTS idx_creator_apps_mobile_norm
  ON creator_applications (mobile_norm);
CREATE INDEX IF NOT EXISTS idx_creator_apps_token_email
  ON creator_applications (token, email_norm);
CREATE INDEX IF NOT EXISTS idx_creator_apps_token_mobile
  ON creator_applications (token, mobile_norm);

CREATE TABLE IF NOT EXISTS creator_registrations (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL UNIQUE REFERENCES creator_applications(id) ON DELETE CASCADE,
  batch_id TEXT REFERENCES creator_batches(id) ON DELETE SET NULL,
  programme_batch_label TEXT NOT NULL DEFAULT '',
  confirmed_travel_dates TEXT NOT NULL DEFAULT '',
  participation_fee_inr INTEGER NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'not_applicable'
    CHECK (payment_status IN ('not_applicable', 'pending', 'partial', 'paid', 'refunded')),
  amount_received_inr INTEGER NOT NULL DEFAULT 0,
  balance_amount_inr INTEGER NOT NULL DEFAULT 0,
  payment_reference TEXT NOT NULL DEFAULT '',
  confirmed_at TEXT,
  voucher_code TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS creator_deliverables (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL UNIQUE REFERENCES creator_applications(id) ON DELETE CASCADE,
  agreed_deliverables_text TEXT NOT NULL DEFAULT 'At least 1 Instagram Reel (or short-form video) + 3 Instagram Stories tagging @throughvacations',
  reel_links_json TEXT NOT NULL DEFAULT '[]',
  stories_completed INTEGER NOT NULL DEFAULT 0,
  submission_deadline TEXT NOT NULL DEFAULT '',
  content_received_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (content_received_status IN ('pending', 'partial', 'received')),
  content_approval_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (content_approval_status IN ('pending', 'changes_requested', 'approved')),
  media_usage_consent INTEGER NOT NULL DEFAULT 0,
  participation_completed INTEGER NOT NULL DEFAULT 0,
  certificate_code TEXT NOT NULL DEFAULT '',
  certificate_issued_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE IF NOT EXISTS creator_status_audit (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL REFERENCES creator_applications(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  changed_by_email TEXT NOT NULL,
  public_message TEXT NOT NULL DEFAULT '',
  internal_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_creator_audit_app_created
  ON creator_status_audit (application_id, created_at DESC);

CREATE TABLE IF NOT EXISTS creator_notification_logs (
  id TEXT PRIMARY KEY,
  application_id TEXT NOT NULL REFERENCES creator_applications(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'whatsapp')),
  template_key TEXT NOT NULL,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed', 'manual_ready')),
  provider_ref TEXT,
  error_message TEXT,
  attempts INTEGER NOT NULL DEFAULT 1,
  last_attempt_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_creator_notifs_app
  ON creator_notification_logs (application_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_creator_notifs_status
  ON creator_notification_logs (status, last_attempt_at DESC);

-- Seed Featured Creator Experience: Pondicherry 1N/2D
INSERT OR IGNORE INTO creator_batches (
  id, slug, title, destination, duration_label, status,
  travel_dates_label, participation_fee_inr, fee_display_text, summary,
  highlights_json, experiences_json, welcome_kit_json, exclusions_json,
  max_seats, featured
) VALUES (
  'batch-pondicherry-1n2d',
  'pondicherry-1n2d',
  'Explore Pondicherry | Creator Group Experience',
  'Pondicherry',
  '1 Night / 2 Days',
  'open',
  'To be announced for each batch',
  NULL,
  'To be announced for each batch',
  'Experience the charm of Pondicherry through a specially organised creator group trip.',
  '["1-night shared accommodation","Welcome drink on arrival","1 breakfast","1 group dinner","Drinking water during the programme, as specified","2-day bike rental, subject to availability and eligibility","Helmet and basic bike assistance","Suggested sightseeing route","Creator welcome kit","Group photography opportunities","Creator networking and community activities","Participation certificate for eligible participants"]',
  '["White Town exploration","French Colony heritage walk","Rock Beach visit","Sunrise experience","Auroville visit, subject to access and applicable entry requirements","Group photography sessions","Organised beach clean-up or community activity, where scheduled"]',
  '["Through Vacations sunglasses","Branded water bottle","Tote bag","Creator ID card","Travel sticker pack","Welcome note"]',
  '["Travel to and from Pondicherry is not included unless specifically mentioned","Lunch is not included unless specifically mentioned","Bike fuel is not included unless specifically mentioned","Bike security deposit, damage charges, traffic fines and penalties are the participant''s responsibility","Entry tickets and paid activities are excluded unless specified","Personal expenses are not included","Any service not specifically listed in the confirmed package is excluded","Bike rental is subject to availability, valid driving licence and rental provider conditions","The final package price, dates and inclusions will be communicated before registration confirmation"]',
  20,
  1
);
