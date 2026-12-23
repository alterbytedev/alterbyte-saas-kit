import type { Metadata } from "next";
import { requirePageAccess } from "@/lib/server/auth";
import { PlanningCalendar } from "./PlanningCalendar";

export const metadata: Metadata = { title: "Calendar" };

export default async function CalendarPage() {
  await requirePageAccess("/dashboard/samples/calendar");
  return <PlanningCalendar />;
}
