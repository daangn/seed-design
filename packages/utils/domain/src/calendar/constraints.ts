import { compareDates, eachDateInclusive, inclusiveDayCount } from "./calendarDate";
import type { DatePickerConstraint, DatePickerDate } from "./types";

/**
 * Allows selecting dates on or after `minDate` (inclusive).
 * @internal
 */
export function dateOnOrAfter(minDate: DatePickerDate): DatePickerConstraint {
  return (candidate) => compareDates(candidate, minDate) >= 0;
}

/**
 * Allows selecting dates on or before `maxDate` (inclusive).
 * @internal
 */
export function dateOnOrBefore(maxDate: DatePickerDate): DatePickerConstraint {
  return (candidate) => compareDates(candidate, maxDate) <= 0;
}

/**
 * Excludes dates where `predicate` returns `true`.
 * In range mode, the default scope `"range"` checks every date from start through candidate end;
 * `"selection"` checks only the selected start and end dates.
 * @internal
 */
export function excludeDates(
  predicate: (date: DatePickerDate) => boolean,
  options: { scope?: "selection" | "range" } = {},
): DatePickerConstraint {
  const { scope = "range" } = options;

  return (candidate, context) => {
    if (predicate(candidate)) return false;

    if (
      scope !== "range" ||
      context.selectionMode !== "range" ||
      context.rangeStart === undefined ||
      compareDates(candidate, context.rangeStart) < 0
    ) {
      return true;
    }

    return !eachDateInclusive(context.rangeStart, candidate).some(predicate);
  };
}

/**
 * Requires a range selection to include at least `count` days (inclusive).
 * @internal
 */
export function rangeDayCountAtLeast(count: number): DatePickerConstraint {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError("DatePicker: rangeDayCountAtLeast의 count는 1 이상의 정수여야 합니다.");
  }

  return (candidate, context) => {
    if (
      context.selectionMode !== "range" ||
      context.rangeStart === undefined ||
      compareDates(candidate, context.rangeStart) < 0
    ) {
      return true;
    }

    return inclusiveDayCount(context.rangeStart, candidate) >= count;
  };
}

/**
 * Limits a range selection to at most `count` days (inclusive).
 * @internal
 */
export function rangeDayCountAtMost(count: number): DatePickerConstraint {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError("DatePicker: rangeDayCountAtMost의 count는 1 이상의 정수여야 합니다.");
  }

  return (candidate, context) => {
    if (
      context.selectionMode !== "range" ||
      context.rangeStart === undefined ||
      compareDates(candidate, context.rangeStart) < 0
    ) {
      return true;
    }

    return inclusiveDayCount(context.rangeStart, candidate) <= count;
  };
}

/**
 * Limits the maximum number of selected dates in multiple mode while still allowing deselection.
 * @internal
 */
export function maxSelectionCount(count: number): DatePickerConstraint {
  if (!Number.isInteger(count) || count < 1) {
    throw new RangeError("DatePicker: maxSelectionCount의 count는 1 이상의 정수여야 합니다.");
  }

  return (_candidate, context) => {
    if (context.selectionMode !== "multiple") return true;
    if (context.action === "deselect") return true;
    const value = (context.value ?? []) as readonly DatePickerDate[];
    return value.length < count;
  };
}
