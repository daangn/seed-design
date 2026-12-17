import {
  compareDates as domainCompareDates,
  dateKey as domainDateKey,
  dateOnOrAfter as domainDateOnOrAfter,
  dateOnOrBefore as domainDateOnOrBefore,
  excludeDates as domainExcludeDates,
  isSameDate as domainIsSameDate,
  maxSelectionCount as domainMaxSelectionCount,
  rangeDayCountAtLeast as domainRangeDayCountAtLeast,
  rangeDayCountAtMost as domainRangeDayCountAtMost,
} from "@seed-design/domain/calendar";
import type { DatePickerConstraint, DatePickerDate } from "./types";

export function compareDates(a: DatePickerDate, b: DatePickerDate): number {
  return domainCompareDates(a, b);
}

export function dateKey(date: DatePickerDate): string {
  return domainDateKey(date);
}

export function isSameDate(a: DatePickerDate | undefined, b: DatePickerDate | undefined): boolean {
  return domainIsSameDate(a, b);
}

/** 양끝 날짜를 포함하여 `minDate` 이후 날짜만 선택할 수 있게 합니다. */
export function dateOnOrAfter(minDate: DatePickerDate): DatePickerConstraint {
  return domainDateOnOrAfter(minDate);
}

/** 양끝 날짜를 포함하여 `maxDate` 이전 날짜만 선택할 수 있게 합니다. */
export function dateOnOrBefore(maxDate: DatePickerDate): DatePickerConstraint {
  return domainDateOnOrBefore(maxDate);
}

/**
 * predicate가 `true`인 날짜를 제외합니다.
 *
 * Range의 기본 scope인 `"range"`는 시작일부터 후보 종료일까지 전체 구간을 검사합니다.
 * `"selection"`은 사용자가 직접 선택한 시작일과 종료일만 검사합니다.
 */
export function excludeDates(
  predicate: (date: DatePickerDate) => boolean,
  options?: { scope?: "selection" | "range" },
): DatePickerConstraint {
  return domainExcludeDates(predicate, options);
}

/** 시작일과 종료일을 포함한 Range의 최소 날짜 수를 제한합니다. */
export function rangeDayCountAtLeast(count: number): DatePickerConstraint {
  return domainRangeDayCountAtLeast(count);
}

/** 시작일과 종료일을 포함한 Range의 최대 날짜 수를 제한합니다. */
export function rangeDayCountAtMost(count: number): DatePickerConstraint {
  return domainRangeDayCountAtMost(count);
}

/** Multiple에서 선택할 수 있는 최대 날짜 수를 제한합니다. 기존 날짜의 선택 해제는 허용합니다. */
export function maxSelectionCount(count: number): DatePickerConstraint {
  return domainMaxSelectionCount(count);
}

export {
  type DatePickerAccessibilityLabels,
  type DatePickerActions,
  type DatePickerCell,
  type DatePickerCellProps,
  type DatePickerCellState,
  type DatePickerConstraint,
  type DatePickerConstraintContext,
  type DatePickerDate,
  type DatePickerMonth,
  type DatePickerMonthRange,
  type DatePickerMultipleProps,
  type DatePickerRangeProps,
  type DatePickerRangeValue,
  type DatePickerSelectionMode,
  type DatePickerSingleProps,
  type DatePickerValue,
  type DatePickerVisibleRange,
  type DatePickerWeek,
  type DatePickerYearMonth,
  type UseDatePickerProps,
} from "./types";

export { useDatePicker, type UseDatePickerReturn } from "./useDatePicker";
