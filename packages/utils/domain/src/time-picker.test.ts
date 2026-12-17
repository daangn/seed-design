import { describe, expect, test } from "bun:test";
import {
  getTimePickerDisplayHour,
  getTimePickerMinuteValues,
  getTimePickerPeriod,
  normalizeTimePickerValue,
  TIME_PICKER_HOUR_VALUES,
  VALID_MINUTE_STEPS,
} from "./time-picker";

describe("time-picker domain", () => {
  test("exposes valid minute steps and 12-hour values", () => {
    expect(VALID_MINUTE_STEPS).toEqual([1, 5, 10, 15, 30]);
    expect(TIME_PICKER_HOUR_VALUES).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  test("returns minute values for each step", () => {
    expect(getTimePickerMinuteValues(1)).toHaveLength(60);
    expect(getTimePickerMinuteValues(5)).toEqual([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
    expect(getTimePickerMinuteValues(10)).toEqual([0, 10, 20, 30, 40, 50]);
    expect(getTimePickerMinuteValues(15)).toEqual([0, 15, 30, 45]);
    expect(getTimePickerMinuteValues(30)).toEqual([0, 30]);
  });

  test("normalizes minutes to nearest step and wraps past midnight", () => {
    const aligned = { hour: 9, minute: 15 };
    expect(normalizeTimePickerValue(aligned, 5)).toBe(aligned);
    expect(normalizeTimePickerValue({ hour: 9, minute: 12 }, 5)).toEqual({ hour: 9, minute: 10 });
    expect(normalizeTimePickerValue({ hour: 9, minute: 13 }, 5)).toEqual({ hour: 9, minute: 15 });
    expect(normalizeTimePickerValue({ hour: 23, minute: 58 }, 5)).toEqual({ hour: 0, minute: 0 });
  });

  test("computes period and 12-hour display hour", () => {
    expect(getTimePickerPeriod(0)).toBe("am");
    expect(getTimePickerPeriod(11)).toBe("am");
    expect(getTimePickerPeriod(12)).toBe("pm");
    expect(getTimePickerPeriod(23)).toBe("pm");

    expect(getTimePickerDisplayHour(0)).toBe(12);
    expect(getTimePickerDisplayHour(1)).toBe(1);
    expect(getTimePickerDisplayHour(12)).toBe(12);
    expect(getTimePickerDisplayHour(13)).toBe(1);
    expect(getTimePickerDisplayHour(23)).toBe(11);
  });
});
