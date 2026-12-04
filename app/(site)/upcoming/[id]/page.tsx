import type { Metadata } from "next";
import { EventView } from "@/components/departures/event-view";

export const metadata: Metadata = {
  title: "Upcoming trip",
  description: "Dates, seats and details for an upcoming Through Vacations group departure.",
};

export default async function UpcomingEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EventView id={id} />;
}
