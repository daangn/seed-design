import { useCallback, useEffect, useMemo, useRef, useState } from "@lynx-js/react";
import { useControllableState } from "@seed-design/lynx-react-use-controllable-state";
import {
  addDays,
  addDaysWithinCalendar,
  addMonths,
  assertDateInMonthRange,
  assertDateInYearRange,
  assertValidDate,
  assertValidYearMonth,
  clampDateToMonthRange,
  compareDates,
  compareYearMonths,
  dateKey,
  getDayOfWeek,
  getDaysInMonth,
  getLocalToday,
  getMonthWeekStarts,
  getVisibleWeekCount,
  getWeekStart,
  isSameDate,
  normalizeViewDate,
  startOfMonth,
  type WeekStartsOn,
} from "./date";
import { getLocaleData, resolveLanguage } from "./locale";
import type {
  DatePickerAccessibilityLabels,
  DatePickerActions,
  DatePickerCell,
  DatePickerCellProps,
  DatePickerConstraint,
  DatePickerConstraintContext,
  DatePickerDate,
  DatePickerMonth,
  DatePickerMonthRange,
  DatePickerRangeValue,
  DatePickerSelectionMode,
  DatePickerValue,
  DatePickerVisibleRange,
  DatePickerWeek,
  UseDatePickerProps,
} from "./types";

const EMPTY_CONSTRAINTS: readonly DatePickerConstraint[] = [];
// 날짜마다 만드는 탭 handler를 재사용합니다. 오래 이동하면 쌓이므로 이 수를 넘으면 비웁니다.
const TAP_HANDLER_CACHE_LIMIT = 400;

type LynxSystemInfo = { platform?: string };
type LynxAccessibilityAnnounce = (options: { content: string }, callback: () => void) => void;

declare const SystemInfo: LynxSystemInfo | undefined;
declare const lynx: { accessibilityAnnounce?: LynxAccessibilityAnnounce } | undefined;

function isIOS() {
  const systemInfo =
    (globalThis as typeof globalThis & { SystemInfo?: LynxSystemInfo }).SystemInfo ??
    (typeof SystemInfo === "undefined" ? undefined : SystemInfo);
  return systemInfo?.platform === "iOS";
}

function announce(content: string) {
  "background only";
  // `@lynx-js/types`에 아직 선언이 없어 런타임에 있는지 확인한 뒤 호출합니다.
  if (typeof lynx === "undefined" || typeof lynx.accessibilityAnnounce !== "function") return;
  // Android native module은 callback 인자가 없으면 인자 개수 오류를 냅니다.
  lynx.accessibilityAnnounce({ content }, () => {});
}

function getInitialSelectedDate(mode: DatePickerSelectionMode, value: DatePickerValue) {
  if (mode === "single") return value as DatePickerDate | undefined;
  if (mode === "range") return (value as DatePickerRangeValue | undefined)?.start;
  return [...((value as readonly DatePickerDate[] | undefined) ?? [])].sort(compareDates)[0];
}

function validateYearRange(yearRange: { start: number; end: number }) {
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

function resolveMonthRange(
  yearRange: { start: number; end: number },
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

function validateValue(
  mode: DatePickerSelectionMode,
  value: DatePickerValue,
  yearRange: { start: number; end: number },
  monthRange: DatePickerMonthRange,
  propName: "value" | "defaultValue",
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

/**
 * 표시 기준 날짜를 검증합니다. Week·Two Weeks는 범위의 첫 주처럼 시작일이 범위 밖이어도
 * 그 주가 범위와 겹치면 받습니다. `onViewDateChange`로 내보낸 주 시작일을 그대로 돌려줄 수 있게 합니다.
 */
function assertViewDateInRange(
  date: DatePickerDate,
  yearRange: { start: number; end: number },
  monthRange: DatePickerMonthRange,
  visibleRange: DatePickerVisibleRange,
  weekStartsOn: WeekStartsOn,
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

function getDateForMonthAndDay(year: number, month: number, preferredDay: number) {
  const first = { year, month, day: 1 };
  return { ...first, day: Math.min(preferredDay, getDaysInMonth(first)) };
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
  const weekStartsOn: WeekStartsOn = props.weekStartsOn ?? 0;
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

  // 오늘은 표시 범위 밖이어도 됩니다. 범위 안의 날짜인지는 오늘 표시에만 영향을 줍니다.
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

  const defaultSelection = selectionMode === "multiple" ? [] : undefined;
  const [value = defaultSelection, setValue] = useControllableState<DatePickerValue>({
    value: props.value,
    defaultValue: props.defaultValue ?? defaultSelection,
    onChange: props.onValueChange as ((value: DatePickerValue) => void) | undefined,
  });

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
  // 제어하지 않을 때 저장된 값은 이전 visibleRange·weekStartsOn 기준일 수 있으므로,
  // 그리드·제목·이동 경계가 모두 현재 기준으로 정규화한 같은 날짜를 쓰게 합니다.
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

  const getConstraintContext = useCallback(
    (candidate: DatePickerDate): DatePickerConstraintContext => {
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
        rangeStart:
          rangeStartReadOnly || rangeValue?.end === undefined ? rangeValue?.start : undefined,
        action,
      };
    },
    [rangeStartReadOnly, selectionMode, value],
  );

  const isUnavailable = useCallback(
    (date: DatePickerDate) => {
      if (
        compareYearMonths(date, monthRange.start) < 0 ||
        compareYearMonths(date, monthRange.end) > 0
      ) {
        return true;
      }
      const rangeValue =
        selectionMode === "range" ? (value as DatePickerRangeValue | undefined) : undefined;
      if (rangeStartReadOnly && isSameDate(date, rangeValue?.start)) return false;
      if (
        rangeStartReadOnly &&
        rangeValue?.start !== undefined &&
        compareDates(date, rangeValue.start) < 0
      ) {
        return true;
      }
      const context = getConstraintContext(date);
      return constraints.some((constraint) => !constraint(date, context));
    },
    [constraints, getConstraintContext, monthRange, rangeStartReadOnly, selectionMode, value],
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

      if (selectionMode === "single") {
        if (!isSameDate(value as DatePickerDate | undefined, date)) setValue(date);
        return;
      }

      if (selectionMode === "multiple") {
        const current = [...((value as readonly DatePickerDate[] | undefined) ?? [])];
        const selectedIndex = current.findIndex((selectedDate) => isSameDate(selectedDate, date));
        if (selectedIndex >= 0) current.splice(selectedIndex, 1);
        else current.push(date);
        current.sort(compareDates);
        setValue(current);
        return;
      }

      const range = value as DatePickerRangeValue | undefined;
      if (rangeStartReadOnly) {
        if (range === undefined || compareDates(date, range.start) <= 0) return;
        if (isSameDate(date, range.end)) return;
        setValue({ start: range.start, end: date });
        return;
      }
      if (range === undefined || range.end !== undefined || compareDates(date, range.start) < 0) {
        setValue({ start: date });
      } else {
        setValue({ start: range.start, end: date });
      }
    },
    [disabled, isUnavailable, rangeStartReadOnly, readOnly, selectionMode, setValue, value],
  );

  // 날짜 셀의 탭 handler를 날짜마다 고정해, 선택 상태가 그대로인 셀이 다시 렌더되지 않게 합니다.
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
    (date: DatePickerDate) => {
      if (selectionMode === "single" || selectionMode === "multiple") {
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
    },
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
      // iOS는 traits로 선택·비활성 상태를 읽고, Android는 traits를 읽지 않아 문구로 알립니다.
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

  // 제목과 Wheel Picker가 가리키는 월입니다. Week가 두 달에 걸치면 다음 달을 쓰고,
  // 다음 달이 이동 가능한 월 범위 밖이면 이전 달을 씁니다. Two Weeks는 첫 줄의 가운데(4번째) 날짜,
  // 즉 첫 줄에서 더 많은 날짜를 차지하는 월을 쓰고, 그 월이 범위 밖이면 첫 줄의 범위 쪽 끝 날짜를 씁니다.
  const displayMonthDate = useMemo(() => {
    if (visibleWeekCount === undefined) return viewDate;
    const weekStart = getWeekStart(viewDate, weekStartsOn);
    const weekEnd = addDays(weekStart, 6);
    if (visibleRange === "twoWeeks") {
      const weekMiddle = addDays(weekStart, 3);
      if (compareYearMonths(weekMiddle, monthRange.start) < 0) return weekEnd;
      if (compareYearMonths(weekMiddle, monthRange.end) > 0) return weekStart;
      return weekMiddle;
    }
    return compareYearMonths(weekEnd, monthRange.end) > 0 ? weekStart : weekEnd;
  }, [monthRange, viewDate, visibleRange, visibleWeekCount, weekStartsOn]);

  const months = useMemo<readonly DatePickerMonth[]>(() => {
    if (visibleWeekCount === undefined) return [createMonth(viewDate)];

    const firstWeekStart = getWeekStart(viewDate, weekStartsOn);
    const weeks = Array.from({ length: visibleWeekCount }, (_, weekIndex) => {
      const weekStart = addDays(firstWeekStart, weekIndex * 7);
      const cells = Array.from({ length: 7 }, (_, index) => {
        // 지원하는 마지막 날짜 뒤의 칸은 비웁니다.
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
      const next =
        visibleWeekCount === undefined
          ? addMonths(viewDate, direction)
          : addDays(viewDate, direction * 7 * visibleWeekCount);
      setViewDate(clampDateToMonthRange(next, monthRange));
    },
    [isWheelOpen, monthRange, setViewDate, viewDate, visibleWeekCount],
  );

  const headerLabel = formatMonth(displayMonthDate);

  // 이전·다음 버튼이나 Wheel로 표시 월이 바뀌면 스크린 리더에 새 제목을 알립니다.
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
  const monthRangeStartDate = { ...monthRange.start, day: 1 };
  const monthRangeEndDate = {
    ...monthRange.end,
    day: getDaysInMonth({ ...monthRange.end, day: 1 }),
  };
  const canMovePrevious =
    visibleWeekCount === undefined
      ? compareYearMonths(viewDate, monthRange.start) > 0
      : compareDates(viewDate, monthRangeStartDate) > 0;
  const canMoveNext =
    visibleWeekCount === undefined
      ? compareYearMonths(viewDate, monthRange.end) < 0
      : compareDates(addDays(viewDate, visibleWeekCount * 7 - 1), monthRangeEndDate) < 0;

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
    // Wheel 값을 바꾸지 않았으면 현재 표시를 유지합니다. 연 동안 `navigateToDate`로 이동했어도 되돌리지 않고,
    // Week에서는 1일이 속한 주로 옮겨 가지 않습니다.
    if (compareYearMonths(wheelViewDate, wheelOpenedMonthRef.current) === 0) return;
    // Two Weeks 제목은 첫 줄 가운데 날짜의 월입니다. 4일이 속한 주의 가운데 날짜는 항상 그 달 1–7일이므로
    // 4일로 이동해야 제목과 Wheel이 고른 월을 유지합니다.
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
