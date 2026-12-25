export const ADMIN_SECTION_IDS = [
  "overview",
  "analytics",
  "bookings",
  "invoices",
  "events",
  "calendar",
  "users",
  "creators",
  "broadcasts",
  "reviews",
  "enquiries",
  "banner",
  "themes",
  "packages",
  "cms",
  "quote-builder",
  "hotel-quotations",
  "hotel-vouchers",
  "transport-quotations",
  "transport-vouchers",
  "activity-quotations",
  "activity-vouchers",
  "flight-quotations",
  "train-quotations",
  "tickets",
  "document-settings",
  "team",
] as const;

export type AdminSectionId = (typeof ADMIN_SECTION_IDS)[number];

const SECTION_SET = new Set<string>(ADMIN_SECTION_IDS);

export function isAdminSectionId(value: string | undefined | null): value is AdminSectionId {
  return Boolean(value && SECTION_SET.has(value));
}

export function adminSectionHref(section: AdminSectionId): string {
  return section === "overview" ? "/admin/website" : `/admin/website/${section}`;
}

export function adminSectionFromPathname(pathname: string | null): AdminSectionId {
  if (!pathname) return "overview";
  const match = pathname.match(/^\/admin\/website(?:\/([^/?#]+))?/);
  const slug = match?.[1];
  return isAdminSectionId(slug) ? slug : "overview";
}
