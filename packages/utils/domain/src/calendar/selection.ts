import {
  assertDateInMonthRange,
  assertDateInYearRange,
  assertValidYearMonth,
  compareDates,
  compareYearMonths,
  dateKey,
  isSameDate,
} from "./calendarDate";
import type {
  DatePickerConstraint,
  DatePickerConstraintContext,
  DatePickerDate,
  DatePickerMonthRange,
  DatePickerRangeValue,
  DatePickerSelectionMode,
  DatePickerValue,
  DatePickerYearRange,
} from "./types";

/** @internal Selection inputs shared by the selection rules. */
export interface DatePickerSelectionState {
  selectionMode: DatePickerSelectionMode;
  value: DatePickerValue;
  /** Only applies to `range`. */
  rangeStartReadOnly: boolean;
}

/** @internal Inputs that decide whether a date can be selected. */
export interface DatePickerAvailabilityState extends DatePickerSelectionState {
  monthRange: DatePickerMonthRange;
  constraints: readonly DatePickerConstraint[];
}

/** @internal Selection state of one date cell. */
export interface DatePickerCellSelectionState {
  isSelected: boolean;
  isRangeStart: boolean;
  isRangeEnd: boolean;
  isInRange: boolean;
}

/** @internal Earliest selected date, used as the initial view and focus target. */
export function getInitialSelectedDate(mode: DatePickerSelectionMode, value: DatePickerValue) {
  if (mode === "single") return value as DatePickerDate | undefined;
  if (mode === "range") return (value as DatePickerRangeValue | undefined)?.start;
  return [...((value as readonly DatePickerDate[] | undefined) ?? [])].sort(compareDates)[0];
}

/** @internal Throws a `RangeError` unless the year range has integer ends with `start <= end`. */
export function validateYearRange(yearRange: DatePickerYearRange) {
  if (
    !Number.isInteger(yearRange.start) ||
    !Number.isInteger(yearRange.end) ||
    yearRange.start > yearRange.end
  ) {
    throw new RangeError(
      "DatePicker: yearRange.start와 yearRange.end는 start <= end인 정수여야 합니다.",
    );
  }
}

/** @internal Validated month range. Defaults to every month of the year range. */
export function resolveMonthRange(
  yearRange: DatePickerYearRange,
  monthRange: DatePickerMonthRange | undefined,
): DatePickerMonthRange {
  const resolved =
    monthRange ??
    ({
      start: { year: yearRange.start, month: 1 },
      end: { year: yearRange.end, month: 12 },
    } satisfies DatePickerMonthRange);

  assertValidYearMonth(resolved.start, "monthRange.start");
  assertValidYearMonth(resolved.end, "monthRange.end");

  if (compareYearMonths(resolved.start, resolved.end) > 0) {
    throw new RangeError("DatePicker: monthRange.start는 monthRange.end보다 늦을 수 없습니다.");
  }

  if (resolved.start.year < yearRange.start || resolved.end.year > yearRange.end) {
    throw new RangeError("DatePicker: monthRange는 yearRange 안에 있어야 합니다.");
  }

  return resolved;
}

/** @internal Throws a `RangeError` unless the value fits the selection mode and both ranges. */
export function validateValue(
  mode: DatePickerSelectionMode,
  value: DatePickerValue,
  yearRange: DatePickerYearRange,
  monthRange: DatePickerMonthRange,
  propName: string,
) {
  if (value === undefined) return;

  if (mode === "single") {
    assertDateInYearRange(value as DatePickerDate, yearRange, propName);
    assertDateInMonthRange(value as DatePickerDate, monthRange, propName);
    return;
  }

  if (mode === "range") {
    const range = value as DatePickerRangeValue;
    assertDateInYearRange(range.start, yearRange, `${propName}.start`);
    assertDateInMonthRange(range.start, monthRange, `${propName}.start`);

    if (range.end !== undefined) {
      assertDateInYearRange(range.end, yearRange, `${propName}.end`);
      assertDateInMonthRange(range.end, monthRange, `${propName}.end`);

      if (compareDates(range.start, range.end) > 0) {
        throw new RangeError(`DatePicker: ${propName}.start는 end보다 늦을 수 없습니다.`);
      }
    }

    return;
  }

  const dates = value as readonly DatePickerDate[];
  const keys = new Set<string>();

  for (const [index, date] of dates.entries()) {
    assertDateInYearRange(date, yearRange, `${propName}[${index}]`);
    assertDateInMonthRange(date, monthRange, `${propName}[${index}]`);
    const key = dateKey(date);

    if (keys.has(key)) {
      throw new RangeError(`DatePicker: ${propName}에는 중복 날짜를 전달할 수 없습니다.`);
    }

    keys.add(key);
  }
}

/** @internal Context passed to constraints for a candidate date. */
export function getConstraintContext(
  state: DatePickerSelectionState,
  candidate: DatePickerDate,
): DatePickerConstraintContext {
  const { selectionMode, value, rangeStartReadOnly } = state;

  const multipleValue =
    selectionMode === "multiple" ? (value as readonly DatePickerDate[]) : undefined;

  const rangeValue =
    selectionMode === "range" ? (value as DatePickerRangeValue | undefined) : undefined;

  const action =
    multipleValue?.some((selectedDate) => isSameDate(selectedDate, candidate)) === true
      ? "deselect"
      : "select";

  return {
    selectionMode,
    value,
    rangeStart: rangeStartReadOnly || rangeValue?.end === undefined ? rangeValue?.start : undefined,
    action,
  };
}

/**
 * @internal Whether a date cannot be selected: outside the month range, before a read-only range
 * start, or rejected by a constraint. A read-only range start itself stays available.
 */
export function isDateUnavailable(state: DatePickerAvailabilityState, date: DatePickerDate) {
  const { monthRange, rangeStartReadOnly, constraints } = state;

  if (
    compareYearMonths(date, monthRange.start) < 0 ||
    compareYearMonths(date, monthRange.end) > 0
  ) {
    return true;
  }

  const rangeValue =
    state.selectionMode === "range" ? (state.value as DatePickerRangeValue | undefined) : undefined;

  if (rangeStartReadOnly && isSameDate(date, rangeValue?.start)) return false;

  if (
    rangeStartReadOnly &&
    rangeValue?.start !== undefined &&
    compareDates(date, rangeValue.start) < 0
  ) {
    return true;
  }

  const context = getConstraintContext(state, date);
  return constraints.some((constraint) => !constraint(date, context));
}

/**
 * @internal Value after the user selects a date, or `undefined` when the value stays the same.
 * Callers check disabled, read-only, and availability first.
 */
export function getNextSelectionValue(
  state: DatePickerSelectionState,
  date: DatePickerDate,
): DatePickerValue {
  const { selectionMode, value, rangeStartReadOnly } = state;

  if (selectionMode === "single") {
    return isSameDate(value as DatePickerDate | undefined, date) ? undefined : date;
  }

  if (selectionMode === "multiple") {
    const current = [...((value as readonly DatePickerDate[] | undefined) ?? [])];
    const selectedIndex = current.findIndex((selectedDate) => isSameDate(selectedDate, date));

    if (selectedIndex >= 0) current.splice(selectedIndex, 1);
    else current.push(date);

    return current.sort(compareDates);
  }

  const range = value as DatePickerRangeValue | undefined;

  if (rangeStartReadOnly) {
    if (range === undefined || compareDates(date, range.start) <= 0) return undefined;
    if (isSameDate(date, range.end)) return undefined;
    return { start: range.start, end: date };
  }

  if (range === undefined || range.end !== undefined || compareDates(date, range.start) < 0) {
    return { start: date };
  }

  return { start: range.start, end: date };
}

/** @internal Selection state of a date cell for the current value. */
export function getCellSelectionState(
  selectionMode: DatePickerSelectionMode,
  value: DatePickerValue,
  date: DatePickerDate,
): DatePickerCellSelectionState {
  if (selectionMode !== "range") {
    const isSelected =
      selectionMode === "single"
        ? isSameDate(value as DatePickerDate | undefined, date)
        : ((value as readonly DatePickerDate[] | undefined) ?? []).some((selectedDate) =>
            isSameDate(selectedDate, date),
          );

    return { isSelected, isRangeStart: false, isRangeEnd: false, isInRange: false };
  }

  const range = value as DatePickerRangeValue | undefined;
  const isRangeStart = isSameDate(range?.start, date);
  const isRangeEnd = isSameDate(range?.end, date);

  const isInRange =
    range?.end !== undefined &&
    compareDates(date, range.start) > 0 &&
    compareDates(date, range.end) < 0;

  const isSelected =
    range !== undefined &&
    (range.end === undefined
      ? isRangeStart
      : compareDates(date, range.start) >= 0 && compareDates(date, range.end) <= 0);

  return { isSelected, isRangeStart, isRangeEnd, isInRange };
}

const EMPTY_DATES: readonly DatePickerDate[] = [];

/**
 * Selected value for the current `selectionMode`. The stored value may follow a previous mode, so
 * an empty `multiple` selection reads as an empty array.
 * @internal
 */
export function resolveDatePickerValue(
  selectionMode: DatePickerSelectionMode,
  value: DatePickerValue,
): DatePickerValue {
  return value ?? (selectionMode === "multiple" ? EMPTY_DATES : undefined);
}
