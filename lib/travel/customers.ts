import { paymentSummary } from "./booking";
import type { CustomerSummary, TravelRequest } from "./types";

/** Their name, or the first part of their email: signing in with a code does not ask for a name. */
export function customerName({ name, email }: Pick<CustomerSummary, "name" | "email">): string {
  return name.trim() || email.split("@")[0] || "No name";
}

/** Money received on all trips, and what is still owed on the ones going ahead. */
export function customerMoney(trips: TravelRequest[]) {
  return trips.reduce((sum, trip) => {
    const { paid, balance } = paymentSummary(trip);
    const active = trip.kind === "booking" && trip.row.status !== "cancelled";
    return { paid: sum.paid + paid, due: sum.due + (active ? balance ?? 0 : 0) };
  }, { paid: 0, due: 0 });
}
