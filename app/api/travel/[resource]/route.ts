import type { z } from "zod";
import type { Permission } from "@/lib/auth/permissions";
import { getAuthEnv, getServerSession } from "@/lib/auth/server";
import { fixedOwners, getTeamMember, isTeamMember, notAllowed, requireTeam } from "@/lib/auth/team";
import { clearCatalogCache, getPackage, mergeWithStaticPackages, shownPrice, withoutUnchangedPackages } from "@/lib/data/packages";
import { packages as defaultPackages } from "@/lib/mock/packages";
import { branchForCity } from "@/lib/site";
import type { Booking, Enquiry } from "@/lib/types";
import { logActivity } from "@/lib/travel/activity";
import { ACHIEVEMENT_SLUGS, evaluateAchievementsForUser, evaluateSeasonalCheckIn } from "@/lib/travel/achievements";
import { cmsWriteInput, packagesWriteInput } from "@/lib/travel/admin-schemas";
import { chosenPlan, describeTripIssue, holdEnded, invoiceNumberOf, paymentSummary, referenceFromInvoice, renumberDays, sharedTripDetails } from "@/lib/travel/booking";
import {
  chatMessages, chatThreads, createCustomerReview, departureBookings, departures, getActiveDepartureHold, getCmsCollection,
  getCustomersDirectory, getDeparture, getRequestByReference, getRequestTravelerId, getStoredPackages,
  getUserAchievements, getUserProfile, getUserSaved, getUserSubmittedReviews, grantAchievement, insertRequest, markAchievementSeen, matchStatusToPayments,
  mergeUserSaved, messageInsert, normalizeContact, previousSubmission, readRequest, recordPayment,
  removePayment, requests, revokeAchievement, saveCmsCollection, saveDeparture, saveStoredPackages,
  saveTripMeta, saveUserProfile, stopTripBanner, toggleUserSaved, travelDb, updateRequestStatus,
} from "@/lib/travel/db";
import { formatDay } from "@/lib/travel/dates";
import { bannerForVisitors, describeGroupTripIssue, isLive, MAX_ONLINE_SEATS, seatShortage } from "@/lib/travel/group-trips";
import { runExpiredHoldCheck, type HoldMonitorEnv } from "@/lib/travel/hold-monitor";
import { signInvoiceCode, verifyInvoiceSig } from "@/lib/travel/invoice-sig";
import { dispatchLeadNotifications, dispatchPaidInvoiceEmail, dispatchReviewSubmittedEmail, dispatchTripUpdateEmail } from "@/lib/travel/notify";
import {
  bookingInput, chatInput, customerReviewInput, departureInput, paymentCreateInput, profileUpdateInput,
  quoteInput, referenceInput, sendInvoiceInput, statusInput, teamChatInput, tripMetaUpdateInput,
} from "@/lib/travel/schemas";
import { indiaDate, requestStatusLabels, type CmsKey, type FloatingBannerConfig, type TravelRequest } from "@/lib/travel/types";
import { getCreatorApplicationsForUser } from "@/lib/creators/db";
import { formatINR, siteUrl } from "@/lib/site";

type Context = RouteContext<"/api/travel/[resource]">;
const output = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const error = (message: string, status = 400) => output({ error: message }, status);
const unavailable = () => error("The travel desk is temporarily unavailable. Please try again shortly.", 503);
const notFound = () => error("This item could not be found.", 404);
const staffResources = ["schedule", "requests", "request", "trip-details", "payments", "send-invoice", "customers", "customer-trips", "departure-bookings", "inbox", "reply", "hold-check"];
/** Changes that need more than being in the team. */
const WRITE_NEEDS: Record<string, Permission> = { cms: "website", packages: "website" };
const CMS_NAMES: Record<CmsKey, string> = {
  packages: "the tour packages", offers: "the offers", announcement: "the announcement", floating_banner: "the floating banner", faqs: "the questions and answers",
  stories: "the journal", gallery: "the gallery", settings: "the website contact details", theme: "the website theme",
};
const CMS_KEYS: CmsKey[] = ["packages", "offers", "announcement", "floating_banner", "faqs", "stories", "gallery", "settings", "theme"];

function isCmsKey(v: string | null): v is CmsKey {
  return Boolean(v && CMS_KEYS.includes(v as CmsKey));
}

const cmsFieldNames: Record<string, string> = {
  title: "title", detail: "message", description: "description", href: "link", cta: "button text", date: "date", src: "photo", image: "photo",
  price: "price", was: "old price", validUntil: "valid until date", packageSlug: "holiday", slug: "web address", q: "question", a: "answer",
  topic: "topic", body: "story text", kicker: "small heading", read: "reading time", location: "location", email: "email", phone: "phone",
  whatsapp: "WhatsApp number", instagram: "Instagram link", badge: "badge", ctaLabel: "button text", captions: "photo captions",
};

/** Names the entry and field at fault, e.g. "Item 3, link: Use a same-site path beginning with /." */
function describeCmsIssue(issue?: { path: PropertyKey[]; message: string }): string {
  const item = issue?.path.find((part) => typeof part === "number");
  const field = issue?.path.filter((part) => typeof part === "string").map((part) => cmsFieldNames[part as string]).findLast(Boolean);
  const where = [typeof item === "number" ? `Item ${item + 1}` : "", field ?? ""].filter(Boolean).join(", ");
  return where ? `${where}: ${issue!.message}` : "Some of these details can't be saved. Check each field and try again.";
}

function failed(cause: unknown, team = false) {
  const message = cause instanceof Error ? cause.message : "";
  if (team && message.includes("travel_capacity")) return error("There aren't enough seats left on this trip, so nothing was changed. Free some seats or raise the number of seats first.", 409);
  if (team && message.includes("travel_requests_one_active_per_departure")) return error("This customer already has another active booking on the same trip, so nothing was changed.", 409);
  if (message.includes("travel_capacity")) return error("There aren't enough available seats left for this request. Refresh to see the latest availability.", 409);
  if (message.includes("travel_requests_one_active_per_departure")) return error("You already have seats blocked on this upcoming trip. Check your Profile or message us on WhatsApp to adjust your seats.", 409);
  if (message.includes("travel_testimonials_booking_ref_uidx")) return error("You have already submitted a review for this trip.", 409);
  if (message.includes("travel_departure_in_use")) return error("People have booked this trip, so its package and leaving day can't change. Copy the trip for the new date instead.", 409);
  if (message.includes("FOREIGN KEY constraint failed")) return error("This trip has bookings, so it can't be deleted. Hide it to take it off the website.", 409);
  console.error("Travel API request failed", cause);
  return unavailable();
}

function offset(url: URL) {
  const value = Number(url.searchParams.get("offset"));
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

// Both endpoints store an entire collection in one D1 row.
const maxAdminWriteBytes = 1_500_000;

async function readAdminWrite(request: Request): Promise<unknown> {
  if (!request.body) return null;
  let size = 0;
  const limited = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      size += chunk.byteLength;
      if (size > maxAdminWriteBytes) {
        controller.error(new RangeError("CMS payload exceeds 1.5 MB."));
        return;
      }
      controller.enqueue(chunk);
    },
  }));
  try {
    return await new Response(limited).json();
  } catch (cause) {
    return cause instanceof RangeError ? error(cause.message, 413) : null;
  }
}

export async function GET(request: Request, { params }: Context) {
  const { resource } = await params;
  const url = new URL(request.url);
  try {
    if (resource === "departures") return output(await departures(await travelDb(), indiaDate()));
    if (resource === "verify-invoice") {
      const raw = (url.searchParams.get("code") ?? "").trim().toUpperCase();
      const sig = (url.searchParams.get("sig") ?? "").trim();
      const phoneLast4 = (url.searchParams.get("phoneLast4") ?? "").replace(/\D/g, "");
      if (!raw || raw.length < 4 || raw.length > 40) return output({ verified: false });
      const normalizedRef = referenceFromInvoice(raw);
      const invoiceNumber = invoiceNumberOf(normalizedRef);

      const sigValid = sig ? await verifyInvoiceSig(invoiceNumber, sig) : false;
      if (!sigValid && phoneLast4.length !== 4) {
        return output({ verified: false });
      }

      const found = await getRequestByReference(await travelDb(), normalizedRef, false);
      if (!found) return output({ verified: false });
      const isBooking = found.kind === "booking";
      const contact = isBooking ? found.row.lead : found.row;

      if (!sigValid) {
        const storedDigits = (contact.phone || "").replace(/\D/g, "");
        if (storedDigits.length < 4 || storedDigits.slice(-4) !== phoneLast4) {
          return output({ verified: false });
        }
      }

      const name = (contact.name || "Traveller").trim();
      const maskedName =
        name.length <= 3
          ? `${name[0] ?? "*"}***`
          : `${name.slice(0, 2)}${"*".repeat(Math.min(5, Math.max(2, name.length - 3)))}${name.slice(-1)}`;
      const payments = found.payments ?? [];
      const { paid, total, balance, paidInFull } = paymentSummary(found);
      const lastDate = payments.length > 0 ? payments[payments.length - 1].createdAt : found.row.createdAt;
      return output({
        verified: true,
        invoiceNumber,
        reference: found.row.reference,
        travellerMasked: maskedName,
        tripTitle: isBooking ? found.row.packageTitle : found.row.destinations,
        startDate: isBooking ? found.row.startDate : found.row.dates,
        status: found.row.status,
        statusLabel: found.row.status === "paid" ? "Paid · Ready for trip" : requestStatusLabels[found.row.status],
        paidInFull,
        total,
        paid,
        balance,
        receiptCount: payments.length,
        issuedAt: lastDate,
      });
    }
    if (resource === "packages") {
      const team = await isTeamMember((await getServerSession())?.user);
      const stored = await getStoredPackages(await travelDb());
      const all = stored ? mergeWithStaticPackages(stored) : defaultPackages;
      return output(team ? all : all.filter((p) => p.published));
    }
    if (resource === "cms") {
      const key = url.searchParams.get("key");
      if (!isCmsKey(key)) return error("Invalid CMS collection key.");
      const member = await getTeamMember((await getServerSession())?.user);
      const team = Boolean(member);
      const db = await travelDb();
      const data = await getCmsCollection(db, key);
      let visitorData = team ? null : filterPublicCms(key, data);
      if (key === "floating_banner" && visitorData) {
        const banner = visitorData as FloatingBannerConfig;
        if (banner.departureId) visitorData = bannerForVisitors(banner, await getDeparture(db, banner.departureId), indiaDate());
      }
      return output({
        key,
        data: team ? data : visitorData,
        ...(key === "theme" ? { isAdmin: Boolean(member?.can.includes("website")) } : {}),
      });
    }

    const session = await getServerSession();
    const userId = session?.user?.id ?? null;
    if (!userId) return error("Sign in to continue.", 401);
    if (staffResources.includes(resource) && !(await isTeamMember(session?.user))) return error("This page is for the Through Vacations team.", 403);

    const db = await travelDb();
    switch (resource) {
      case "account": {
        await evaluateSeasonalCheckIn(db, userId);
        const [feed, profile, achievements, reviewedBookings] = await Promise.all([
          requests(db, userId, offset(url), false),
          getUserProfile(db, userId),
          getUserAchievements(db, userId),
          getUserSubmittedReviews(db, userId),
        ]);
        const creatorInfo = await getCreatorApplicationsForUser(db, session?.user?.emailVerified ? session.user.email : null);
        return output({
          ...feed,
          team: await isTeamMember(session?.user),
          profile,
          achievements,
          reviewedBookings,
          creatorApplications: creatorInfo.applications,
          isPartneredCreator: creatorInfo.isPartneredCreator,
        });
      }
      case "saved": return output({ slugs: await getUserSaved(db, userId) });
      case "achievements": {
        await evaluateSeasonalCheckIn(db, userId);
        return output({ achievements: await getUserAchievements(db, userId) });
      }
      case "my-hold": {
        const departureId = url.searchParams.get("departureId");
        if (!departureId) return output({ hold: null });
        const hold = await getActiveDepartureHold(db, userId, departureId);
        const profile = await getUserProfile(db, userId);
        return output({ hold, profile });
      }
      case "profile": return output(await getUserProfile(db, userId));
      case "my-invoice": {
        const ref = url.searchParams.get("reference");
        if (!ref) return notFound();
        const team = await isTeamMember(session?.user);
        const ownerId = await getRequestTravelerId(db, ref);
        if (!team && ownerId !== userId) return error("You do not have access to this invoice.", 403);
        const found = await getRequestByReference(db, ref, false);
        if (!found) return notFound();
        if (!team && !paymentSummary(found).paidInFull) return error("Your invoice will be available once payment is completed in full.", 403);
        const invoiceNumber = invoiceNumberOf(found.row.reference);
        const invoiceVerifySig = await signInvoiceCode(invoiceNumber).catch(() => undefined);
        return output({ ...found, invoiceVerifySig });
      }
      case "chat": return output(await chatMessages(db, userId));
      case "schedule": return output(await departures(db));
      case "requests": return output(await requests(db, undefined, offset(url), true));
      case "request": {
        const ref = url.searchParams.get("reference");
        if (!ref) return notFound();
        const found = await getRequestByReference(db, ref, true);
        if (!found) return notFound();
        const invoiceNumber = invoiceNumberOf(found.row.reference);
        const invoiceVerifySig = await signInvoiceCode(invoiceNumber).catch(() => undefined);
        return output({ ...found, invoiceVerifySig });
      }
      case "customers": {
        const [page, staff] = await Promise.all([getCustomersDirectory(db, offset(url)), teamEmails(db)]);
        return output({ ...page, customers: page.customers.map((c) => ({ ...c, team: staff.has(c.email.toLowerCase()) })) });
      }
      case "customer-trips": {
        const id = url.searchParams.get("id");
        return id ? output(await requests(db, id, 0, true)) : notFound();
      }
      case "departure-bookings": {
        const id = url.searchParams.get("id");
        return id ? output(await departureBookings(db, id, offset(url))) : notFound();
      }
      case "inbox": return output(await chatThreads(db, offset(url)));
      case "reply": {
        const travelerId = url.searchParams.get("traveler");
        return travelerId ? output(await chatMessages(db, travelerId)) : notFound();
      }
      default: return notFound();
    }
  } catch (cause) {
    return failed(cause);
  }
}

export async function POST(request: Request, { params }: Context) {
  const { resource } = await params;
  if (!request.headers.get("content-type")?.startsWith("application/json")) return error("Send a JSON request.", 415);
  const adminWrite = resource === "cms" || resource === "packages";
  let body: unknown = adminWrite ? null : await request.json().catch(() => null);

  try {
    if (resource === "lookup") {
      const input = referenceInput.safeParse(body);
      if (!input.success) return error("Enter the reference and phone number or email used on the request.");
      const contact = normalizeContact(input.data.contact);
      if (contact.length < 7) return notFound();
      const db = await travelDb();
      const row = await db.prepare("SELECT * FROM travel_requests WHERE reference = ? AND (email = ? OR phone = ?)")
        .bind(input.data.reference.toUpperCase(), contact, contact).first<Parameters<typeof readRequest>[0]>();
      if (!row) return notFound();
      const full = await getRequestByReference(db, row.reference, false);
      return full ? output(full) : notFound();
    }

    const session = await getServerSession();
    const userId = session?.user?.id ?? null;
    if (!userId && resource !== "quote") return error("Please sign in to block seats or book a trip.", 401);

    const teamOnly = [...staffResources, "packages", "cms", "achievements"];
    const member = teamOnly.includes(resource) ? await getTeamMember(session?.user) : null;
    if (teamOnly.includes(resource) && !member) return error("This page is for the Through Vacations team.", 403);
    if (member && WRITE_NEEDS[resource] && !member.can.includes(WRITE_NEEDS[resource])) return notAllowed();
    if (adminWrite) {
      body = await readAdminWrite(request);
      if (body instanceof Response) return body;
    }

    const db = await travelDb();
    switch (resource) {
      case "achievement-seen": {
        if (!body || typeof body !== "object") return error("Invalid achievement action.");
        const { action, slug } = body as { action?: string; slug?: string };
        if ((action !== "notify" && action !== "reveal") || !slug || !ACHIEVEMENT_SLUGS.has(slug)) {
          return error("Invalid achievement action.");
        }
        return (await markAchievementSeen(db, userId!, slug, action)) ? output({ ok: true }) : notFound();
      }
      case "booking": {
        const input = bookingInput.safeParse(body);
        if (!input.success) return error(input.error.issues[0]?.message ?? "Check the booking details.");
        if (input.data.departureId && !input.data.rulesAccepted) {
          return error("Please agree to the trip rules & conditions before blocking seats.");
        }
        const verifiedCustomerEmail =
          session?.user?.email && session.user.emailVerified ? session.user.email : undefined;
        if (
          input.data.lead.email &&
          (!verifiedCustomerEmail || input.data.lead.email.toLowerCase() !== verifiedCustomerEmail.toLowerCase())
        ) {
          return error("Booking contact email must match your signed-in account email.");
        }
        const previous = await previousSubmission(db, input.data.requestKey, userId, "booking");
        if (previous) return output(previous.row);

        if (userId && input.data.departureId) {
          const activeHold = await getActiveDepartureHold(db, userId, input.data.departureId);
          if (activeHold) {
            return error("You already have seats blocked on this upcoming trip. View your booking in Profile or message us on WhatsApp.", 409);
          }
        } else if (userId) {
          const activeCustomCount = await db
            .prepare("SELECT COUNT(*) AS cnt FROM travel_requests WHERE traveler_id = ? AND departure_id IS NULL AND status IN ('new', 'contacted')")
            .bind(userId)
            .first<{ cnt: number }>();
          if ((activeCustomCount?.cnt ?? 0) >= 5) {
            return error("You already have several open trip requests. Please wait for our desk to follow up before submitting another.", 429);
          }
        }

        const booking = await makeBooking(input.data, db);
        if (booking instanceof Response) return booking;
        const created = await insertRequest(db, booking, input.data.requestKey, userId, indiaDate());
        if (created.meta.changes) {
          if (userId && !input.data.pass && (input.data.lead.phone || input.data.lead.city)) {
            const existingProfile = await getUserProfile(db, userId);
            const nextPhone = existingProfile.phone || input.data.lead.phone;
            const nextCity = existingProfile.city || input.data.lead.city;
            if (nextPhone !== existingProfile.phone || nextCity !== existingProfile.city) {
              await saveUserProfile(db, userId, nextPhone, nextCity).catch(() => {});
            }
          }
          const seats = booking.row.adults + booking.row.children;
          const isSeatHold = Boolean(booking.departureId);
          const detailsLines = [
            `Traveller type: ${booking.row.travellerType ?? "Standard"}${booking.row.sharingPreference ? ` (${booking.row.sharingPreference})` : ""}`,
            `Seats / Travellers: ${seats} (${booking.row.adults} adult${booking.row.adults > 1 ? "s" : ""}${booking.row.children ? `, ${booking.row.children} child${booking.row.children > 1 ? "ren" : ""}` : ""})`,
            `Start date: ${booking.row.startDate}`,
            ...(booking.row.lead.city ? [`From city: ${booking.row.lead.city}`] : []),
            ...(booking.row.notes ? [`Notes: ${booking.row.notes}`] : []),
          ];
          await dispatchLeadNotifications({
            kind: isSeatHold ? "seat_hold" : "booking",
            reference: booking.row.reference,
            customerName: booking.row.lead.name,
            customerEmail: verifiedCustomerEmail,
            customerPhone: booking.row.lead.phone,
            summary: isSeatHold
              ? `${seats} seat${seats > 1 ? "s" : ""} blocked for ${booking.row.packageTitle} (${booking.row.startDate})`
              : `${booking.row.packageTitle} · ${booking.row.startDate} (${seats} traveller${seats > 1 ? "s" : ""})`,
            detailsLines,
            whatsappMessage: isSeatHold
              ? `Hi Through Vacations! I just blocked ${seats} seat(s) for ${booking.row.packageTitle} (${booking.row.startDate}). Ref: ${booking.row.reference}. Traveller type: ${booking.row.travellerType ?? "Solo"}. Let's finalize details & payment!`
              : `Hi Through Vacations! I booked ${booking.row.packageTitle} starting ${booking.row.startDate} for ${seats} traveller(s) (${booking.row.travellerType ?? "Standard"}). Ref: ${booking.row.reference}.`,
          });
          return output(booking.row, 201);
        }
        const saved = await previousSubmission(db, input.data.requestKey, userId, "booking");
        return saved ? output(saved.row) : error("This departure no longer has enough seats. Refresh to check the latest availability.", 409);
      }
      case "quote": {
        const input = quoteInput.safeParse(body);
        if (!input.success) return error(input.error.issues[0]?.message ?? "Check the quote details.");
        const { requestKey, ...details } = input.data;
        const id = crypto.randomUUID();
        const row: Enquiry = {
          ...details, styles: details.styles as Enquiry["styles"], id, reference: reference("Q", id),
          branch: details.branch ?? branchForCity(details.departureCity), status: "new", internalNotes: "",
          source: "website", createdAt: new Date().toISOString(),
        };
        const saved = await insertRequest(db, { kind: "quote", row, departureId: null }, requestKey, userId, indiaDate());
        if (saved.meta.changes) {
          await dispatchLeadNotifications({
            kind: "quote",
            reference: row.reference,
            customerName: row.name,
            customerEmail: row.email || undefined,
            customerPhone: row.phone,
            summary: `${row.destinations} · ${row.travellers} travellers (${row.dates || "Flexible dates"})`,
          });
          return output(row, 201);
        }
        const previous = await previousSubmission(db, requestKey, userId, "quote");
        return previous ? output(previous.row) : error("Please reopen the request form and try again.", 409);
      }
      case "saved": {
        if (!userId || !body || typeof body !== "object") return error("Invalid saved request.");
        const payload = body as { slug?: string; merge?: string[] };
        if (Array.isArray(payload.merge)) {
          return output({ slugs: await mergeUserSaved(db, userId, payload.merge) });
        }
        if (typeof payload.slug === "string" && /^[a-z0-9-]{1,100}$/.test(payload.slug)) {
          return output({ slugs: await toggleUserSaved(db, userId, payload.slug) });
        }
        return error("Invalid package slug.");
      }
      case "profile": {
        const input = profileUpdateInput.safeParse(body);
        if (!input.success || !userId) return error("Enter a valid phone number and city.");
        await saveUserProfile(db, userId, input.data.phone, input.data.city);
        return output({ ok: true, ...input.data });
      }
      case "review": {
        const input = customerReviewInput.safeParse(body);
        if (!input.success || !userId) return error(input.error?.issues[0]?.message ?? "Please complete your review rating and text.");
        const ref = input.data.reference.toUpperCase();
        const ownerRow = await db
          .prepare("SELECT traveler_id, kind, status, details FROM travel_requests WHERE reference = ?")
          .bind(ref)
          .first<{ traveler_id: string | null; kind: string; status: string; details: string }>();
        if (!ownerRow || ownerRow.traveler_id !== userId || ownerRow.kind !== "booking") {
          return error("We couldn't find that booking on your account.", 404);
        }
        if (ownerRow.status !== "completed") {
          return error("Reviews can be submitted once your trip is marked completed.", 409);
        }
        const booking = JSON.parse(ownerRow.details) as Booking;
        const storedPkgs = await getStoredPackages(db);
        const catalog = storedPkgs ? mergeWithStaticPackages(storedPkgs) : defaultPackages;
        const pkg = catalog.find((p) => p.slug === booking.packageSlug);
        const customerName = session?.user?.name || booking.lead.name || "Traveller";
        const destination = pkg?.destination || booking.packageTitle;
        const tripDuration = pkg?.durationLabel || "";
        const created = await createCustomerReview(db, {
          userId,
          bookingReference: ref,
          customerName,
          destination,
          packageSlug: booking.packageSlug || "",
          tripDuration,
          travelDate: booking.startDate || "",
          rating: input.data.rating,
          quote: input.data.quote,
          photos: input.data.photos,
        });
        await dispatchReviewSubmittedEmail({
          customerName,
          destination,
          bookingReference: ref,
          rating: input.data.rating,
          quote: input.data.quote,
        });
        return output({ ok: true, id: created.id, published: false }, 201);
      }
      case "hold-check": {
        const authEnv = await getAuthEnv();
        const forceEmail = Boolean(body && typeof body === "object" && (body as { forceEmail?: boolean }).forceEmail);
        const result = await runExpiredHoldCheck(authEnv as unknown as HoldMonitorEnv, { forceEmail });
        return output(result);
      }
      case "cms": {
        const input = cmsWriteInput.safeParse(body);
        if (!input.success) return error(describeCmsIssue(input.error.issues[0]));
        const { key, data } = input.data;
        await saveCmsCollection(db, key, data);
        await logActivity(db, member, `Changed ${CMS_NAMES[key]}`);
        return output({ ok: true, key });
      }
      case "achievements": {
        if (!body || typeof body !== "object") return error("Invalid achievement action.");
        const { action, targetUserId, slug } = body as { action?: string; targetUserId?: string; slug?: string };
        if (!targetUserId || !slug || !ACHIEVEMENT_SLUGS.has(slug)) return error("Invalid user or achievement slug.");
        if (!(await db.prepare("SELECT 1 FROM user WHERE id = ?").bind(targetUserId).first())) return error("This customer no longer has an account. Refresh the list.", 404);
        if (action === "revoke") {
          await revokeAchievement(db, targetUserId, slug);
        } else {
          await grantAchievement(db, targetUserId, slug, null, session?.user?.email || "admin");
        }
        await logActivity(db, member, `${action === "revoke" ? "Took back" : "Gave"} the customer achievement “${slug}”`);
        return output({ ok: true, achievements: await getUserAchievements(db, targetUserId) });
      }
      case "schedule": {
        const input = departureInput.safeParse(body);
        if (!input.success) return error(describeGroupTripIssue(input.error.issues[0]));
        const { create, ...trip } = input.data;
        const existing = create ? null : await getDeparture(db, trip.id);
        if (!create && !existing) return error("This trip was deleted, so it can't be saved. Close it and refresh the page.", 404);
        if (trip.startDate < indiaDate() && trip.startDate !== existing?.startDate) return error("The day the trip leaves has already passed. Choose a later day.");
        const short = seatShortage(trip.seatsTotal, trip.seatsBooked, existing?.websiteSeats ?? 0);
        if (short) return error(short, 409);
        const storedPkgs = await getStoredPackages(db);
        const foundPkg = storedPkgs
          ? mergeWithStaticPackages(storedPkgs).find((p) => p.slug === input.data.packageSlug)
          : await getPackage(input.data.packageSlug);
        if (!foundPkg) return error("Choose a valid holiday package.");
        const result = await saveDeparture(db, trip, create);
        if (result === "exists") return error("This trip was already saved. Close it and open it from the list.", 409);
        if (result === "missing") return error("This trip was deleted, so it can't be saved. Close it and refresh the page.", 404);
        if (result === "changed") return error("Someone else saved this trip while you were editing. Check their changes, then save again.", 409);
        await logActivity(db, member, `${create ? "Added" : "Changed"} the ${foundPkg.title} group trip on ${formatDay(trip.startDate)}`);
        const bannerStopped = isLive(trip, indiaDate()) ? false : await stopTripBanner(db, trip.id);
        return output({ trip: await getDeparture(db, trip.id), bannerStopped });
      }
      case "requests": {
        const input = statusInput.safeParse(body);
        if (!input.success) return error("Choose a valid request status.");
        const { reference: ref, status } = input.data;
        const updated = await updateRequestStatus(db, ref, status);
        if (updated && ["confirmed", "paid", "completed"].includes(status)) {
          const tid = await getRequestTravelerId(db, ref);
          if (tid) await evaluateAchievementsForUser(db, tid);
        }
        if (updated) await logActivity(db, member, `Status set to ${requestStatusLabels[status]}`, ref);
        return updated ? output({ ok: true }) : notFound();
      }
      case "trip-details": {
        const input = tripMetaUpdateInput.safeParse(body);
        if (!input.success) {
          const issue = input.error.issues[0];
          return error(issue?.path[0] === "tripDetails" ? describeTripIssue({ ...issue, path: issue.path.slice(1) }) : issue?.path[0] === "internalNotes" ? "Keep the team note under 4,000 characters." : "Some of these details can't be saved. Check them and try again.");
        }
        const existing = await getRequestByReference(db, input.data.reference, true);
        if (!existing) return notFound();
        if (input.data.status && !(await updateRequestStatus(db, input.data.reference, input.data.status))) return notFound();
        await saveTripMeta(db, input.data.reference, {
          confirmedTotal: input.data.confirmedTotal,
          internalNotes: input.data.internalNotes,
          followUp: input.data.followUp,
          tripDetails: input.data.tripDetails ? {
            ...input.data.tripDetails,
            finalItinerary: renumberDays(input.data.tripDetails.finalItinerary),
            updatedAt: new Date().toISOString(),
          } : undefined,
        });
        const { status: newStatus, confirmedTotal, tripDetails, internalNotes, followUp, notifyCustomer } = input.data;
        const edits = [
          newStatus && newStatus !== existing.row.status && `status to ${requestStatusLabels[newStatus]}`,
          confirmedTotal !== undefined && confirmedTotal !== existing.confirmedTotal && `price to ${confirmedTotal === null ? "none" : formatINR(confirmedTotal)}`,
          tripDetails && "trip details", internalNotes !== undefined && "team note", followUp !== undefined && "follow-up day",
        ].filter(Boolean);
        if (edits.length || notifyCustomer) await logActivity(db, member, [edits.length && `Changed ${edits.join(", ")}`, notifyCustomer && "Asked to email the customer"].filter(Boolean).join(". "), existing.row.reference);
        if (input.data.status && ["confirmed", "paid", "completed"].includes(input.data.status)) {
          const tid = await getRequestTravelerId(db, input.data.reference);
          if (tid) await evaluateAchievementsForUser(db, tid);
        }
        const updated = input.data.confirmedTotal !== undefined && !input.data.status
          ? await matchStatusToPayments(db, input.data.reference)
          : await getRequestByReference(db, input.data.reference, true);
        if (input.data.notifyCustomer && updated) {
          const contact = updated.kind === "booking" ? updated.row.lead : updated.row;
          const title = updated.kind === "booking" ? updated.row.packageTitle : updated.row.destinations;
          const { paid: paidSum, total: effectiveTotal, paidInFull: isFullyPaid } = paymentSummary(updated);
          const shared = sharedTripDetails(updated);
          const invoiceSummary =
            input.data.includeInvoice && isFullyPaid
              ? {
                  total: effectiveTotal ?? paidSum,
                  paid: paidSum,
                  invoiceUrl: `${siteUrl}/invoice/${encodeURIComponent(updated.row.reference)}`,
                  payments: updated.payments ?? [],
                }
              : undefined;
          const email = await dispatchTripUpdateEmail({
            customerEmail: contact.email,
            customerName: contact.name,
            reference: updated.row.reference,
            tripTitle: title,
            statusLabel: updated.row.status === "paid" ? "Paid · Ready for the trip" : requestStatusLabels[updated.row.status],
            note: shared?.welcomeNote || undefined,
            detailsShared: Boolean(shared),
            hasAccount: updated.hasAccount,
            invoice: invoiceSummary,
          });
          return output({ ...updated, email });
        }
        return output(updated);
      }
      case "send-invoice": {
        const input = sendInvoiceInput.safeParse(body);
        if (!input.success) return error("Enter a valid booking reference.");
        const existing = await getRequestByReference(db, input.data.reference, true);
        if (!existing) return notFound();
        const contact = existing.kind === "booking" ? existing.row.lead : existing.row;
        const title = existing.kind === "booking" ? existing.row.packageTitle : existing.row.destinations;
        const { paid: paidSum, total: effectiveTotal, paidInFull } = paymentSummary(existing);
        if (!paidInFull) return error("A paid invoice can only be sent once every payment is recorded and nothing is left to pay.", 400);
        const result = await dispatchPaidInvoiceEmail({
          customerEmail: contact.email,
          customerName: contact.name,
          reference: existing.row.reference,
          tripTitle: title,
          hasAccount: existing.hasAccount,
          invoice: {
            total: effectiveTotal ?? paidSum,
            paid: paidSum,
            invoiceUrl: `${siteUrl}/invoice/${encodeURIComponent(existing.row.reference)}`,
            payments: existing.payments ?? [],
          },
        });
        if (!result.sent) return error(result.reason ?? "Could not send paid invoice email.", 400);
        await logActivity(db, member, "Emailed the paid invoice", existing.row.reference);
        return output({ ok: true });
      }
      case "payments": {
        const input = paymentCreateInput.safeParse(body);
        if (!input.success) return error(input.error.issues[0]?.message ?? "Check the payment amount and method.");
        const existing = await getRequestByReference(db, input.data.reference, true);
        if (!existing) return notFound();
        const effectiveTotal =
          input.data.confirmedTotal !== undefined
            ? input.data.confirmedTotal
            : (existing.confirmedTotal ?? (existing.kind === "booking" ? existing.row.estimate : null));
        const existingPaid = (existing.payments ?? []).reduce((n, p) => n + p.amount, 0);
        if (effectiveTotal !== null && effectiveTotal > 0) {
          if (existingPaid >= effectiveTotal) {
            return error("This booking is already paid in full. Raise the price or delete a payment before recording another one.", 409);
          }
          if (existingPaid + input.data.amount > effectiveTotal) {
            const remaining = effectiveTotal - existingPaid;
            return error(`Only ${formatINR(remaining)} is left to pay, so this payment is too high.`, 400);
          }
        }
        const settlesFullBalance =
          effectiveTotal !== null &&
          effectiveTotal > 0 &&
          existingPaid + input.data.amount >= effectiveTotal &&
          !["completed", "cancelled"].includes(existing.row.status);
        const bookingStatus = existing.kind === "booking"
          ? (input.data.markPaid || settlesFullBalance)
            ? "paid"
            : input.data.confirmBooking
              ? "confirmed"
              : undefined
          : undefined;
        const payment = await recordPayment(db, {
          reference: input.data.reference,
          amount: input.data.amount,
          method: input.data.method,
          note: input.data.note,
          recordedBy: session?.user?.name || session?.user?.email || "Staff",
          bookingStatus,
          confirmedTotal: input.data.confirmedTotal,
          limit: effectiveTotal || null,
        });
        if (!payment) {
          return error(holdEnded(existing)
            ? "The time for these blocked seats has run out, so the payment was not saved. Change the status to Confirmed first, then record the payment."
            : "The payment was not saved, because this booking changed while you had it open. Close it, open it again and check the payments.", 409);
        }
        await logActivity(db, member, `Recorded a payment of ${formatINR(input.data.amount)}`, input.data.reference);
        if (bookingStatus) {
          const tid = await getRequestTravelerId(db, input.data.reference);
          if (tid) await evaluateAchievementsForUser(db, tid).catch((cause) => console.error("Could not update booking achievements", cause));
        }
        const updated = await getRequestByReference(db, input.data.reference, true);
        return output({ payment, request: updated }, 201);
      }
      case "packages": {
        const input = packagesWriteInput.safeParse(body);
        if (!input.success) {
          const issue = input.error.issues[0];
          const field = issue?.path.join(".");
          return error(field ? `Invalid package field ${field}. ${issue?.message}` : issue?.message ?? "Check the package list.");
        }
        await saveStoredPackages(db, withoutUnchangedPackages(input.data));
        clearCatalogCache();
        await logActivity(db, member, `Changed ${CMS_NAMES.packages}`);
        return output({ ok: true, count: input.data.length });
      }
      case "chat": {
        const input = chatInput.safeParse(body);
        if (!input.success || !userId) return error("Enter a message of up to 2,000 characters.");
        const thread = await db.prepare("SELECT 1 FROM travel_conversations WHERE traveler_id = ?").bind(userId).first();
        const message = messageInsert(db, userId, "traveler", input.data);
        if (thread) {
          await message.run();
        } else {
          const email = session?.user?.email ?? "";
          const name = session?.user?.name || (email || "Traveler");
          await db.batch([
            db.prepare("INSERT INTO travel_conversations (traveler_id, name, email) VALUES (?, ?, ?) ON CONFLICT(traveler_id) DO NOTHING").bind(userId, name, email),
            message,
          ]);
        }
        return output(await chatMessages(db, userId));
      }
      case "reply": {
        const input = teamChatInput.safeParse(body);
        if (!input.success) return error("Choose a conversation and enter a message of up to 2,000 characters.");
        const exists = await db.prepare("SELECT 1 FROM travel_conversations WHERE traveler_id = ?").bind(input.data.travelerId).first();
        if (!exists) return notFound();
        await messageInsert(db, input.data.travelerId, "team", input.data).run();
        return output(await chatMessages(db, input.data.travelerId));
      }
      default: return notFound();
    }
  } catch (cause) {
    return failed(cause, staffResources.includes(resource));
  }
}

export async function DELETE(request: Request, { params }: Context) {
  const { resource } = await params;
  if (resource !== "schedule" && resource !== "payments") return notFound();
  try {
    const member = await requireTeam("delete");
    if (member instanceof Response) return member;
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return notFound();
    const db = await travelDb();
    if (resource === "payments") {
      const gone = await removePayment(db, id);
      if (!gone) return error("This payment was already deleted.", 404);
      await logActivity(db, member, `Deleted a payment of ${formatINR(gone.amount)}`, gone.reference);
      return output({ ok: true, request: await matchStatusToPayments(db, gone.reference) });
    }
    const deleted = await db.prepare("DELETE FROM travel_departures WHERE id = ? RETURNING json_extract(details, '$.startDate') AS startDate").bind(id).first<{ startDate: string | null }>();
    if (!deleted) return error("This trip was already deleted.", 404);
    await logActivity(db, member, `Deleted the group trip${deleted.startDate ? ` on ${formatDay(deleted.startDate)}` : ""}`);
    return output({ ok: true, bannerStopped: await stopTripBanner(db, id) });
  } catch (cause) {
    return failed(cause, staffResources.includes(resource));
  }
}

async function makeBooking(input: z.infer<typeof bookingInput>, db: Awaited<ReturnType<typeof travelDb>>): Promise<Extract<TravelRequest, { kind: "booking" }> | Response> {
  const { requestKey: _key, departureId, lead, rulesAccepted, ...details } = input;
  void _key;
  const storedPkgs = await getStoredPackages(db);
  const pkg = storedPkgs
    ? mergeWithStaticPackages(storedPkgs).find((p) => p.slug === details.packageSlug && p.published) ?? null
    : await getPackage(details.packageSlug);
  if (!pkg) return error("This holiday is unavailable. Ask us for a custom trip.", 404);
  const today = indiaDate();
  if (details.startDate < today) return error("Choose an upcoming date.");
  const group = departureId ? await getDeparture(db, departureId) : null;
  if (departureId && (!group || group.packageSlug !== pkg.slug || group.startDate !== details.startDate || !group.published)) {
    return error("This departure has changed. Check the latest dates before booking.", 409);
  }
  const pax = details.adults + details.children;
  if (departureId && pax > MAX_ONLINE_SEATS) {
    return error("Online seat holds are capped at 10 seats per booking. Please send a custom quote for larger groups.");
  }
  if (departureId && group?.travellerTypes?.length && (!details.travellerType || !group.travellerTypes.includes(details.travellerType))) {
    return error("Selected traveller type is not available for this departure.");
  }
  const priceValid = !pkg.validUntil || pkg.validUntil >= today;
  const requestedPlan = departureId ? undefined : chosenPlan(pkg, details.selectedMode, details.selectedDuration);
  if (requestedPlan && pax < requestedPlan.minPax) {
    return error(`Selected tier requires at least ${requestedPlan.minPax} travellers.`);
  }
  const matchedTierPlan = priceValid ? requestedPlan : undefined;
  const price = group ? group.price : matchedTierPlan ? matchedTierPlan.pricePerPerson : shownPrice(pkg, today);
  const id = crypto.randomUUID();
  const now = new Date();
  const holdHours = group?.holdHours ?? 48;
  const holdExpiresAt = departureId ? new Date(now.getTime() + holdHours * 3600_000).toISOString() : undefined;
  const tierSuffix = details.selectedMode ? ` (${details.selectedMode}${details.selectedDuration ? ` · ${details.selectedDuration}` : ""}${details.selectedOption ? ` · ${details.selectedOption}` : ""})` : "";

  const row: Booking = {
    ...details,
    id,
    reference: reference("TV", id),
    packageTitle: group?.title || `${pkg.title}${tierSuffix}`,
    lead,
    estimate: price === null ? null : price * (details.adults + details.children),
    branch: details.branch ?? branchForCity(lead.city),
    status: departureId ? "held" : "new",
    internalNotes: "",
    source: "website",
    createdAt: now.toISOString(),
    ...(rulesAccepted ? { rulesAcceptedAt: now.toISOString() } : {}),
    ...(holdExpiresAt ? { holdExpiresAt } : {}),
  };
  return { kind: "booking", row, departureId: departureId ?? null };
}

/** Addresses in the team, to mark them in the customer list. */
async function teamEmails(db: Awaited<ReturnType<typeof travelDb>>): Promise<Set<string>> {
  const { results } = await db.prepare("SELECT email FROM travel_staff").bind().all<{ email: string }>();
  return new Set([...(await fixedOwners()), ...results.map((r) => r.email)]);
}

function reference(prefix: string, id: string) {
  return `${prefix}-${id.replaceAll("-", "").slice(0, 12).toUpperCase()}`;
}

function filterPublicCms(key: CmsKey, data: unknown): unknown {
  if (data === null || data === undefined) return data;
  if (key === "packages" && Array.isArray(data)) {
    return data.filter((p) => Boolean(p && typeof p === "object" && (p as { published?: boolean }).published));
  }
  if (key === "offers" && Array.isArray(data)) {
    return data.filter((o) => Boolean(o && typeof o === "object" && (o as { active?: boolean }).active));
  }
  if (key === "faqs" && Array.isArray(data)) {
    return data.filter((f) => Boolean(f && typeof f === "object" && (f as { published?: boolean }).published));
  }
  if ((key === "floating_banner" || key === "announcement") && typeof data === "object") {
    const obj = data as { enabled?: boolean };
    return obj.enabled ? data : null;
  }
  return data;
}
