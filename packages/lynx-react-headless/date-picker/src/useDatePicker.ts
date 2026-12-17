import { useCallback, useEffect, useMemo, useRef, useState } from "@lynx-js/react";
import {
  addDays,
  addDaysWithinCalendar,
  assertDateInMonthRange,
  assertDateInYearRange,
  assertValidDate,
  assertViewDateInRange,
  clampDateToMonthRange,
  compareYearMonths,
  dateKey,
  getCellSelectionState as getCoreCellSelectionState,
  getDateForMonthAndDay,
  getDayOfWeek,
  getDisplayMonthDate,
  getInitialSelectedDate,
  getMonthWeekStarts,
  getNextSelectionValue,
  getViewMoveAvailability,
  getViewMoveTarget,
  getVisibleWeekCount,
  getWeekStart,
  isDateUnavailable,
  isSameDate,
  normalizeViewDate,
  resolveDatePickerValue,
  resolveMonthRange,
  startOfMonth,
  validateValue,
  validateYearRange,
  type DatePickerWeekStartsOn,
} from "@seed-design/domain/calendar";
import { useControllableState } from "@seed-design/lynx-react-use-controllable-state";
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

  const [rawValue, setValue] = useControllableState<DatePickerValue>({
    value: props.value,
    defaultValue: props.defaultValue ?? resolveDatePickerValue(selectionMode, undefined),
    onChange: props.onValueChange as ((value: DatePickerValue) => void) | undefined,
  });

  const value = resolveDatePickerValue(selectionMode, rawValue);

  const initialSelectedDate = getInitialSelectedDate(
    selectionMode,
    props.value ?? props.defaultValue,
  );

  const initialViewSource = clampDateToMonthRange(
    props.viewDate ?? props.defaultViewDate ?? initialSelectedDate ?? today,
    monthRange,
  );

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

  const [storedViewDate, setViewDateState] = useControllableState<DatePickerDate>({
    value: normalizedViewProp,
    defaultValue: normalizeViewDate(initialViewSource, visibleRange, weekStartsOn),
    onChange: props.onViewDateChange,
  });

  // In uncontrolled mode, the stored value may belong to a previous visibleRange or weekStartsOn,
  // so normalize once so the grid, header, and navigation bounds all share the same anchor date.
  const viewDate = useMemo(
    () => normalizeViewDate(storedViewDate, visibleRange, weekStartsOn),
    [storedViewDate, visibleRange, weekStartsOn],
  );

  const [isWheelOpen, setIsWheelOpen] = useState(false);
  const [wheelViewDate, setWheelViewDate] = useState<DatePickerDate>(viewDate);
  const wheelOpenedMonthRef = useRef<DatePickerDate>(viewDate);
  const constraints = props.constraints ?? EMPTY_CONSTRAINTS;
  const accessibilityLabelsProp = props.accessibilityLabels;

  const accessibilityLabels: DatePickerAccessibilityLabels = useMemo(
    () => ({ ...localeData.accessibilityLabels, ...accessibilityLabelsProp }),
    [accessibilityLabelsProp, localeData],
  );

  const disabled = props.disabled ?? false;
  const readOnly = props.readOnly ?? false;
  const rangeStartReadOnly = selectionMode === "range" && props.rangeStartReadOnly === true;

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

  const isUnavailable = useCallback(
    (date: DatePickerDate) =>
      isDateUnavailable(
        { selectionMode, value, rangeStartReadOnly, monthRange, constraints },
        date,
      ),
    [constraints, monthRange, rangeStartReadOnly, selectionMode, value],
  );

  const setViewDate = useCallback(
    (date: DatePickerDate) => {
      const clamped = clampDateToMonthRange(date, monthRange);
      const normalized = normalizeViewDate(clamped, visibleRange, weekStartsOn);
      if (!isSameDate(normalized, viewDate)) setViewDateState(normalized);
    },
    [monthRange, setViewDateState, viewDate, visibleRange, weekStartsOn],
  );

  useEffect(() => {
    if (props.viewDate !== undefined) return;
    const clampedViewDate = clampDateToMonthRange(viewDate, monthRange);
    if (!isSameDate(clampedViewDate, viewDate)) setViewDate(clampedViewDate);
  }, [monthRange, props.viewDate, setViewDate, viewDate]);

  const navigateToDate = useCallback(
    (date: DatePickerDate) => {
      assertDateInYearRange(date, yearRange, "actions.navigateToDate(date)");
      assertDateInMonthRange(date, monthRange, "actions.navigateToDate(date)");
      setViewDate(date);
    },
    [monthRange, setViewDate, yearRange],
  );

  const actions: DatePickerActions = useMemo(() => ({ navigateToDate }), [navigateToDate]);

  const selectDate = useCallback(
    (date: DatePickerDate) => {
      if (disabled || readOnly || isUnavailable(date)) return;

      const nextValue = getNextSelectionValue({ selectionMode, value, rangeStartReadOnly }, date);

      if (nextValue !== undefined) setValue(nextValue);
    },
    [disabled, isUnavailable, rangeStartReadOnly, readOnly, selectionMode, setValue, value],
  );

  // Keep a stable tap handler per date so cells whose selection state did not change do not re-render.
  const selectDateRef = useRef(selectDate);
  selectDateRef.current = selectDate;
  const tapHandlersRef = useRef(new Map<string, () => void>());

  const getTapHandler = useCallback((key: string, date: DatePickerDate) => {
    const handlers = tapHandlersRef.current;
    const existing = handlers.get(key);
    if (existing) return existing;
    if (handlers.size >= TAP_HANDLER_CACHE_LIMIT) handlers.clear();

    const handler = () => {
      "background only";
      selectDateRef.current(date);
    };

    handlers.set(key, handler);
    return handler;
  }, []);

  const getCellSelectionState = useCallback(
    (date: DatePickerDate) => getCoreCellSelectionState(selectionMode, value, date),
    [selectionMode, value],
  );

  const ios = isIOS();

  const getDateCell = useCallback(
    (date: DatePickerDate): DatePickerCell => {
      const selectionState = getCellSelectionState(date);
      const unavailable = isUnavailable(date);
      const isToday = isSameDate(today, date);
      const key = dateKey(date);
      const isRangeStartReadOnly = rangeStartReadOnly && selectionState.isRangeStart;
      const inactive = disabled || unavailable || isRangeStartReadOnly;

      const labelParts = [
        localeData.formatFullDate(date, localeData.weekdayLong[getDayOfWeek(date)]!),
      ];

      if (isToday) labelParts.push(accessibilityLabels.today);
      if (isRangeStartReadOnly) labelParts.push(accessibilityLabels.readOnlyRangeStart);
      // iOS reads selected/disabled state from traits; Android does not, so include them in the label.
      if (!ios && selectionState.isSelected) labelParts.push(accessibilityLabels.selected);
      if (!ios && (disabled || unavailable)) labelParts.push(accessibilityLabels.unavailable);

      const cellProps: DatePickerCellProps = {
        bindtap: getTapHandler(key, date),
        "accessibility-element": true,
        "accessibility-label": labelParts.join(", "),
        "accessibility-traits": inactive
          ? "disabled"
          : selectionState.isSelected
            ? "selected"
            : "button",
      };

      return {
        date,
        key,
        formattedDay: String(date.day),
        isToday,
        ...selectionState,
        isUnavailable: unavailable,
        isRangeStartReadOnly,
        interactive: !inactive && !readOnly,
        cellProps,
      };
    },
    [
      accessibilityLabels,
      disabled,
      getCellSelectionState,
      getTapHandler,
      ios,
      isUnavailable,
      localeData,
      rangeStartReadOnly,
      readOnly,
      today.day,
      today.month,
      today.year,
    ],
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
    () => getDisplayMonthDate(viewDate, visibleRange, weekStartsOn, monthRange),
    [monthRange, viewDate, visibleRange, weekStartsOn],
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

  const moveView = useCallback(
    (direction: -1 | 1) => {
      if (isWheelOpen) return;
      setViewDate(getViewMoveTarget(viewDate, visibleRange, direction, monthRange));
    },
    [isWheelOpen, monthRange, setViewDate, viewDate, visibleRange],
  );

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

  const { previous: canMovePrevious, next: canMoveNext } = getViewMoveAvailability(
    viewDate,
    visibleRange,
    monthRange,
  );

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

  const changeWheelYear = useCallback((yearValue: string) => {
    "background only";
    setWheelViewDate((current) => getDateForMonthAndDay(Number(yearValue), current.month, 1));
  }, []);

  const changeWheelMonth = useCallback((monthValue: string) => {
    "background only";
    setWheelViewDate((current) => getDateForMonthAndDay(current.year, Number(monthValue), 1));
  }, []);

  const closeWheel = useCallback(() => {
    if (!isWheelOpen) return;
    setIsWheelOpen(false);
    // Keep the current view if the wheel selection did not change, preserving any `navigateToDate`
    // call made while open and avoiding jumping to the week of the 1st in Week mode.
    if (compareYearMonths(wheelViewDate, wheelOpenedMonthRef.current) === 0) return;

    // Two Weeks uses the middle day of the first row for its header month; the week containing the 4th
    // always has its middle day within days 1-7 of that month, keeping the header and wheel in sync.
    setViewDate(
      visibleRange === "twoWeeks"
        ? getDateForMonthAndDay(wheelViewDate.year, wheelViewDate.month, 4)
        : wheelViewDate,
    );
  }, [isWheelOpen, setViewDate, visibleRange, wheelViewDate]);

  const toggleWheel = useCallback(() => {
    "background only";

    if (isWheelOpen) {
      closeWheel();
      return;
    }

    wheelOpenedMonthRef.current = displayMonthDate;
    setWheelViewDate(displayMonthDate);
    setIsWheelOpen(true);
  }, [closeWheel, displayMonthDate, isWheelOpen]);

  const movePrevious = useCallback(() => {
    "background only";
    moveView(-1);
  }, [moveView]);

  const moveNext = useCallback(() => {
    "background only";
    moveView(1);
  }, [moveView]);

  return {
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
    closeWheel,
    accessibilityLabels,
    actions,
    wheel: {
      yearOptions,
      monthOptions,
      yearValue: String(wheelViewDate.year),
      monthValue: String(wheelViewDate.month),
      onYearValueChange: changeWheelYear,
      onMonthValueChange: changeWheelMonth,
    },
    previousButtonProps: {
      "accessibility-label": previousLabel,
      disabled: disabled || isWheelOpen || !canMovePrevious,
      bindtap: movePrevious,
    },
    nextButtonProps: {
      "accessibility-label": nextLabel,
      disabled: disabled || isWheelOpen || !canMoveNext,
      bindtap: moveNext,
    },
    monthYearButtonProps: {
      "accessibility-element": true as const,
      "accessibility-label": headerLabel,
      "accessibility-traits": disabled ? ("disabled" as const) : ("button" as const),
      "accessibility-value": isWheelOpen ? "expanded" : "collapsed",
      ...(disabled ? {} : { bindtap: toggleWheel }),
    },
  };
}
