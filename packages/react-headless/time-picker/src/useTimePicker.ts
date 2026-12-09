"use client";

import {
  getTimePickerDisplayHour,
  getTimePickerMinuteValues,
  getTimePickerPeriod,
  normalizeTimePickerValue,
  TIME_PICKER_HOUR_VALUES,
  timePickerPrimitive,
  VALID_MINUTE_STEPS,
} from "@seed-design/headless-core";
import { usePrimitive } from "@seed-design/react-use-primitive";
import * as React from "react";

const DEFAULT_LOCALE = "ko-KR";
const DEFAULT_MINUTE_STEP = 5;

export interface TimePickerValue {
  /**
   * Hour in 24-hour format.
   *
   * @minimum 0
   * @maximum 23
   */
  hour: number;

  /**
   * Minute.
   *
   * @minimum 0
   * @maximum 59
   */
  minute: number;
}

/**
 * Selectable interval for the minute column.
 */
export type MinuteStep = 1 | 5 | 10 | 15 | 30;

export type TimePickerColumnType = "period" | "hour" | "minute";

export interface TimePickerOption {
  value: string;
  label: string;
}

export interface TimePickerColumn {
  type: TimePickerColumnType;
  options: readonly TimePickerOption[];
  value: string;
  loop: boolean;
  onValueChange: (value: string, details?: TimePickerColumnValueChangeDetails) => void;
}

export interface TimePickerColumnValueChangeDetails {
  stepDelta: number;
}

export interface UseTimePickerProps {
  /**
   * Controlled time value in 24-hour format.
   */
  value?: TimePickerValue;

  /**
   * Initial time value when uncontrolled.
   *
   * @default { hour: 0, minute: 0 }
   */
  defaultValue?: TimePickerValue;

  /**
   * Called when a wheel scroll settles and commits a new value.
   */
  onValueChange?: (value: TimePickerValue) => void;

  /**
   * Minute column interval. Values off the step are rounded to the nearest step.
   *
   * @default 5
   */
  minuteStep?: MinuteStep;

  /**
   * Locale used for day-period/number formatting and column ordering.
   *
   * @default "ko-KR"
   */
  locale?: string | string[];

  /**
   * Disables interaction and focus across all columns.
   *
   * @default false
   */
  disabled?: boolean;
}

function assertValidMinuteStep(minuteStep: number): asserts minuteStep is MinuteStep {
  if (!VALID_MINUTE_STEPS.includes(minuteStep as MinuteStep)) {
    throw new RangeError(
      `TimePicker: minuteStep은 ${VALID_MINUTE_STEPS.join(", ")} 중 하나여야 합니다.`,
    );
  }
}

function assertValidValue(value: TimePickerValue, propName: "value" | "defaultValue") {
  if (!Number.isInteger(value.hour) || value.hour < 0 || value.hour > 23) {
    throw new RangeError(`TimePicker: ${propName}.hour는 0 이상 23 이하의 정수여야 합니다.`);
  }

  if (!Number.isInteger(value.minute) || value.minute < 0 || value.minute > 59) {
    throw new RangeError(`TimePicker: ${propName}.minute은 0 이상 59 이하의 정수여야 합니다.`);
  }
}

function getFormatDate(hour: number, minute = 0) {
  return new Date(Date.UTC(2020, 0, 1, hour, minute));
}

function getDayPeriodLabel(formatter: Intl.DateTimeFormat, hour: number, fallback: string) {
  return (
    formatter.formatToParts(getFormatDate(hour)).find((part) => part.type === "dayPeriod")?.value ??
    fallback
  );
}

function createFormatters(localeKey: string) {
  const canonicalLocales = localeKey === "" ? [] : localeKey.split(",");

  const dateTimeFormatter = new Intl.DateTimeFormat(canonicalLocales, {
    hour: "numeric",
    minute: "2-digit",
    hourCycle: "h12",
    timeZone: "UTC",
  });

  const hourFormatter = new Intl.NumberFormat(canonicalLocales);

  const minuteFormatter = new Intl.NumberFormat(canonicalLocales, {
    minimumIntegerDigits: 2,
    useGrouping: false,
  });

  return { canonicalLocales, dateTimeFormatter, hourFormatter, minuteFormatter };
}

function getColumnOrder(formatter: Intl.DateTimeFormat): TimePickerColumnType[] {
  const typeMap: Partial<Record<Intl.DateTimeFormatPartTypes, TimePickerColumnType>> = {
    dayPeriod: "period",
    hour: "hour",
    minute: "minute",
  };

  const order = formatter
    .formatToParts(getFormatDate(13, 5))
    .map((part) => typeMap[part.type])
    .filter((type): type is TimePickerColumnType => type !== undefined);

  const result = [...order];

  for (const type of ["period", "hour", "minute"] as const) {
    if (!result.includes(type)) result.push(type);
  }

  return result;
}

export type UseTimePickerReturn = ReturnType<typeof useTimePicker>;

export function useTimePicker({
  value: valueProp,
  defaultValue,
  onValueChange,
  minuteStep = DEFAULT_MINUTE_STEP,
  locale = DEFAULT_LOCALE,
  disabled = false,
}: UseTimePickerProps = {}) {
  assertValidMinuteStep(minuteStep);
  if (valueProp !== undefined) assertValidValue(valueProp, "value");
  if (defaultValue !== undefined) assertValidValue(defaultValue, "defaultValue");

  const { state, api } = usePrimitive(timePickerPrimitive, {
    value: valueProp,
    defaultValue,
    onValueChange,
    minuteStep,
    disabled,
  });

  const value = React.useMemo(
    () => normalizeTimePickerValue(state.value, minuteStep),
    [state.value, minuteStep],
  );

  const localeKey = Intl.getCanonicalLocales(locale).join(",");

  const { dateTimeFormatter, hourFormatter, minuteFormatter } = React.useMemo(
    () => createFormatters(localeKey),
    [localeKey],
  );

  const periodOptions = React.useMemo<readonly TimePickerOption[]>(
    () => [
      { value: "am", label: getDayPeriodLabel(dateTimeFormatter, 1, "AM") },
      { value: "pm", label: getDayPeriodLabel(dateTimeFormatter, 13, "PM") },
    ],
    [dateTimeFormatter],
  );

  const hourOptions = React.useMemo<readonly TimePickerOption[]>(
    () =>
      TIME_PICKER_HOUR_VALUES.map((hour) => ({
        value: String(hour),
        label: hourFormatter.format(hour),
      })),
    [hourFormatter],
  );

  const minuteOptions = React.useMemo<readonly TimePickerOption[]>(
    () =>
      getTimePickerMinuteValues(minuteStep).map((minute) => ({
        value: String(minute),
        label: minuteFormatter.format(minute),
      })),
    [minuteFormatter, minuteStep],
  );

  const columnOrder = React.useMemo(() => getColumnOrder(dateTimeFormatter), [dateTimeFormatter]);

  const periodColumn: TimePickerColumn = {
    type: "period",
    options: periodOptions,
    value: getTimePickerPeriod(value.hour),
    loop: false,
    onValueChange: (period) => {
      if (period === "am" || period === "pm") {
        api.setPeriod(period);
      }
    },
  };

  const hourColumn: TimePickerColumn = {
    type: "hour",
    options: hourOptions,
    value: String(getTimePickerDisplayHour(value.hour)),
    loop: true,
    onValueChange: (hour, details) => {
      api.setHour(Number(hour), details);
    },
  };

  const minuteColumn: TimePickerColumn = {
    type: "minute",
    options: minuteOptions,
    value: String(value.minute),
    loop: true,
    onValueChange: (minute) => {
      api.setMinute(Number(minute));
    },
  };

  return {
    value,
    columnOrder,
    columns: {
      period: periodColumn,
      hour: hourColumn,
      minute: minuteColumn,
    },
  };
}
