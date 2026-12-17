/**
 * Calendar date in the Gregorian calendar without time or time zone.
 * @internal
 */
export interface DatePickerDate {
  /** Year in the Gregorian calendar. */
  year: number;
  /** Month from 1 to 12. */
  month: number;
  /** Day of the month that exists in the given year and month. */
  day: number;
}

/** @internal */
export interface DatePickerRangeValue {
  /** Start date of the selected range. */
  start: DatePickerDate;
  /** End date of the selected range, or `undefined` while only the start date is selected. */
  end?: DatePickerDate;
}

/**
 * Year and month in the Gregorian calendar.
 * @internal
 */
export interface DatePickerYearMonth {
  /** Year in the Gregorian calendar. */
  year: number;
  /** Month from 1 to 12. */
  month: number;
}

/** @internal */
export interface DatePickerMonthRange {
  /** First visible month in the range. */
  start: DatePickerYearMonth;
  /** Last visible month in the range. */
  end: DatePickerYearMonth;
}

/** @internal */
export type DatePickerSelectionMode = "single" | "range" | "multiple";
/** @internal */
export type DatePickerVisibleRange = "month" | "twoMonths" | "continuous" | "week" | "twoWeeks";

/** @internal */
export type DatePickerValue =
  | DatePickerDate
  | DatePickerRangeValue
  | readonly DatePickerDate[]
  | undefined;

/** @internal */
export interface DatePickerConstraintContext {
  /** Current selection mode. */
  selectionMode: DatePickerSelectionMode;
  /** Current selection value. */
  value: DatePickerValue;
  /** Start date when selecting the end date of a range. */
  rangeStart: DatePickerDate | undefined;
  /** Whether the candidate date is being selected or deselected. */
  action: "select" | "deselect";
}

/**
 * Returns `true` when the candidate date can be selected.
 * Single-argument `(date) => boolean` predicates are also supported.
 * @internal
 */
export type DatePickerConstraint = (
  candidate: DatePickerDate,
  context: DatePickerConstraintContext,
) => boolean;

/** @internal Day of week a week starts on. 0 is Sunday and 6 is Saturday. */
export type DatePickerWeekStartsOn = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** @internal Inclusive year bounds of a DatePicker. */
export interface DatePickerYearRange {
  start: number;
  end: number;
}
