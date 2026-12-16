import { useCallback, useEffect, useMemo, useRef } from "@lynx-js/react";
import {
  addDays,
  addDaysWithinCalendar,
  assertValidDate,
  assertViewDateInRange,
  dateKey,
  datePickerPrimitive,
  getDatePickerCellState,
  getDayOfWeek,
  getMonthWeekStarts,
  getVisibleWeekCount,
  getWeekStart,
  normalizeViewDate,
  resolveDatePickerValue,
  resolveDatePickerViewDate,
  resolveMonthRange,
  startOfMonth,
  validateValue,
  validateYearRange,
  type DatePickerWeekStartsOn,
} from "@seed-design/headless-core";
import { datePickerParts } from "./datePickerParts";
import { getLocaleData, resolveLanguage } from "./locale";
import type {
  DatePickerAccessibilityLabels,
  DatePickerActions,
  DatePickerCell,
  DatePickerCellProps,
  DatePickerConstraint,
  DatePickerDate,
  DatePickerMonth,
  DatePickerSelectionMode,
  DatePickerValue,
  DatePickerVisibleRange,
  DatePickerWeek,
  UseDatePickerProps,
} from "./types";

const EMPTY_CONSTRAINTS: readonly DatePickerConstraint[] = [];
// Reuse per-date tap handlers; clear when the cache grows too large during long navigation.
const TAP_HANDLER_CACHE_LIMIT = 400;

type LynxSystemInfo = { platform?: string };
type LynxAccessibilityAnnounce = (options: { content: string }, callback: () => void) => void;

declare const SystemInfo: LynxSystemInfo | undefined;
declare const lynx: { accessibilityAnnounce?: LynxAccessibilityAnnounce } | undefined;

function getLocalToday(): DatePickerDate {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

function isIOS() {
  const systemInfo =
    (globalThis as typeof globalThis & { SystemInfo?: LynxSystemInfo }).SystemInfo ??
    (typeof SystemInfo === "undefined" ? undefined : SystemInfo);

  return systemInfo?.platform === "iOS";
}

function announce(content: string) {
  "background only";
  // `@lynx-js/types` does not declare this yet, so check at runtime before calling.
  if (typeof lynx === "undefined" || typeof lynx.accessibilityAnnounce !== "function") return;
  // The Android native module throws an argument-count error if the callback is omitted.
  lynx.accessibilityAnnounce({ content }, () => {});
}

export type UseDatePickerReturn = ReturnType<typeof useDatePicker>;

/**
 * Lynx Date Picker의 선택·이동 상태와 날짜 셀 목록을 만듭니다.
 *
 * React `useDatePicker`와 같은 값 모델을 쓰되, Lynx에 없는 키보드 탐색·roving focus·`focusDate`·RTL은
 * 제공하지 않습니다. 날짜 셀은 탭과 `accessibility-*` props를 받습니다.
 */
export function useDatePicker(props: UseDatePickerProps) {
  return useDatePickerRoot(props, { subscribe: true }).api;
}

/**
 * @internal Lets a root rendered with `subscribe: false` hand the selection and the wheel values to
 * the parts that show them; read them through `useDatePickerSelection` and `useDatePickerWheelValue`.
 */
export interface DatePickerSource {
  instance: NonNullable<ReturnType<typeof datePickerParts.getInstance>>;
  getDateCell: (date: DatePickerDate, value: DatePickerValue) => DatePickerCell;
}

/**
 * @internal Shared by `useDatePicker` and the styled DatePicker root. With `subscribe: false`, the
 * root re-renders only when the view date or the wheel open state changes, so `value`, the cell
 * selection in `months`, and the `wheel` values are only as fresh as the last render.
 */
export function useDatePickerRoot(
  props: UseDatePickerProps,
  { subscribe }: { subscribe: boolean },
) {
  const selectionMode: DatePickerSelectionMode = props.selectionMode ?? "single";
  const visibleRange: DatePickerVisibleRange = props.visibleRange ?? "month";
  const visibleWeekCount = getVisibleWeekCount(visibleRange);
  const language = resolveLanguage(props.locale);
  const localeData = getLocaleData(language);
  const weekStartsOn: DatePickerWeekStartsOn = props.weekStartsOn ?? 0;
  const today = props.today ?? getLocalToday();
  const yearRangeStart = props.yearRange?.start ?? today.year - 100;
  const yearRangeEnd = props.yearRange?.end ?? today.year + 100;

  const yearRange = useMemo(
    () => ({ start: yearRangeStart, end: yearRangeEnd }),
    [yearRangeEnd, yearRangeStart],
  );

  validateYearRange(yearRange);

  const monthRangeStartYear = props.monthRange?.start.year;
  const monthRangeStartMonth = props.monthRange?.start.month;
  const monthRangeEndYear = props.monthRange?.end.year;
  const monthRangeEndMonth = props.monthRange?.end.month;

  const monthRange = useMemo(
    () =>
      resolveMonthRange(
        yearRange,
        monthRangeStartYear === undefined ||
          monthRangeStartMonth === undefined ||
          monthRangeEndYear === undefined ||
          monthRangeEndMonth === undefined
          ? undefined
          : {
              start: { year: monthRangeStartYear, month: monthRangeStartMonth },
              end: { year: monthRangeEndYear, month: monthRangeEndMonth },
            },
      ),
    [monthRangeEndMonth, monthRangeEndYear, monthRangeStartMonth, monthRangeStartYear, yearRange],
  );

  // `today` may fall outside the visible range; range containment only affects the today indicator.
  assertValidDate(today, "today");
  validateValue(selectionMode, props.value, yearRange, monthRange, "value");
  validateValue(selectionMode, props.defaultValue, yearRange, monthRange, "defaultValue");

  if (
    selectionMode === "range" &&
    props.rangeStartReadOnly === true &&
    props.value === undefined &&
    props.defaultValue === undefined
  ) {
    throw new Error(
      "DatePicker: rangeStartReadOnly가 true이면 value 또는 defaultValue가 필요합니다.",
    );
  }

  if (props.viewDate !== undefined) {
    assertViewDateInRange(
      props.viewDate,
      yearRange,
      monthRange,
      visibleRange,
      weekStartsOn,
      "viewDate",
    );
  }

  if (props.defaultViewDate !== undefined) {
    assertViewDateInRange(
      props.defaultViewDate,
      yearRange,
      monthRange,
      visibleRange,
      weekStartsOn,
      "defaultViewDate",
    );
  }

  const viewDateYear = props.viewDate?.year;
  const viewDateMonth = props.viewDate?.month;
  const viewDateDay = props.viewDate?.day;

  const normalizedViewProp = useMemo(() => {
    if (viewDateYear === undefined || viewDateMonth === undefined || viewDateDay === undefined) {
      return undefined;
    }

    return normalizeViewDate(
      { year: viewDateYear, month: viewDateMonth, day: viewDateDay },
      visibleRange,
      weekStartsOn,
    );
  }, [viewDateDay, viewDateMonth, viewDateYear, visibleRange, weekStartsOn]);

  const constraints = props.constraints ?? EMPTY_CONSTRAINTS;
  const disabled = props.disabled ?? false;
  const readOnly = props.readOnly ?? false;
  const rangeStartReadOnly = selectionMode === "range" && props.rangeStartReadOnly === true;

  const { instance, api, options, state } = datePickerParts.useRoot(
    {
      selectionMode,
      value: props.value,
      defaultValue: props.defaultValue,
      onValueChange: props.onValueChange as ((value: DatePickerValue) => void) | undefined,
      viewDate: normalizedViewProp,
      defaultViewDate: props.defaultViewDate,
      onViewDateChange: props.onViewDateChange,
      visibleRange,
      weekStartsOn,
      yearRange,
      monthRange,
      constraints,
      today,
      disabled,
      readOnly,
      rangeStartReadOnly,
    },
    { subscribe },
  );

  const viewInstance = subscribe ? undefined : instance;
  datePickerParts.useSelector(viewInstance, (current) => current.viewDate);
  datePickerParts.useSelector(viewInstance, (current) => current.wheelOpen);

  const { wheelOpen: isWheelOpen, wheelDate } = state;
  const value = resolveDatePickerValue(state, options);

  // In uncontrolled mode, the stored value may belong to a previous visibleRange or weekStartsOn,
  // so normalize once so the grid, header, and navigation bounds all share the same anchor date.
  const viewDate = useMemo(
    () => resolveDatePickerViewDate({ viewDate: state.viewDate }, { visibleRange, weekStartsOn }),
    [state.viewDate, visibleRange, weekStartsOn],
  );

  const header = datePickerPrimitive.definition.slots.header(state, options);

  const accessibilityLabelsProp = props.accessibilityLabels;

  const accessibilityLabels: DatePickerAccessibilityLabels = useMemo(
    () => ({ ...localeData.accessibilityLabels, ...accessibilityLabelsProp }),
    [accessibilityLabelsProp, localeData],
  );

  const formatMonth = useCallback(
    (date: DatePickerDate) => localeData.formatYearMonth(date.year, date.month),
    [localeData],
  );

  const weekdayLabels = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const dayOfWeek = (weekStartsOn + index) % 7;

        return {
          key: String(dayOfWeek),
          short: localeData.weekdayShort[dayOfWeek]!,
          long: localeData.weekdayLong[dayOfWeek]!,
        };
      }),
    [localeData, weekStartsOn],
  );

  useEffect(() => {
    if (props.viewDate !== undefined) return;
    api.setViewDate(viewDate);
  }, [api, monthRange, props.viewDate, viewDate]);

  const actions: DatePickerActions = useMemo(
    () => ({
      navigateToDate: (date: DatePickerDate) => {
        api.navigateToDate(date);
      },
    }),
    [api],
  );

  // Keep a stable tap handler per date so cells whose selection state did not change do not re-render.
  const tapHandlersRef = useRef(new Map<string, () => void>());

  const getTapHandler = useCallback(
    (key: string, date: DatePickerDate) => {
      const handlers = tapHandlersRef.current;
      const existing = handlers.get(key);
      if (existing) return existing;
      if (handlers.size >= TAP_HANDLER_CACHE_LIMIT) handlers.clear();

      const handler = () => {
        "background only";
        api.select(date);
      };

      handlers.set(key, handler);
      return handler;
    },
    [api],
  );

  const ios = isIOS();

  const getDateCellForValue = useCallback(
    (date: DatePickerDate, currentValue: DatePickerValue): DatePickerCell => {
      const {
        isSelected,
        isRangeStart,
        isRangeEnd,
        isInRange,
        isUnavailable: unavailable,
        isRangeStartReadOnly,
        isToday,
      } = getDatePickerCellState(
        { value: currentValue },
        {
          selectionMode,
          rangeStartReadOnly,
          monthRange,
          constraints,
          today: { year: today.year, month: today.month, day: today.day },
          disabled,
          readOnly,
        },
        date,
      );

      const key = dateKey(date);
      const inactive = disabled || unavailable || isRangeStartReadOnly;

      const labelParts = [
        localeData.formatFullDate(date, localeData.weekdayLong[getDayOfWeek(date)]!),
      ];

      if (isToday) labelParts.push(accessibilityLabels.today);
      if (isRangeStartReadOnly) labelParts.push(accessibilityLabels.readOnlyRangeStart);
      // iOS reads selected/disabled state from traits; Android does not, so include them in the label.
      if (!ios && isSelected) labelParts.push(accessibilityLabels.selected);
      if (!ios && (disabled || unavailable)) labelParts.push(accessibilityLabels.unavailable);

      const cellProps: DatePickerCellProps = {
        bindtap: getTapHandler(key, date),
        "accessibility-element": true,
        "accessibility-label": labelParts.join(", "),
        "accessibility-traits": inactive ? "disabled" : isSelected ? "selected" : "button",
      };

      return {
        date,
        key,
        formattedDay: String(date.day),
        isToday,
        isSelected,
        isRangeStart,
        isRangeEnd,
        isInRange,
        isUnavailable: unavailable,
        isRangeStartReadOnly,
        interactive: !inactive && !readOnly,
        cellProps,
      };
    },
    [
      accessibilityLabels,
      constraints,
      disabled,
      getTapHandler,
      ios,
      localeData,
      monthRange,
      rangeStartReadOnly,
      readOnly,
      selectionMode,
      today.day,
      today.month,
      today.year,
    ],
  );

  const getDateCell = useCallback(
    (date: DatePickerDate) => getDateCellForValue(date, value),
    [getDateCellForValue, value],
  );

  const createMonth = useCallback(
    (monthDate: DatePickerDate): DatePickerMonth => {
      const month = startOfMonth(monthDate);

      const weeks = getMonthWeekStarts(month, weekStartsOn).map<DatePickerWeek>((weekStart) => {
        const cells = Array.from({ length: 7 }, (_, dayIndex) => {
          const date = addDaysWithinCalendar(weekStart, dayIndex);

          return date !== undefined && date.month === month.month && date.year === month.year
            ? getDateCell(date)
            : null;
        });

        return { key: dateKey(weekStart), cells };
      });

      return { key: dateKey(month), date: month, label: formatMonth(month), weeks };
    },
    [formatMonth, getDateCell, weekStartsOn],
  );

  const displayMonthDate = useMemo(
    () => ({ year: header.displayYear, month: header.displayMonth, day: 1 }),
    [header.displayMonth, header.displayYear],
  );

  const months = useMemo<readonly DatePickerMonth[]>(() => {
    if (visibleWeekCount === undefined) return [createMonth(viewDate)];

    const firstWeekStart = getWeekStart(viewDate, weekStartsOn);

    const weeks = Array.from({ length: visibleWeekCount }, (_, weekIndex) => {
      const weekStart = addDays(firstWeekStart, weekIndex * 7);

      const cells = Array.from({ length: 7 }, (_, index) => {
        // Leave slots after the last supported date empty.
        const date = addDaysWithinCalendar(firstWeekStart, weekIndex * 7 + index);
        return date === undefined ? null : getDateCell(date);
      });

      return { key: dateKey(weekStart), cells };
    });

    return [
      {
        key: dateKey(firstWeekStart),
        date: firstWeekStart,
        label: formatMonth(displayMonthDate),
        weeks,
      },
    ];
  }, [
    createMonth,
    displayMonthDate,
    formatMonth,
    getDateCell,
    viewDate,
    visibleWeekCount,
    weekStartsOn,
  ]);

  const headerLabel = formatMonth(displayMonthDate);

  // Announce the new header label to screen readers when navigation or the wheel changes the displayed month.
  const announcedHeaderLabelRef = useRef(headerLabel);

  useEffect(() => {
    "background only";
    if (announcedHeaderLabelRef.current === headerLabel) return;
    announcedHeaderLabelRef.current = headerLabel;
    announce(headerLabel);
  }, [headerLabel]);

  const previousLabel =
    visibleRange === "week"
      ? accessibilityLabels.previousWeek
      : visibleRange === "twoWeeks"
        ? accessibilityLabels.previousTwoWeeks
        : accessibilityLabels.previousMonth;

  const nextLabel =
    visibleRange === "week"
      ? accessibilityLabels.nextWeek
      : visibleRange === "twoWeeks"
        ? accessibilityLabels.nextTwoWeeks
        : accessibilityLabels.nextMonth;

  const yearOptions = useMemo(
    () =>
      Array.from({ length: yearRange.end - yearRange.start + 1 }, (_, index) => {
        const year = yearRange.start + index;
        return { value: String(year), label: localeData.formatYear(year) };
      }),
    [localeData, yearRange],
  );

  const monthOptions = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) => ({
        value: String(index + 1),
        label: localeData.formatMonthName(index + 1),
      })),
    [localeData],
  );

  const handlers = useMemo(
    () => ({
      changeWheelYear: (yearValue: string) => {
        "background only";
        api.setWheelYear(Number(yearValue));
      },
      changeWheelMonth: (monthValue: string) => {
        "background only";
        api.setWheelMonth(Number(monthValue));
      },
      closeWheel: () => {
        api.closeWheel();
      },
      toggleWheel: () => {
        "background only";
        api.toggleWheel();
      },
      movePrevious: () => {
        "background only";
        api.movePrevious();
      },
      moveNext: () => {
        "background only";
        api.moveNext();
      },
    }),
    [api],
  );

  const source: DatePickerSource = useMemo(
    () => ({ instance, getDateCell: getDateCellForValue }),
    [getDateCellForValue, instance],
  );

  const result = {
    selectionMode,
    visibleRange,
    value,
    viewDate,
    today,
    language,
    disabled,
    readOnly,
    weekdayLabels,
    months,
    headerLabel,
    isWheelOpen,
    // oxlint-disable-next-line seed/no-korean-comment -- part of exported UseDatePickerReturn
    /** 연·월 Wheel Picker에서 고른 월을 표시 날짜에 반영하고 닫습니다. 닫혀 있으면 아무것도 하지 않습니다. */
    closeWheel: handlers.closeWheel,
    accessibilityLabels,
    actions,
    wheel: {
      yearOptions,
      monthOptions,
      yearValue: String(wheelDate.year),
      monthValue: String(wheelDate.month),
      onYearValueChange: handlers.changeWheelYear,
      onMonthValueChange: handlers.changeWheelMonth,
    },
    previousButtonProps: {
      "accessibility-label": previousLabel,
      disabled: disabled || isWheelOpen || !header.canMovePrevious,
      bindtap: handlers.movePrevious,
    },
    nextButtonProps: {
      "accessibility-label": nextLabel,
      disabled: disabled || isWheelOpen || !header.canMoveNext,
      bindtap: handlers.moveNext,
    },
    monthYearButtonProps: {
      "accessibility-element": true as const,
      "accessibility-label": headerLabel,
      "accessibility-traits": disabled ? ("disabled" as const) : ("button" as const),
      "accessibility-value": isWheelOpen ? "expanded" : "collapsed",
      ...(disabled ? {} : { bindtap: handlers.toggleWheel }),
    },
  };

  return { api: result, source };
}

/**
 * @internal Current selection and date cells, for a root rendered with `subscribe: false`. Re-renders
 * the caller once per selection change, so cells below it update in a single commit.
 */
export function useDatePickerSelection(source: DatePickerSource) {
  const value = datePickerParts.useSelector(source.instance, resolveDatePickerValue);
  const { getDateCell } = source;

  const getCurrentDateCell = useCallback(
    (date: DatePickerDate) => getDateCell(date, value),
    [getDateCell, value],
  );

  return { value, getDateCell: getCurrentDateCell };
}

/** @internal Current wheel column values, for a root rendered with `subscribe: false`. */
export function useDatePickerWheelValue(source: DatePickerSource) {
  const wheelDate = datePickerParts.useSelector(source.instance, (state) => state.wheelDate);
  if (!wheelDate) throw new Error("DatePicker: the wheel requires a primitive instance.");
  return { yearValue: String(wheelDate.year), monthValue: String(wheelDate.month) };
}
