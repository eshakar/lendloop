import { format, parseISO } from "date-fns";

/** Convex stores loan dates as YYYY-MM-DD. */
export const toDateString = (date: Date) => format(date, "yyyy-MM-dd");

export const formatDate = (date: string) => format(parseISO(date), "d MMM yyyy");

export function formatDateRange(startDate: string, endDate: string): string {
  if (startDate === endDate) return formatDate(startDate);
  return `${formatDate(startDate)} to ${formatDate(endDate)}`;
}
