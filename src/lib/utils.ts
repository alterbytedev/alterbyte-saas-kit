import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** The moment so many days from now. Negative for the past. */
export function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "18 Dec 2026". Fixed locale and time zone, so server and browser agree. Also takes the text of an API. */
export function formatDate(date: Date | string): string {
  return dateFormat.format(new Date(date));
}

const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
  timeZoneName: "short",
});

/** "18 Dec 2026, 09:30 UTC". For moments that people compare with logs. */
export function formatDateTime(date: Date | string): string {
  return dateTimeFormat.format(new Date(date));
}

const agoFormat = new Intl.RelativeTimeFormat("en-GB", { numeric: "auto" });

/** "5 minutes ago", "yesterday", and the date after a week. Changes with the clock, so not in text that the server draws. */
export function formatAgo(date: Date | string, now = new Date()): string {
  const minutes = Math.floor((now.getTime() - new Date(date).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return agoFormat.format(-minutes, "minute");
  if (minutes < 24 * 60) return agoFormat.format(-Math.floor(minutes / 60), "hour");
  const days = Math.floor(minutes / (24 * 60));
  return days <= 7 ? agoFormat.format(-days, "day") : formatDate(date);
}
