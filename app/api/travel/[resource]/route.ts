import type { z } from "zod";
import { getAuthEnv, getServerSession, isTeamMember } from "@/lib/auth/server";
import { getPackage, mergeWithStaticPackages, shownPrice } from "@/lib/data/packages";
import { packages as defaultPackages } from "@/lib/mock/packages";
import { branchForCity } from "@/lib/site";
import type { Booking, Enquiry, TravelPackage } from "@/lib/types";
import { ACHIEVEMENT_SLUGS, evaluateAchievementsForUser, evaluateSeasonalCheckIn } from "@/lib/travel/achievements";
import {
  chatMessages, chatThreads, createCustomerReview, departures, getActiveDepartureHold, getCmsCollection,
  getCustomersDirectory, getDeparture, getRequestByReference, getRequestTravelerId, getStoredPackages,
  getUserAchievements, getUserProfile, getUserSaved, getUserSubmittedReviews, grantAchievement, insertRequest,
  mergeUserSaved, messageInsert, normalizeContact, previousSubmission, readRequest, recordPayment,
  removePayment, requests, revokeAchievement, saveCmsCollection, saveDeparture, saveStoredPackages,
  saveTripMeta, saveUserProfile, toggleUserSaved, travelDb,
} from "@/lib/travel/db";
import { runExpiredHoldCheck, type HoldMonitorEnv } from "@/lib/travel/hold-monitor";
import { dispatchLeadNotifications, dispatchReviewSubmittedEmail, dispatchTripUpdateEmail } from "@/lib/travel/notify";
import {
  bookingInput, chatInput, customerReviewInput, departureInput, paymentCreateInput, profileUpdateInput,
  quoteInput, referenceInput, statusInput, teamChatInput, tripMetaUpdateInput,
} from "@/lib/travel/schemas";
import { bookingStates, indiaDate, quoteStates, requestStatusLabels, type CmsKey, type TravelRequest } from "@/lib/travel/types";

type Context = RouteContext<"/api/travel/[resource]">;
const output = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "private, no-store" } });
const error = (message: string, status = 400) => output({ error: message }, status);
const unavailable = () => error("The travel desk is temporarily unavailable. Please try again shortly.", 503);
const notFound = () => error("This item could not be found.", 404);
const staffResources = ["schedule", "requests", "request", "trip-details", "payments", "customers", "inbox", "reply", "hold-check"];
const CMS_KEYS: CmsKey[] = ["packages", "offers", "announcement", "floating_banner", "faqs", "stories", "gallery", "settings"];

function isCmsKey(v: string | null): v is CmsKey {
  return Boolean(v && CMS_KEYS.includes(v as CmsKey));
}

function failed(cause: unknown) {
  const message = cause instanceof Error ? cause.message : "";
  if (message.includes("travel_capacity")) return error("There aren't enough available seats left for this request. Refresh to see the latest availability.", 409);
  if (message.includes("travel_requests_one_active_per_departure")) return error("You already have seats blocked on this upcoming trip. Check your Profile or message us on WhatsApp to adjust your seats.", 409);
  if (message.includes("travel_testimonials_booking_ref_uidx")) return error("You have already submitted a review for this trip.", 409);
  if (message.includes("travel_departure_in_use")) return error("This trip has requests. Add a new date or close this departure to changes.", 409);
  if (message.includes("FOREIGN KEY constraint failed")) return error("This departure has requests. Hide it to remove it from the website.", 409);
  console.error("Travel API request failed", cause);
  return unavailable();
}

function offset(url: URL) {
  const value = Number(url.searchParams.get("offset"));
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export async function GET(request: Request, { params }: Context) {
  const { resource } = await params;
  const url = new URL(request.url);
  try {
    if (resource === "departures") return output(await departures(await travelDb(), indiaDate()));
    if (resource === "packages") {
      const stored = await getStoredPackages(await travelDb());
      return output(stored ? mergeWithStaticPackages(stored) : defaultPackages);
    }
    if (resource === "cms") {
      const key = url.searchParams.get("key");
      if (!isCmsKey(key)) return error("Invalid CMS collection key.");
      const data = await getCmsCollection(await travelDb(), key);
      return output({ key, data });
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
        return output({ ...feed, profile, achievements, reviewedBookings });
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
      case "chat": return output(await chatMessages(db, userId));
      case "schedule": return output(await departures(db));
      case "requests": return output(await requests(db, undefined, offset(url), true));
      case "request": {
        const ref = url.searchParams.get("reference");
        if (!ref) return notFound();
        const found = await getRequestByReference(db, ref, true);
        return found ? output(found) : notFound();
      }
      case "customers": return output({ customers: await getCustomersDirectory(db) });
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
  const body: unknown = await request.json().catch(() => null);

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
    if (teamOnly.includes(resource) && (!userId || !(await isTeamMember(session?.user)))) {
      return error("This page is for the Through Vacations team.", 403);
    }

    const db = await travelDb();
    switch (resource) {
      case "booking": {
        const input = bookingInput.safeParse(body);
        if (!input.success) return error(input.error.issues[0]?.message ?? "Check the booking details.");
        if (input.data.departureId && !input.data.rulesAccepted) {
          return error("Please agree to the trip rules & conditions before blocking seats.");
        }
        const previous = await previousSubmission(db, input.data.requestKey, userId, "booking");
        if (previous) return output(previous.row);

        if (userId && input.data.departureId) {
          const activeHold = await getActiveDepartureHold(db, userId, input.data.departureId);
          if (activeHold) {
            return error("You already have seats blocked on this upcoming trip. View your booking in Profile or message us on WhatsApp.", 409);
          }
        }

        const booking = await makeBooking(input.data, db);
        if (booking instanceof Response) return booking;
        const created = await insertRequest(db, booking, input.data.requestKey, userId, indiaDate());
        if (created.meta.changes) {
          if (userId && (input.data.lead.phone || input.data.lead.city)) {
            await saveUserProfile(db, userId, input.data.lead.phone, input.data.lead.city).catch(() => {});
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
            customerEmail: booking.row.lead.email || undefined,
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
        if (!body || typeof body !== "object") return error("Invalid CMS payload.");
        const { key, data } = body as { key?: string; data?: unknown };
        if (!isCmsKey(key ?? null)) return error("Invalid CMS collection key.");
        await saveCmsCollection(db, key as CmsKey, data);
        return output({ ok: true, key });
      }
      case "achievements": {
        if (!body || typeof body !== "object") return error("Invalid achievement action.");
        const { action, targetUserId, slug } = body as { action?: string; targetUserId?: string; slug?: string };
        if (!targetUserId || !slug || !ACHIEVEMENT_SLUGS.has(slug)) return error("Invalid user or achievement slug.");
        if (action === "revoke") {
          await revokeAchievement(db, targetUserId, slug);
        } else {
          await grantAchievement(db, targetUserId, slug, null, session?.user?.email || "admin");
        }
        return output({ ok: true, achievements: await getUserAchievements(db, targetUserId) });
      }
      case "schedule": {
        const input = departureInput.safeParse(body);
        if (!input.success) return error(input.error.issues[0]?.message ?? "Check the departure dates, capacity and price.");
        const storedPkgs = await getStoredPackages(db);
        const foundPkg = storedPkgs
          ? mergeWithStaticPackages(storedPkgs).find((p) => p.slug === input.data.packageSlug)
          : await getPackage(input.data.packageSlug);
        if (!foundPkg) return error("Choose a valid holiday package.");
        await saveDeparture(db, input.data);
        return output(await getDeparture(db, input.data.id));
      }
      case "requests": {
        const input = statusInput.safeParse(body);
        if (!input.success) return error("Choose a valid request status.");
        const { reference: ref, status } = input.data;
        const kind = bookingStates.some((state) => state === status) && !quoteStates.some((state) => state === status) ? "booking"
          : quoteStates.some((state) => state === status) && !bookingStates.some((state) => state === status) ? "quote" : null;
        const updated = await db.prepare("UPDATE travel_requests SET status = ? WHERE reference = ? AND (? IS NULL OR kind = ?)")
          .bind(status, ref, kind, kind).run();
        if (updated.meta.changes && ["confirmed", "paid", "completed"].includes(status)) {
          const tid = await getRequestTravelerId(db, ref);
          if (tid) await evaluateAchievementsForUser(db, tid);
        }
        return updated.meta.changes ? output({ ok: true }) : notFound();
      }
      case "trip-details": {
        const input = tripMetaUpdateInput.safeParse(body);
        if (!input.success) return error(input.error.issues[0]?.message ?? "Check the trip details fields.");
        const existing = await getRequestByReference(db, input.data.reference, true);
        if (!existing) return notFound();
        if (input.data.status) {
          await db.prepare("UPDATE travel_requests SET status = ? WHERE reference = ?")
            .bind(input.data.status, input.data.reference).run();
        }
        await saveTripMeta(db, input.data.reference, {
          confirmedTotal: input.data.confirmedTotal,
          internalNotes: input.data.internalNotes,
          followUp: input.data.followUp,
          tripDetails: input.data.tripDetails ? {
            ...input.data.tripDetails,
            updatedAt: new Date().toISOString(),
          } : undefined,
        });
        if (input.data.status && ["confirmed", "paid", "completed"].includes(input.data.status)) {
          const tid = await getRequestTravelerId(db, input.data.reference);
          if (tid) await evaluateAchievementsForUser(db, tid);
        }
        const updated = await getRequestByReference(db, input.data.reference, true);
        if (input.data.notifyCustomer && updated) {
          const contact = updated.kind === "booking" ? updated.row.lead : updated.row;
          const title = updated.kind === "booking" ? updated.row.packageTitle : updated.row.destinations;
          await dispatchTripUpdateEmail({
            customerEmail: contact.email,
            customerName: contact.name,
            reference: updated.row.reference,
            tripTitle: title,
            statusLabel: requestStatusLabels[updated.row.status],
            note: updated.tripDetails?.welcomeNote || undefined,
          });
        }
        return output(updated);
      }
      case "payments": {
        const input = paymentCreateInput.safeParse(body);
        if (!input.success) return error(input.error.issues[0]?.message ?? "Check the payment amount and method.");
        const existing = await getRequestByReference(db, input.data.reference, true);
        if (!existing) return notFound();
        const payment = await recordPayment(db, {
          reference: input.data.reference,
          amount: input.data.amount,
          method: input.data.method,
          note: input.data.note,
          recordedBy: session?.user?.name || session?.user?.email || "Staff",
        });
        if (input.data.markPaid && existing.kind === "booking") {
          await db.prepare("UPDATE travel_requests SET status = 'paid' WHERE reference = ?").bind(input.data.reference).run();
          const tid = await getRequestTravelerId(db, input.data.reference);
          if (tid) await evaluateAchievementsForUser(db, tid);
        }
        const updated = await getRequestByReference(db, input.data.reference, true);
        return output({ payment, request: updated }, 201);
      }
      case "packages": {
        if (!Array.isArray(body)) return error("Expected a list of packages.");
        await saveStoredPackages(db, body as TravelPackage[]);
        return output({ ok: true, count: body.length });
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
    return failed(cause);
  }
}

export async function DELETE(request: Request, { params }: Context) {
  const { resource } = await params;
  if (resource !== "schedule" && resource !== "payments") return notFound();
  try {
    const session = await getServerSession();
    const userId = session?.user?.id ?? null;
    if (!userId) return error("Sign in to continue.", 401);
    if (!(await isTeamMember(session?.user))) return error("This page is for the Through Vacations team.", 403);
    const id = new URL(request.url).searchParams.get("id");
    if (!id) return notFound();
    const db = await travelDb();
    if (resource === "payments") {
      await removePayment(db, id);
      return output({ ok: true });
    }
    await db.prepare("DELETE FROM travel_departures WHERE id = ?").bind(id).run();
    return output({ ok: true });
  } catch (cause) {
    return failed(cause);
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
  const matchedTierPlan =
    !departureId && details.selectedMode && pkg.modes?.length
      ? pkg.modes
          .find((m) => m.label === details.selectedMode || m.id === details.selectedMode)
          ?.plans.find((p) => {
            if (!details.selectedDuration) return false;
            if (p.tabLabel) {
              return (
                details.selectedDuration === `${p.tabLabel} · ${p.durationLabel}` ||
                details.selectedDuration === p.tabLabel
              );
            }
            return p.durationLabel === details.selectedDuration;
          })
      : undefined;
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

function reference(prefix: string, id: string) {
  return `${prefix}-${id.replaceAll("-", "").slice(0, 12).toUpperCase()}`;
}
