import { createValue } from "../behaviors";
import { primitive } from "../compose";
import {
  assertDateInMonthRange,
  assertDateInYearRange,
  clampDateToMonthRange,
  compareYearMonths,
  isSameDate,
} from "./calendarDate";
import {
  getDateForMonthAndDay,
  getDisplayMonthDate,
  getViewMoveAvailability,
  getViewMoveTarget,
  normalizeViewDate,
} from "./calendarGrid";
import {
  getCellSelectionState,
  getInitialSelectedDate,
  getNextSelectionValue,
  isDateUnavailable,
} from "./selection";
import type {
  DatePickerConstraint,
  DatePickerDate,
  DatePickerMonthRange,
  DatePickerRangeValue,
  DatePickerSelectionMode,
  DatePickerValue,
  DatePickerVisibleRange,
  DatePickerWeekStartsOn,
  DatePickerYearRange,
} from "./types";

/** @internal Options resolved by the platform adapter. */
export interface DatePickerPrimitiveOptions {
  selectionMode: DatePickerSelectionMode;
  value?: DatePickerValue;
  defaultValue?: DatePickerValue;
  onValueChange?: (value: DatePickerValue) => void;
  /**
   * Controlled view date, already normalized for `visibleRange` and `weekStartsOn`. Keep the same
   * reference while it is unchanged.
   */
  viewDate?: DatePickerDate;
  defaultViewDate?: DatePickerDate;
  onViewDateChange?: (viewDate: DatePickerDate) => void;
  visibleRange: DatePickerVisibleRange;
  weekStartsOn: DatePickerWeekStartsOn;
  yearRange: DatePickerYearRange;
  monthRange: DatePickerMonthRange;
  constraints: readonly DatePickerConstraint[];
  today: DatePickerDate;
  disabled: boolean;
  readOnly: boolean;
  /** Only applies to `range`. */
  rangeStartReadOnly: boolean;
}

/** @internal */
export interface DatePickerPrimitiveState {
  value: DatePickerValue;
  /** May follow a previous `visibleRange` or `weekStartsOn`; read it through `resolveDatePickerViewDate`. */
  viewDate: DatePickerDate;
  wheelOpen: boolean;
  /** Month picked in the year/month wheel while it is open. */
  wheelDate: DatePickerDate;
  /** Month the header showed when the wheel opened. */
  wheelOpenedMonth: DatePickerDate;
}

/** @internal */
export interface DatePickerHeaderSlotState {
  /** Year of the month the header shows. */
  displayYear: number;
  /** Month the header shows. */
  displayMonth: number;
  /** Whether the view can move back, ignoring `disabled` and the open wheel. */
  canMovePrevious: boolean;
  /** Whether the view can move forward, ignoring `disabled` and the open wheel. */
  canMoveNext: boolean;
  wheelOpen: boolean;
  wheelYear: number;
  wheelMonth: number;
  disabled: boolean;
}

/** @internal */
export interface DatePickerCellSlotState {
  isSelected: boolean;
  isRangeStart: boolean;
  isRangeEnd: boolean;
  isInRange: boolean;
  /** Whether a range has both ends selected. */
  isRangeComplete: boolean;
  isUnavailable: boolean;
  isRangeStartReadOnly: boolean;
  isToday: boolean;
  disabled: boolean;
  readOnly: boolean;
}

const EMPTY_DATES: readonly DatePickerDate[] = [];
// `createValue` requires a fallback, but the `defaultValue` accessor of `viewDate` always resolves.
const UNUSED_VIEW_DATE: DatePickerDate = { year: 1, month: 1, day: 1 };

/** @internal View date normalized for the current `visibleRange` and `weekStartsOn`. */
export function resolveDatePickerViewDate(
  state: Pick<DatePickerPrimitiveState, "viewDate">,
  options: Pick<DatePickerPrimitiveOptions, "visibleRange" | "weekStartsOn">,
) {
  return normalizeViewDate(state.viewDate, options.visibleRange, options.weekStartsOn);
}

/**
 * @internal Selected value for the current `selectionMode`. The stored value may follow a previous
 * mode, so an empty `multiple` selection reads as an empty array.
 */
export function resolveDatePickerValue(
  state: Pick<DatePickerPrimitiveState, "value">,
  options: Pick<DatePickerPrimitiveOptions, "selectionMode">,
) {
  return state.value ?? (options.selectionMode === "multiple" ? EMPTY_DATES : undefined);
}

/** @internal Semantic state of one date cell. */
export function getDatePickerCellState(
  state: Pick<DatePickerPrimitiveState, "value">,
  options: Pick<
    DatePickerPrimitiveOptions,
    | "selectionMode"
    | "rangeStartReadOnly"
    | "monthRange"
    | "constraints"
    | "today"
    | "disabled"
    | "readOnly"
  >,
  date: DatePickerDate,
): DatePickerCellSlotState {
  const { selectionMode, rangeStartReadOnly, monthRange, constraints } = options;
  const value = resolveDatePickerValue(state, options);
  const selection = getCellSelectionState(selectionMode, value, date);

  return {
    ...selection,
    isRangeComplete:
      selectionMode === "range" && (value as DatePickerRangeValue | undefined)?.end !== undefined,
    isUnavailable: isDateUnavailable(
      { selectionMode, value, rangeStartReadOnly, monthRange, constraints },
      date,
    ),
    isRangeStartReadOnly: rangeStartReadOnly && selection.isRangeStart,
    isToday: isSameDate(options.today, date),
    disabled: options.disabled,
    readOnly: options.readOnly,
  };
}

function parseDateKey(key: string): DatePickerDate {
  const [year, month, day] = key.split("-").map(Number);
  return { year: year!, month: month!, day: day! };
}

function getDisplayMonth(state: DatePickerPrimitiveState, options: DatePickerPrimitiveOptions) {
  return getDisplayMonthDate(
    resolveDatePickerViewDate(state, options),
    options.visibleRange,
    options.weekStartsOn,
    options.monthRange,
  );
}

const datePickerHeaderSlot = (
  state: DatePickerPrimitiveState,
  options: DatePickerPrimitiveOptions,
): DatePickerHeaderSlotState => {
  const viewDate = resolveDatePickerViewDate(state, options);
  const displayMonth = getDisplayMonth(state, options);

  const { previous, next } = getViewMoveAvailability(
    viewDate,
    options.visibleRange,
    options.monthRange,
  );

  return {
    displayYear: displayMonth.year,
    displayMonth: displayMonth.month,
    canMovePrevious: previous,
    canMoveNext: next,
    wheelOpen: state.wheelOpen,
    wheelYear: state.wheelDate.year,
    wheelMonth: state.wheelDate.month,
    disabled: options.disabled,
  };
};

/** @internal */
export const datePickerPrimitive = /*#__PURE__*/ (() =>
  primitive<DatePickerPrimitiveOptions>("date-picker")
    .use(
      createValue("value", {
        fallback: undefined as DatePickerValue,
        defaultValue: (options) =>
          options.defaultValue ?? (options.selectionMode === "multiple" ? EMPTY_DATES : undefined),
      }),
    )
    .use(
      createValue("viewDate", {
        fallback: UNUSED_VIEW_DATE,
        defaultValue: (options) =>
          normalizeViewDate(
            clampDateToMonthRange(
              options.defaultViewDate ??
                getInitialSelectedDate(
                  options.selectionMode,
                  options.value ?? options.defaultValue,
                ) ??
                options.today,
              options.monthRange,
            ),
            options.visibleRange,
            options.weekStartsOn,
          ),
      }),
    )
    .use({
      name: "wheel",
      state: (_options, base) => ({
        wheelOpen: false,
        wheelDate: base.viewDate,
        wheelOpenedMonth: base.viewDate,
      }),
      api: () => ({}),
    })
    .define({
      api: ({ value, viewDate }, { options, get, set }) => {
        const setViewDate = (date: DatePickerDate) => {
          const currentOptions = options();
          const { monthRange, visibleRange, weekStartsOn } = currentOptions;
          const clamped = clampDateToMonthRange(date, monthRange);
          const normalized = normalizeViewDate(clamped, visibleRange, weekStartsOn);
          const current = resolveDatePickerViewDate(get(), currentOptions);
          return isSameDate(normalized, current) ? false : viewDate.set(normalized);
        };

        const move = (direction: -1 | 1) => {
          const state = get();
          if (state.wheelOpen) return undefined;
          const currentOptions = options();

          const target = getViewMoveTarget(
            resolveDatePickerViewDate(state, currentOptions),
            currentOptions.visibleRange,
            direction,
            currentOptions.monthRange,
          );

          setViewDate(target);
          return target;
        };

        const closeWheel = () => {
          const state = get();
          if (!state.wheelOpen) return undefined;
          set({ wheelOpen: false });
          // Keep the current view when the wheel month is unchanged: a `navigateToDate` made while
          // open stays, and Week does not jump to the week of the 1st.
          if (compareYearMonths(state.wheelDate, state.wheelOpenedMonth) === 0) return undefined;

          // The Two Weeks header shows the month of the first row's middle date. The middle date of
          // the week containing the 4th always falls on the 1st-7th, so the chosen month stays.
          const target =
            options().visibleRange === "twoWeeks"
              ? getDateForMonthAndDay(state.wheelDate.year, state.wheelDate.month, 4)
              : state.wheelDate;

          setViewDate(target);
          return target;
        };

        return {
          /** Selects a date as a user would; ignored while disabled, read-only, or unavailable. */
          select: (date: DatePickerDate) => {
            const currentOptions = options();
            if (currentOptions.disabled || currentOptions.readOnly) return false;
            const state = get();
            if (getDatePickerCellState(state, currentOptions, date).isUnavailable) return false;

            const next = getNextSelectionValue(
              {
                selectionMode: currentOptions.selectionMode,
                value: resolveDatePickerValue(state, currentOptions),
                rangeStartReadOnly: currentOptions.rangeStartReadOnly,
              },
              date,
            );

            return next === undefined ? false : value.set(next);
          },
          /** Clamps the date to the month range and shows it. Does not validate the date. */
          setViewDate,
          /** Shows a date after validating it against the year and month ranges. */
          navigateToDate: (date: DatePickerDate) => {
            const { yearRange, monthRange } = options();
            assertDateInYearRange(date, yearRange, "actions.navigateToDate(date)");
            assertDateInMonthRange(date, monthRange, "actions.navigateToDate(date)");
            return setViewDate(date);
          },
          /** Returns the move target, or `undefined` while the wheel is open. */
          movePrevious: () => move(-1),
          /** Returns the move target, or `undefined` while the wheel is open. */
          moveNext: () => move(1),
          /** Opens the wheel at the header month, or closes it like `closeWheel`. */
          toggleWheel: () => {
            const state = get();
            if (state.wheelOpen) return closeWheel();
            const displayMonth = getDisplayMonth(state, options());
            set({ wheelOpen: true, wheelDate: displayMonth, wheelOpenedMonth: displayMonth });
            return undefined;
          },
          /** Closes the wheel and shows the picked month. Returns the view target when the month changed. */
          closeWheel,
          setWheelYear: (year: number) => {
            const { wheelDate } = get();
            set({ wheelDate: getDateForMonthAndDay(year, wheelDate.month, 1) });
          },
          setWheelMonth: (month: number) => {
            const { wheelDate } = get();
            set({ wheelDate: getDateForMonthAndDay(wheelDate.year, month, 1) });
          },
        };
      },
      slots: {
        header: datePickerHeaderSlot,
        cell: (state, options, key) => getDatePickerCellState(state, options, parseDateKey(key)),
      },
    }))();
