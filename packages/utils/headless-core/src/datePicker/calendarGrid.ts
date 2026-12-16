import {
  addDays,
  addMonths,
  assertDateInMonthRange,
  assertDateInYearRange,
  assertValidDate,
  clampDateToMonthRange,
  compareDates,
  compareYearMonths,
  getDayOfWeek,
  getDaysInMonth,
  startOfMonth,
} from "./calendarDate";
import type {
  DatePickerDate,
  DatePickerMonthRange,
  DatePickerVisibleRange,
  DatePickerWeekStartsOn,
  DatePickerYearRange,
} from "./types";

/** @internal First day of the week that contains the date. */
export function getWeekStart(date: DatePickerDate, weekStartsOn: DatePickerWeekStartsOn) {
  const distance = (getDayOfWeek(date) - weekStartsOn + 7) % 7;
  return addDays(date, -distance);
}

/** @internal Last day of the week that contains the date. */
export function getWeekEnd(date: DatePickerDate, weekStartsOn: DatePickerWeekStartsOn) {
  return addDays(getWeekStart(date, weekStartsOn), 6);
}

/** @internal Start date of every week row in the month grid. */
export function getMonthWeekStarts(month: DatePickerDate, weekStartsOn: DatePickerWeekStartsOn) {
  const first = startOfMonth(month);
  const last = { ...first, day: getDaysInMonth(first) };
  const firstWeek = getWeekStart(first, weekStartsOn);
  const lastWeek = getWeekStart(last, weekStartsOn);
  const result: DatePickerDate[] = [];

  // addDays stops at the last supported date (9999-12-31), so stop once the last week is pushed.
  for (let cursor = firstWeek; compareDates(cursor, lastWeek) <= 0; cursor = addDays(cursor, 7)) {
    result.push(cursor);
    if (compareDates(cursor, lastWeek) === 0) break;
  }

  return result;
}

/** @internal Number of week rows in the month grid. */
export function getMonthWeekCount(month: DatePickerDate, weekStartsOn: DatePickerWeekStartsOn) {
  const first = startOfMonth(month);
  const leadingDays = (getDayOfWeek(first) - weekStartsOn + 7) % 7;
  return Math.ceil((leadingDays + getDaysInMonth(first)) / 7);
}

/** @internal Weeks shown at once by a week layout, or `undefined` for month layouts. */
export function getVisibleWeekCount(visibleRange: DatePickerVisibleRange) {
  if (visibleRange === "week") return 1;
  if (visibleRange === "twoWeeks") return 2;
  return undefined;
}

/**
 * @internal Normalizes a view date to the first day of its month, or to its week start in week
 * layouts.
 */
export function normalizeViewDate(
  date: DatePickerDate,
  visibleRange: DatePickerVisibleRange,
  weekStartsOn: DatePickerWeekStartsOn,
) {
  return getVisibleWeekCount(visibleRange) === undefined
    ? startOfMonth(date)
    : getWeekStart(date, weekStartsOn);
}

/**
 * @internal Validates a view date. Week layouts accept a date outside the range when its week
 * overlaps the range, like the first week of the range, so a week start emitted as the view date
 * can be passed back.
 */
export function assertViewDateInRange(
  date: DatePickerDate,
  yearRange: DatePickerYearRange,
  monthRange: DatePickerMonthRange,
  visibleRange: DatePickerVisibleRange,
  weekStartsOn: DatePickerWeekStartsOn,
  propName: string,
) {
  if (getVisibleWeekCount(visibleRange) !== undefined) {
    assertValidDate(date, propName);
    const weekStart = getWeekStart(date, weekStartsOn);
    const rangeEndMonth = { ...monthRange.end, day: 1 };

    if (
      compareDates(addDays(weekStart, 6), { ...monthRange.start, day: 1 }) >= 0 &&
      compareDates(weekStart, { ...rangeEndMonth, day: getDaysInMonth(rangeEndMonth) }) <= 0
    ) {
      return;
    }
  }

  assertDateInYearRange(date, yearRange, propName);
  assertDateInMonthRange(date, monthRange, propName);
}

/**
 * @internal Date whose month the header and the month wheel show.
 *
 * A Week spanning two months uses the next month, or the previous one when the next is outside
 * the month range. Two Weeks uses the first row's middle date, the month holding most of the first
 * row, or the first row's in-range end when that month is outside the range.
 */
export function getDisplayMonthDate(
  viewDate: DatePickerDate,
  visibleRange: DatePickerVisibleRange,
  weekStartsOn: DatePickerWeekStartsOn,
  monthRange: DatePickerMonthRange,
) {
  if (getVisibleWeekCount(visibleRange) === undefined) return viewDate;
  const weekStart = getWeekStart(viewDate, weekStartsOn);
  const weekEnd = addDays(weekStart, 6);

  if (visibleRange === "twoWeeks") {
    const weekMiddle = addDays(weekStart, 3);
    if (compareYearMonths(weekMiddle, monthRange.start) < 0) return weekEnd;
    if (compareYearMonths(weekMiddle, monthRange.end) > 0) return weekStart;
    return weekMiddle;
  }

  return compareYearMonths(weekEnd, monthRange.end) > 0 ? weekStart : weekEnd;
}

/** @internal View date after moving one page back (`-1`) or forward (`1`), kept in the month range. */
export function getViewMoveTarget(
  viewDate: DatePickerDate,
  visibleRange: DatePickerVisibleRange,
  direction: -1 | 1,
  monthRange: DatePickerMonthRange,
) {
  const visibleWeekCount = getVisibleWeekCount(visibleRange);

  const next =
    visibleWeekCount === undefined
      ? addMonths(viewDate, direction)
      : addDays(viewDate, direction * 7 * visibleWeekCount);

  return clampDateToMonthRange(next, monthRange);
}

/** @internal Whether the view can move one page back or forward inside the month range. */
export function getViewMoveAvailability(
  viewDate: DatePickerDate,
  visibleRange: DatePickerVisibleRange,
  monthRange: DatePickerMonthRange,
) {
  const visibleWeekCount = getVisibleWeekCount(visibleRange);

  if (visibleWeekCount === undefined) {
    return {
      previous: compareYearMonths(viewDate, monthRange.start) > 0,
      next: compareYearMonths(viewDate, monthRange.end) < 0,
    };
  }

  const rangeEndMonth = { ...monthRange.end, day: 1 };

  return {
    previous: compareDates(viewDate, { ...monthRange.start, day: 1 }) > 0,
    next:
      compareDates(addDays(viewDate, visibleWeekCount * 7 - 1), {
        ...rangeEndMonth,
        day: getDaysInMonth(rangeEndMonth),
      }) < 0,
  };
}

/** @internal The preferred day of the month, or the month's last day when it is shorter. */
export function getDateForMonthAndDay(year: number, month: number, preferredDay: number) {
  const first = { year, month, day: 1 };
  return { ...first, day: Math.min(preferredDay, getDaysInMonth(first)) };
}
