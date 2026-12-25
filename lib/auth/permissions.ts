import type { AdminSectionId } from "@/lib/travel/admin-sections";

/** Everything that is not open to the whole team. Safe to import in the browser; the server does the refusing. */
export const PERMISSIONS = {
  costs: { label: "See costs and profit", about: "Supplier prices, markup, profit, suppliers and the private note in quotations and vouchers." },
  delete: { label: "Delete things", about: "Quotations, vouchers, payments and group trips. Deleting can't be undone." },
  website: { label: "Change the website", about: "Tour packages, website content, banner, reviews and theme." },
  marketing: { label: "Email campaigns and creators", about: "Send emails to customer lists and manage the creators programme." },
  reports: { label: "See business totals", about: "Money received, website visitors, and downloading customer and booking lists." },
  settings: { label: "Document settings", about: "Company details, terms, notes, numbering and saved hotels for quotations." },
  bank: { label: "Bank details", about: "The account and UPI ID customers pay to." },
  team: { label: "Team and history", about: "Add or remove people, and see what everyone did." },
} as const;
export type Permission = keyof typeof PERMISSIONS;

/** What an owner can switch on for one member of staff. The rest comes only with a role. */
export const STAFF_EXTRAS = ["costs", "delete", "website", "marketing", "reports"] as const satisfies Permission[];
export type StaffExtra = (typeof STAFF_EXTRAS)[number];

export const ROLES = {
  owner: { label: "Owner", about: "Everything, including the team and bank details." },
  manager: { label: "Manager", about: "Everything except the team and bank details." },
  staff: { label: "Staff", about: "Bookings, enquiries, customers, group trips, quotations and vouchers." },
} as const;
export type Role = keyof typeof ROLES;

const ALL = Object.keys(PERMISSIONS) as Permission[];
export function permissionsOf(role: Role, extra: readonly string[] = []): Permission[] {
  if (role === "owner") return ALL;
  if (role === "manager") return ALL.filter((p) => p !== "team" && p !== "bank");
  return STAFF_EXTRAS.filter((p) => extra.includes(p));
}

export type TeamMember = { email: string; name: string; role: Role; can: Permission[] };

/** Pages that need more than being in the team. */
export const SECTION_NEEDS: Partial<Record<AdminSectionId, Permission>> = {
  analytics: "reports", creators: "marketing", broadcasts: "marketing", reviews: "website", banner: "website", themes: "website", packages: "website", cms: "website",
  "document-settings": "settings", team: "team",
};
export const canOpen = (can: readonly Permission[], section: AdminSectionId) => {
  const needed = SECTION_NEEDS[section];
  return !needed || can.includes(needed);
};
