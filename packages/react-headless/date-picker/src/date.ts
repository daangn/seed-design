import { CalendarDate, startOfWeek } from "@internationalized/date";
import { getDayOfWeek, type DatePickerWeekStartsOn } from "@seed-design/headless-core";
import type { DatePickerDate } from "./types";

export const DEFAULT_DATE_CELL_HEIGHT = 48;
export const CONTINUOUS_WEEKDAY_HEIGHT = 48;
export const CONTINUOUS_MONTH_LABEL_HEIGHT = 48;
export const CONTINUOUS_MONTH_GAP = 16;

export function toCalendarDate(date: DatePickerDate) {
  return new CalendarDate(date.year, date.month, date.day);
}

/** @internal Week start of the region of `locale` when `weekStartsOn` is not given. */
export function resolveWeekStartsOn(
  locale: string,
  weekStartsOn?: DatePickerWeekStartsOn,
): DatePickerWeekStartsOn {
  if (weekStartsOn !== undefined) return weekStartsOn;

  const localeWeekStart = startOfWeek(new CalendarDate(2000, 1, 2), locale);
  return getDayOfWeek(localeWeekStart) as DatePickerWeekStartsOn;
}

export function getLocalToday(): DatePickerDate {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}
