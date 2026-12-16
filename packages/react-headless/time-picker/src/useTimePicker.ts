"use client";

import {
  getTimePickerMinuteValues,
  normalizeTimePickerValue,
  TIME_PICKER_HOUR_VALUES,
  timePickerPrimitive,
  VALID_MINUTE_STEPS,
} from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import * as React from "react";

const DEFAULT_LOCALE = "ko-KR";
const DEFAULT_MINUTE_STEP = 5;

const timePickerParts = /*#__PURE__*/ (() => createReactParts(timePickerPrimitive, { root: {} }))();

export interface TimePickerValue {
  /**
   * 24시간 형식의 시입니다.
   *
   * @minimum 0
   * @maximum 23
   */
  hour: number;

  /**
   * 분입니다.
   *
   * @minimum 0
   * @maximum 59
   */
  minute: number;
}

/**
 * 분 컬럼에서 선택할 수 있는 값의 간격입니다.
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
   * 제어할 시간 값입니다. 24시간 형식으로 전달합니다.
   */
  value?: TimePickerValue;

  /**
   * 제어하지 않는 방식으로 사용할 때의 초기 시간 값입니다.
   *
   * @default { hour: 0, minute: 0 }
   */
  defaultValue?: TimePickerValue;

  /**
   * 휠 스크롤이 선택 항목에 정착하여 값이 확정될 때 호출됩니다.
   */
  onValueChange?: (value: TimePickerValue) => void;

  /**
   * 분 컬럼의 선택 간격입니다. 간격에 맞지 않는 값은 가장 가까운 값으로 반올림합니다.
   *
   * @default 5
   */
  minuteStep?: MinuteStep;

  /**
   * 오전·오후와 숫자의 표기 및 컬럼 순서를 결정할 locale입니다.
   *
   * @default "ko-KR"
   */
  locale?: string | string[];

  /**
   * 모든 컬럼의 조작과 포커스를 비활성화합니다.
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

  const root = timePickerParts.useRoot({
    value: valueProp,
    defaultValue,
    onValueChange,
    minuteStep,
    disabled,
  });

  const { state, api } = root;
  const slot = timePickerParts.getPart("root", root).state;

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
    value: slot.period,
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
    value: String(slot.displayHour),
    loop: true,
    onValueChange: (hour, details) => {
      api.setHour(Number(hour), details);
    },
  };

  const minuteColumn: TimePickerColumn = {
    type: "minute",
    options: minuteOptions,
    value: String(slot.minute),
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
