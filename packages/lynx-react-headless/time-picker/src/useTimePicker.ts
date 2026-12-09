import { useCallback, useMemo } from "@lynx-js/react";
import { timePickerPrimitive, VALID_MINUTE_STEPS } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";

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
   * Locale used for day-period labels and column ordering.
   * Lynx has no `Intl`, so only `ko`, `ja`, and `en` language subtags are distinguished;
   * unsupported locales fall back to `en`.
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

type TimePickerLanguage = "ko" | "ja" | "en";

interface TimePickerLocaleData {
  periodLabels: readonly [am: string, pm: string];
  columnOrder: readonly TimePickerColumnType[];
}

// Derived from `Intl.DateTimeFormat` h12 output for ko, ja, and en locales.
const LOCALE_DATA: Record<TimePickerLanguage, TimePickerLocaleData> = {
  ko: { periodLabels: ["오전", "오후"], columnOrder: ["period", "hour", "minute"] },
  ja: { periodLabels: ["午前", "午後"], columnOrder: ["period", "hour", "minute"] },
  en: { periodLabels: ["AM", "PM"], columnOrder: ["hour", "minute", "period"] },
};

const timePickerParts = createLynxParts(timePickerPrimitive, {
  root: {},
});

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

function resolveLanguage(locale: string | string[]): TimePickerLanguage {
  const locales = Array.isArray(locale) ? locale : [locale];

  for (const tag of locales) {
    const language = tag.split(/[-_]/)[0]?.toLowerCase();
    if (language === "ko" || language === "ja" || language === "en") return language;
  }

  return "en";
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

  const root = timePickerParts.useRoot(
    {
      value: valueProp,
      defaultValue,
      onValueChange,
      minuteStep,
      disabled,
    },
    { subscribe: false },
  );

  const state =
    timePickerParts.useSlotState("root", root.instance) ??
    timePickerPrimitive.definition.slots.root(root.state, root.options);

  const { api } = root;

  const { periodLabels, columnOrder } = LOCALE_DATA[resolveLanguage(locale)];

  const periodOptions = useMemo<readonly TimePickerOption[]>(
    () => [
      { value: "am", label: periodLabels[0] },
      { value: "pm", label: periodLabels[1] },
    ],
    [periodLabels],
  );

  const hourOptions = useMemo<readonly TimePickerOption[]>(
    () =>
      state.hourValues.map((hour) => {
        const label = String(hour);
        return { value: label, label };
      }),
    [state.hourValues],
  );

  const minuteOptions = useMemo<readonly TimePickerOption[]>(
    () =>
      state.minuteValues.map((minute) => ({
        value: String(minute),
        label: String(minute).padStart(2, "0"),
      })),
    [state.minuteValues],
  );

  // Column handlers keep a stable identity across value changes so memoized columns skip renders
  // when another column changes.
  const handlePeriodChange = useCallback(
    (period: string) => {
      if (period === "am" || period === "pm") {
        api.setPeriod(period);
      }
    },
    [api],
  );

  const handleHourChange = useCallback(
    (hour: string, details?: TimePickerColumnValueChangeDetails) => {
      api.setHour(Number(hour), details);
    },
    [api],
  );

  const handleMinuteChange = useCallback(
    (minute: string) => {
      api.setMinute(Number(minute));
    },
    [api],
  );

  const periodColumn: TimePickerColumn = {
    type: "period",
    options: periodOptions,
    value: state.period,
    loop: false,
    onValueChange: handlePeriodChange,
  };

  const hourColumn: TimePickerColumn = {
    type: "hour",
    options: hourOptions,
    value: String(state.displayHour),
    loop: true,
    onValueChange: handleHourChange,
  };

  const minuteColumn: TimePickerColumn = {
    type: "minute",
    options: minuteOptions,
    value: String(state.minute),
    loop: true,
    onValueChange: handleMinuteChange,
  };

  const value = useMemo<TimePickerValue>(
    () => ({ hour: state.hour, minute: state.minute }),
    [state.hour, state.minute],
  );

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
