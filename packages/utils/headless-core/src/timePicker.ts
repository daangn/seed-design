import { createValue } from "./behaviors";
import { primitive } from "./compose";

export interface TimePickerValue {
  hour: number;
  minute: number;
}

/** @internal */
export type MinuteStep = 1 | 5 | 10 | 15 | 30;

/** @internal */
export type TimePickerPeriod = "am" | "pm";

/** @internal */
export type TimePickerColumnType = "period" | "hour" | "minute";

/** @internal */
export interface TimePickerColumnValueChangeDetails {
  stepDelta: number;
}

/** @internal */
export interface TimePickerPrimitiveOptions {
  value?: TimePickerValue;
  defaultValue?: TimePickerValue;
  onValueChange?: (value: TimePickerValue) => void;
  minuteStep?: MinuteStep;
  disabled?: boolean;
}

/** @internal */
export interface TimePickerPrimitiveState {
  value: TimePickerValue;
}

/** @internal */
export interface TimePickerSlotState {
  hour: number;
  minute: number;
  period: TimePickerPeriod;
  displayHour: number;
  hourValues: readonly number[];
  minuteValues: readonly number[];
  disabled: boolean;
}

const DEFAULT_VALUE: TimePickerValue = { hour: 0, minute: 0 };
const DEFAULT_MINUTE_STEP: MinuteStep = 5;

/** @internal */
export const VALID_MINUTE_STEPS: readonly MinuteStep[] = [1, 5, 10, 15, 30];

/** @internal */
export const TIME_PICKER_HOUR_VALUES: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

const MINUTE_VALUES_BY_STEP: Record<MinuteStep, readonly number[]> = {
  1: Array.from({ length: 60 }, (_, index) => index),
  5: Array.from({ length: 12 }, (_, index) => index * 5),
  10: Array.from({ length: 6 }, (_, index) => index * 10),
  15: Array.from({ length: 4 }, (_, index) => index * 15),
  30: [0, 30],
};

/** @internal */
export function getTimePickerMinuteValues(minuteStep: MinuteStep): readonly number[] {
  return MINUTE_VALUES_BY_STEP[minuteStep];
}

/** @internal */
export function normalizeTimePickerValue(
  value: TimePickerValue,
  minuteStep: MinuteStep,
): TimePickerValue {
  if (value.minute % minuteStep === 0) return value;

  const minutesInDay = 24 * 60;
  const totalMinutes = value.hour * 60 + value.minute;
  const roundedMinutes = Math.round(totalMinutes / minuteStep) * minuteStep;
  const normalizedMinutes = roundedMinutes % minutesInDay;

  return {
    hour: Math.floor(normalizedMinutes / 60),
    minute: normalizedMinutes % 60,
  };
}

/** @internal */
export function getTimePickerPeriod(hour: number): TimePickerPeriod {
  return hour < 12 ? "am" : "pm";
}

/** @internal */
export function getTimePickerDisplayHour(hour: number): number {
  const hourInPeriod = hour % 12;
  return hourInPeriod === 0 ? 12 : hourInPeriod;
}

function getHourFromPeriod(displayHour: number, period: TimePickerPeriod): number {
  if (displayHour === 12) return period === "am" ? 0 : 12;
  return period === "am" ? displayHour : displayHour + 12;
}

function addHours(hour: number, amount: number): number {
  return (hour + (amount % 24) + 24) % 24;
}

const timePickerRootSlot = (
  state: TimePickerPrimitiveState,
  options: TimePickerPrimitiveOptions,
): TimePickerSlotState => {
  const minuteStep = options.minuteStep ?? DEFAULT_MINUTE_STEP;
  const value = normalizeTimePickerValue(state.value, minuteStep);

  return {
    hour: value.hour,
    minute: value.minute,
    period: getTimePickerPeriod(value.hour),
    displayHour: getTimePickerDisplayHour(value.hour),
    hourValues: TIME_PICKER_HOUR_VALUES,
    minuteValues: getTimePickerMinuteValues(minuteStep),
    disabled: options.disabled ?? false,
  };
};

/** @internal */
export const timePickerPrimitive = /*#__PURE__*/ (() =>
  primitive<TimePickerPrimitiveOptions>("time-picker")
    .use(createValue("value", { fallback: DEFAULT_VALUE }))
    .define({
      api: ({ value }, { options }) => {
        const currentNormalized = () => {
          const currentOptions = options();
          const minuteStep = currentOptions.minuteStep ?? DEFAULT_MINUTE_STEP;
          return normalizeTimePickerValue(value.get(), minuteStep);
        };

        const commitValue = (next: TimePickerValue) => {
          const current = currentNormalized();
          if (next.hour === current.hour && next.minute === current.minute) return false;
          return value.set(next);
        };

        return {
          setValue: (next: TimePickerValue) => {
            const minuteStep = options().minuteStep ?? DEFAULT_MINUTE_STEP;
            return commitValue(normalizeTimePickerValue(next, minuteStep));
          },
          setPeriod: (period: TimePickerPeriod) => {
            if (options().disabled) return false;
            const current = currentNormalized();
            if (period === getTimePickerPeriod(current.hour)) return false;

            return value.set({
              hour: period === "am" ? current.hour - 12 : current.hour + 12,
              minute: current.minute,
            });
          },
          setHour: (displayHour: number, details?: TimePickerColumnValueChangeDetails) => {
            if (options().disabled) return false;
            const current = currentNormalized();

            const nextHour = details
              ? addHours(current.hour, details.stepDelta)
              : getHourFromPeriod(displayHour, getTimePickerPeriod(current.hour));

            if (nextHour === current.hour) return false;
            return value.set({ hour: nextHour, minute: current.minute });
          },
          setMinute: (minute: number) => {
            if (options().disabled) return false;
            const current = currentNormalized();
            if (minute === current.minute) return false;
            return value.set({ hour: current.hour, minute });
          },
        };
      },
      slots: { root: timePickerRootSlot },
    }))();
