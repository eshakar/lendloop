import { format, isThisYear, parseISO } from "date-fns";

/** Convex stores loan dates as YYYY-MM-DD. */
export const toDateString = (date: Date) => format(date, "yyyy-MM-dd");

/** "Jan 8", with the year only when it is not this year. */
export const formatDay = (date: Date | number) =>
  format(date, isThisYear(date) ? "MMM d" : "MMM d, yyyy");

/** "Jan 8, 09:30" */
export const formatDateTime = (date: Date | number) => `${formatDay(date)}, ${format(date, "HH:mm")}`;

export const formatDate = (date: string) => formatDay(parseISO(date));

export function formatDateRange(startDate: string, endDate: string): string {
  if (startDate === endDate) return formatDate(startDate);
  return `${formatDate(startDate)} – ${formatDate(endDate)}`;
}
