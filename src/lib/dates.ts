/**
 * A day without a time, as "2027-01-31", like a date input sends it. Kept as
 * text, because a `Date` is a moment and becomes the day before in another time
 * zone. Days compare with `<` and `>`.
 */
export type Day = string;

const at = (day: Day) => new Date(`${day}T00:00:00Z`);
const asDay = (date: Date): Day => date.toISOString().slice(0, 10);

/** The day of a moment where the person is. */
export function toDay(date: Date): Day {
  return asDay(new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())));
}

export function addDays(day: Day, count: number): Day {
  const date = at(day);
  date.setUTCDate(date.getUTCDate() + count);
  return asDay(date);
}

/** The same day in another month, or its last day: 31 January plus one is 28 February. */
export function addMonths(day: Day, count: number): Day {
  const date = at(day);
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count + 1, 0));
  target.setUTCDate(Math.min(date.getUTCDate(), target.getUTCDate()));
  return asDay(target);
}

export const startOfMonth = (day: Day): Day => `${day.slice(0, 7)}-01`;
export const endOfMonth = (day: Day): Day => addDays(addMonths(startOfMonth(day), 1), -1);
export const isSameMonth = (a: Day, b: Day) => a.slice(0, 7) === b.slice(0, 7);

/** 0 for Monday, 6 for Sunday. */
export const weekday = (day: Day) => (at(day).getUTCDay() + 6) % 7;

/** The weeks that show a month, Monday first, with the days of the months around it. */
export function getWeeks(month: Day): Day[][] {
  const first = startOfMonth(month);
  const start = addDays(first, -weekday(first));
  const count = Math.ceil((weekday(first) + Number(endOfMonth(first).slice(8))) / 7);
  return Array.from({ length: count }, (_, week) => Array.from({ length: 7 }, (_, day) => addDays(start, week * 7 + day)));
}

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
  return (day: Day) => formatter.format(at(day));
};

/** "January 2027" */
export const formatMonth = format({ month: "long", year: "numeric" });
/** "Sunday, 31 January 2027" */
export const formatLongDay = format({ weekday: "long", day: "numeric", month: "long", year: "numeric" });
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
