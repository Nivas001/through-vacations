import { parseRupees } from "@/lib/travel/booking";
import { blankCosts, blankDay, blankOption, blankOptionCosts, blankStay, blankTour, MEAL_PLANS, type DocumentSettings, type TourCosts, type TourDetails } from "./tour";

/** An itinerary saved in the old quote builder, which kept each part as one piece of text. */
type OldItinerary = Partial<Record<"title" | "destination" | "travelDates" | "passengers" | "hotelDetails" | "roomConfig" | "transportation" | "mealPlan" | "sightseeing" | "inclusions" | "exclusions" | "totalPrice" | "paymentTerms" | "cancellationPolicy", string>>;

export const isOldItinerary = (details: object): details is OldItinerary => !("days" in details) && ("sightseeing" in details || "hotelDetails" in details || "updatedAt" in details);

const lines = (text?: string) => (text ?? "").split("\n").map((line) => line.trim()).filter(Boolean);
const numberBefore = (text: string, word: RegExp) => Number(new RegExp(`(\\d+)\\s*(?:${word.source})`, "i").exec(text)?.[1] ?? 0) || null;

/** Moves each old text to its new place. Whatever has no exact place goes in the team's private note, so nothing is lost. */
export function fromOldItinerary(old: OldItinerary, settings: DocumentSettings): { details: TourDetails; costs: TourCosts } {
  const tour = blankTour(settings);
  const costs = blankCosts();
  const left: string[] = [];
  tour.title = old.title ?? "";
  tour.destination = old.destination ?? "";
  if (old.travelDates) left.push(`Travel dates: ${old.travelDates}`);
  if (old.passengers) {
    tour.adults = numberBefore(old.passengers, /adults?/) ?? tour.adults;
    tour.children = numberBefore(old.passengers, /child(?:ren)?|kids?/);
    left.push(`Passengers: ${old.passengers}`);
  }

  const days: TourDetails["days"] = [];
  for (const line of lines(old.sightseeing)) {
    const heading = /^day\s*\d+\s*[:.\-–—]?\s*(.*)$/i.exec(line);
    if (heading) days.push({ ...blankDay(), title: heading[1] });
    else if (days.length) days.at(-1)!.activities += `${days.at(-1)!.activities && "\n"}${line}`;
    else days.push({ ...blankDay(), activities: line });
  }
  if (days.length) tour.days = days;

  const option = blankOption();
  const plan = /^(EP|CP|MAP|AP)\b/i.exec(old.mealPlan ?? "")?.[1].toUpperCase() as keyof typeof MEAL_PLANS | undefined;
  option.stays = [{ ...blankStay(), hotel: old.hotelDetails ?? "", roomType: old.roomConfig ?? "", rooms: null, sharing: "", mealPlan: plan ?? "" }];
  tour.options = [option];
  if (old.mealPlan && !plan) left.push(`Meals: ${old.mealPlan}`);
  const price = parseRupees(/₹?\s*[\d,]+/.exec(old.totalPrice ?? "")?.[0] ?? "");
  costs.options[option.id] = { ...blankOptionCosts(), final: price };
  if (old.totalPrice) left.push(`Price as written: ${old.totalPrice}`);
  if (old.transportation) tour.transport = { ...tour.transport, vehicle: old.transportation, ac: "" };

  if (lines(old.inclusions).length) tour.inclusions = lines(old.inclusions);
  if (lines(old.exclusions).length) tour.exclusions = lines(old.exclusions);
  const terms = [["Payment", old.paymentTerms], ["Cancellation", old.cancellationPolicy]] as const;
  if (terms.some(([, text]) => text)) tour.terms = terms.filter(([, text]) => text).map(([heading, text]) => ({ heading, lines: lines(text) }));
  costs.note = left.length ? `From the old quote builder:\n${left.join("\n")}` : "";
  return { details: tour, costs };
}
