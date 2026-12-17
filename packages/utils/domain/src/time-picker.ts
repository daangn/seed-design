/** @internal */
export interface TimePickerValue {
  hour: number;
  minute: number;
}

/** @internal */
export type MinuteStep = 1 | 5 | 10 | 15 | 30;

/** @internal */
export type TimePickerPeriod = "am" | "pm";

/** @internal */
export const VALID_MINUTE_STEPS: readonly MinuteStep[] = [1, 5, 10, 15, 30];

/** @internal */
export const TIME_PICKER_HOUR_VALUES: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

const MINUTE_VALUES_BY_STEP: Record<MinuteStep, readonly number[]> = {
  1: [
    0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
    26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49,
    50, 51, 52, 53, 54, 55, 56, 57, 58, 59,
  ],
  5: [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55],
  10: [0, 10, 20, 30, 40, 50],
  15: [0, 15, 30, 45],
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
