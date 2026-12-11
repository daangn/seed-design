import { CalendarDate } from "@internationalized/date";
import type { DatePickerDate } from "./types";

export const DEFAULT_DATE_CELL_HEIGHT = 48;
export const CONTINUOUS_WEEKDAY_HEIGHT = 48;
export const CONTINUOUS_MONTH_LABEL_HEIGHT = 48;
export const CONTINUOUS_MONTH_GAP = 16;

export function toCalendarDate(date: DatePickerDate) {
  return new CalendarDate(date.year, date.month, date.day);
}

export function getLocalToday(): DatePickerDate {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}
