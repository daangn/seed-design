import {
  compareDates as domainCompareDates,
  dateKey as domainDateKey,
  isSameDate as domainIsSameDate,
} from "@seed-design/domain/calendar";
import type { DatePickerDate } from "./types";

export function compareDates(a: DatePickerDate, b: DatePickerDate): number {
  return domainCompareDates(a, b);
}

export function dateKey(date: DatePickerDate): string {
  return domainDateKey(date);
}

export function isSameDate(a: DatePickerDate | undefined, b: DatePickerDate | undefined): boolean {
  return domainIsSameDate(a, b);
}

export {
  dateOnOrAfter,
  dateOnOrBefore,
  excludeDates,
  maxSelectionCount,
  rangeDayCountAtLeast,
  rangeDayCountAtMost,
} from "./constraints";

export { DEFAULT_DATE_CELL_HEIGHT } from "./date";

export {
  type DatePickerActions,
  type DatePickerAriaLabels,
  type DatePickerCell,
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
