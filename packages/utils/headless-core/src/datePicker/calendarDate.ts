import type {
  DatePickerDate,
  DatePickerMonthRange,
  DatePickerYearMonth,
  DatePickerYearRange,
} from "./types";

// Proleptic Gregorian arithmetic for years 1-9999 without `Intl` or `Date`.
// Results match `CalendarDate` from `@internationalized/date`, including how it pins
// results past 9999-12-31 and folds results before year 1 into a positive BC year.

const MIN_YEAR = 1;
const MAX_YEAR = 9999;
// Julian day of 0001-01-01.
const EPOCH = 1721426;
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function mod(value: number, divisor: number) {
  return value - divisor * Math.floor(value / divisor);
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function isLeapYear(year: number) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year: number, month: number) {
  return month === 2 && isLeapYear(year) ? 29 : DAYS_IN_MONTH[month - 1]!;
}

function julianDay(year: number, month: number, day: number) {
  const y1 = year - 1;
  const monthOffset = month <= 2 ? 0 : isLeapYear(year) ? -1 : -2;

  return (
    EPOCH -
    1 +
    365 * y1 +
    Math.floor(y1 / 4) -
    Math.floor(y1 / 100) +
    Math.floor(y1 / 400) +
    Math.floor((367 * month - 362) / 12 + monthOffset + day)
  );
}

/** Returns the date of a Julian day with an extended year, where year 0 is 1 BC. */
function fromJulianDay(jd: number): DatePickerDate {
  const days = jd - EPOCH;
  const quadricent = Math.floor(days / 146097);
  const dayInQuadricent = mod(days, 146097);
  const cent = Math.floor(dayInQuadricent / 36524);
  const dayInCent = mod(dayInQuadricent, 36524);
  const quad = Math.floor(dayInCent / 1461);
  const yearIndex = Math.floor(mod(dayInCent, 1461) / 365);

  const year =
    quadricent * 400 + cent * 100 + quad * 4 + yearIndex + (cent !== 4 && yearIndex !== 4 ? 1 : 0);

  const yearDay = jd - julianDay(year, 1, 1);
  const leapAdjustment = jd < julianDay(year, 3, 1) ? 0 : isLeapYear(year) ? 1 : 2;
  const month = Math.floor(((yearDay + leapAdjustment) * 12 + 373) / 367);
  return { year, month, day: jd - julianDay(year, month, 1) + 1 };
}

/** Clamps each field into the supported calendar the way the `CalendarDate` constructor does. */
function constrainDate(date: DatePickerDate): DatePickerDate {
  const year = clamp(date.year, MIN_YEAR, MAX_YEAR);
  const month = clamp(date.month, 1, 12);
  return { year, month, day: clamp(date.day, 1, daysInMonth(year, month)) };
}

function toJulianDay(date: DatePickerDate) {
  const { year, month, day } = constrainDate(date);
  return julianDay(year, month, day);
}

function add(date: DatePickerDate, duration: { years?: number; months?: number; days?: number }) {
  const start = constrainDate(date);
  const monthIndex = start.month - 1 + (duration.months ?? 0);
  let year = start.year + (duration.years ?? 0) + Math.floor(monthIndex / 12);
  let month = mod(monthIndex, 12) + 1;
  let day = Math.min(start.day, daysInMonth(year, month));

  if (duration.days) {
    ({ year, month, day } = fromJulianDay(julianDay(year, month, day) + duration.days));
  }

  const isBeforeCommonEra = year <= 0;
  if (isBeforeCommonEra) year = 1 - year;

  if (year > MAX_YEAR) {
    year = MAX_YEAR;
    month = isBeforeCommonEra ? 1 : 12;
    day = isBeforeCommonEra ? 1 : 31;
  }

  return { year, month, day: clamp(day, 1, daysInMonth(year, month)) };
}

export function compareDates(a: DatePickerDate, b: DatePickerDate) {
  return toJulianDay(a) - toJulianDay(b);
}

/** @internal Compares year and month only. */
export function compareYearMonths(a: DatePickerYearMonth, b: DatePickerYearMonth) {
  return a.year === b.year ? a.month - b.month : a.year - b.year;
}

export function isSameDate(a: DatePickerDate | undefined, b: DatePickerDate | undefined) {
  return a !== undefined && b !== undefined && compareDates(a, b) === 0;
}

export function dateKey(date: DatePickerDate) {
  return `${date.year}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
}

/** @internal Day of week, where 0 is Sunday and 6 is Saturday. */
export function getDayOfWeek(date: DatePickerDate) {
  // Julian day 0 is a Monday.
  return mod(toJulianDay(date) + 1, 7);
}

/** @internal Adds days. Results past 9999-12-31 stay at 9999-12-31. */
export function addDays(date: DatePickerDate, days: number) {
  return add(date, { days });
}

/** @internal Adds months and clamps the day to the end of the resulting month. */
export function addMonths(date: DatePickerDate, months: number) {
  return add(date, { months });
}

/** @internal Adds years and clamps February 29 to February 28 in common years. */
export function addYears(date: DatePickerDate, years: number) {
  return add(date, { years });
}

/**
 * @internal Same as `addDays`, but returns `undefined` when the result is pinned at the last
 * supported date, so a grid never places one date in several cells.
 */
export function addDaysWithinCalendar(date: DatePickerDate, days: number) {
  const result = addDays(date, days);
  return inclusiveDayCount(date, result) === days + 1 ? result : undefined;
}

/** @internal First day of the date's month. */
export function startOfMonth(date: DatePickerDate): DatePickerDate {
  return { year: date.year, month: date.month, day: 1 };
}

/** @internal Number of days in the date's month. */
export function getDaysInMonth(date: DatePickerDate) {
  const { year, month } = constrainDate(date);
  return daysInMonth(year, month);
}

/** @internal Number of days from `start` to `end`, both included. 0 when `end` is before `start`. */
export function inclusiveDayCount(start: DatePickerDate, end: DatePickerDate) {
  return Math.max(toJulianDay(end) - toJulianDay(start) + 1, 0);
}

/** @internal Every date from `start` to `end`, both included. */
export function eachDateInclusive(start: DatePickerDate, end: DatePickerDate) {
  // addDays stops at the last supported date, so count dates instead of comparing them.
  return Array.from({ length: inclusiveDayCount(start, end) }, (_, index) => addDays(start, index));
}

/** @internal Moves a date outside the year range to the nearest end of the range. */
export function clampDateToYearRange(date: DatePickerDate, yearRange: DatePickerYearRange) {
  if (date.year < yearRange.start) return { year: yearRange.start, month: 1, day: 1 };
  if (date.year > yearRange.end) return { year: yearRange.end, month: 12, day: 31 };
  return date;
}

/** @internal Moves a date outside the month range to the nearest end of the range. */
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

/** @internal Throws a `RangeError` unless the date is a Gregorian date in years 1-9999. */
export function assertValidDate(date: DatePickerDate, propName: string) {
  if (
    !Number.isInteger(date.year) ||
    !Number.isInteger(date.month) ||
    !Number.isInteger(date.day)
  ) {
    throw new RangeError(`DatePicker: ${propName}은 정수 year, month, day를 가져야 합니다.`);
  }

  const constrained = constrainDate(date);

  if (
    constrained.year !== date.year ||
    constrained.month !== date.month ||
    constrained.day !== date.day
  ) {
    throw new RangeError(`DatePicker: ${propName}은 유효한 Gregorian 날짜여야 합니다.`);
  }
}

/** @internal Throws a `RangeError` unless the date is valid and inside the year range. */
export function assertDateInYearRange(
  date: DatePickerDate,
  yearRange: DatePickerYearRange,
  propName: string,
) {
  assertValidDate(date, propName);

  if (date.year < yearRange.start || date.year > yearRange.end) {
    throw new RangeError(
      `DatePicker: ${propName}.year는 ${yearRange.start} 이상 ${yearRange.end} 이하여야 합니다.`,
    );
  }
}

/** @internal Throws a `RangeError` unless the value has an integer year and a month in 1-12. */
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

/** @internal Throws a `RangeError` unless the date is valid and inside the month range. */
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
