import { CalendarDate } from "@internationalized/date";
import type {
  DatePickerDate,
  DatePickerMonthRange,
  DatePickerVisibleRange,
  DatePickerYearMonth,
} from "./types";

// Lynx has no `Intl`, so avoid locale-based functions from `@internationalized/date`
// (`startOfWeek`, `getDayOfWeek`, `today`, `DateFormatter`, etc.) and use `CalendarDate` arithmetic only.

export type WeekStartsOn = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export function toCalendarDate(date: DatePickerDate) {
  return new CalendarDate(date.year, date.month, date.day);
}

function fromCalendarDate(date: CalendarDate): DatePickerDate {
  return { year: date.year, month: date.month, day: date.day };
}

function toJulianDay(date: DatePickerDate) {
  const calendarDate = toCalendarDate(date);
  return calendarDate.calendar.toJulianDay(calendarDate);
}

export function compareDates(a: DatePickerDate, b: DatePickerDate) {
  return toCalendarDate(a).compare(toCalendarDate(b));
}

export function compareYearMonths(a: DatePickerYearMonth, b: DatePickerYearMonth) {
  return a.year === b.year ? a.month - b.month : a.year - b.year;
}

export function isSameDate(a: DatePickerDate | undefined, b: DatePickerDate | undefined) {
  return a !== undefined && b !== undefined && compareDates(a, b) === 0;
}

export function dateKey(date: DatePickerDate) {
  return `${date.year}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
}

export function addDays(date: DatePickerDate, days: number) {
  return fromCalendarDate(toCalendarDate(date).add({ days }));
}

export function addMonths(date: DatePickerDate, months: number) {
  return fromCalendarDate(toCalendarDate(date).add({ months }));
}

export function startOfMonth(date: DatePickerDate): DatePickerDate {
  return { year: date.year, month: date.month, day: 1 };
}

export function getDaysInMonth(date: DatePickerDate) {
  const calendarDate = toCalendarDate(date);
  return calendarDate.calendar.getDaysInMonth(calendarDate);
}

/** 0은 일요일, 6은 토요일입니다. */
export function getDayOfWeek(date: DatePickerDate) {
  // Julian day 0 is Monday.
  return ((toJulianDay(date) + 1) % 7) as WeekStartsOn;
}

export function getWeekStart(date: DatePickerDate, weekStartsOn: WeekStartsOn) {
  const distance = (getDayOfWeek(date) - weekStartsOn + 7) % 7;
  return addDays(date, -distance);
}

export function getMonthWeekStarts(month: DatePickerDate, weekStartsOn: WeekStartsOn) {
  const first = startOfMonth(month);
  const last = { ...first, day: getDaysInMonth(first) };
  const firstWeek = getWeekStart(first, weekStartsOn);
  const lastWeek = getWeekStart(last, weekStartsOn);
  const result: DatePickerDate[] = [];

  // At the last supported date (9999-12-31), addDays does not advance further, so stop once the last week is added.
  for (let cursor = firstWeek; compareDates(cursor, lastWeek) <= 0; cursor = addDays(cursor, 7)) {
    result.push(cursor);
    if (compareDates(cursor, lastWeek) === 0) break;
  }

  return result;
}

/** 주 단위 레이아웃이 한 번에 표시하는 주 수입니다. 월 단위 레이아웃은 `undefined`입니다. */
export function getVisibleWeekCount(visibleRange: DatePickerVisibleRange) {
  if (visibleRange === "week") return 1;
  if (visibleRange === "twoWeeks") return 2;
  return undefined;
}

export function normalizeViewDate(
  date: DatePickerDate,
  visibleRange: DatePickerVisibleRange,
  weekStartsOn: WeekStartsOn,
) {
  return getVisibleWeekCount(visibleRange) === undefined
    ? startOfMonth(date)
    : getWeekStart(date, weekStartsOn);
}

export function getLocalToday(): DatePickerDate {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

export function assertValidDate(date: DatePickerDate, propName: string) {
  if (
    !Number.isInteger(date.year) ||
    !Number.isInteger(date.month) ||
    !Number.isInteger(date.day)
  ) {
    throw new RangeError(`DatePicker: ${propName}은 정수 year, month, day를 가져야 합니다.`);
  }

  let calendarDate: CalendarDate;

  try {
    calendarDate = toCalendarDate(date);
  } catch {
    throw new RangeError(`DatePicker: ${propName}은 유효한 Gregorian 날짜여야 합니다.`);
  }

  if (
    calendarDate.year !== date.year ||
    calendarDate.month !== date.month ||
    calendarDate.day !== date.day
  ) {
    throw new RangeError(`DatePicker: ${propName}은 유효한 Gregorian 날짜여야 합니다.`);
  }
}

export function assertDateInYearRange(
  date: DatePickerDate,
  yearRange: { start: number; end: number },
  propName: string,
) {
  assertValidDate(date, propName);

  if (date.year < yearRange.start || date.year > yearRange.end) {
    throw new RangeError(
      `DatePicker: ${propName}.year는 ${yearRange.start} 이상 ${yearRange.end} 이하여야 합니다.`,
    );
  }
}

export function assertValidYearMonth(value: DatePickerYearMonth, propName: string) {
  if (
    !Number.isInteger(value.year) ||
    !Number.isInteger(value.month) ||
    value.month < 1 ||
    value.month > 12
  ) {
    throw new RangeError(
      `DatePicker: ${propName}은 정수 year와 1부터 12 사이의 month를 가져야 합니다.`,
    );
  }
}

export function assertDateInMonthRange(
  date: DatePickerDate,
  monthRange: DatePickerMonthRange,
  propName: string,
) {
  assertValidDate(date, propName);

  if (
    compareYearMonths(date, monthRange.start) < 0 ||
    compareYearMonths(date, monthRange.end) > 0
  ) {
    throw new RangeError(`DatePicker: ${propName}은 monthRange 안의 날짜여야 합니다.`);
  }
}

export function eachDateInclusive(start: DatePickerDate, end: DatePickerDate) {
  // addDays stops at the last supported date, so iterate by day count instead of comparing dates.
  return Array.from({ length: inclusiveDayCount(start, end) }, (_, index) => addDays(start, index));
}

/**
 * `addDays`와 같지만, 지원하는 마지막 날짜를 넘어 고정된 결과면 `undefined`를 돌려줍니다.
 * 그리드가 같은 날짜를 여러 칸에 놓지 않게 합니다.
 */
export function addDaysWithinCalendar(date: DatePickerDate, days: number) {
  const result = addDays(date, days);
  return inclusiveDayCount(date, result) === days + 1 ? result : undefined;
}

export function inclusiveDayCount(start: DatePickerDate, end: DatePickerDate) {
  return Math.max(toJulianDay(end) - toJulianDay(start) + 1, 0);
}

export function clampDateToMonthRange(date: DatePickerDate, monthRange: DatePickerMonthRange) {
  if (compareYearMonths(date, monthRange.start) < 0) {
    return { ...monthRange.start, day: 1 };
  }

  if (compareYearMonths(date, monthRange.end) > 0) {
    const end = { ...monthRange.end, day: 1 };
    return { ...end, day: getDaysInMonth(end) };
  }

  return date;
}
