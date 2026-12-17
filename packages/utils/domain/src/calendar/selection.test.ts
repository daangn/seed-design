import { describe, expect, it } from "bun:test";

import { dateOnOrAfter } from "./constraints";
import {
  getCellSelectionState,
  getConstraintContext,
  getInitialSelectedDate,
  getNextSelectionValue,
  isDateUnavailable,
  resolveDatePickerValue,
  resolveMonthRange,
  validateValue,
  validateYearRange,
} from "./selection";

const YEAR_RANGE = { start: 2020, end: 2030 };

const MONTH_RANGE = {
  start: { year: 2026, month: 6 },
  end: { year: 2026, month: 8 },
};

describe("getInitialSelectedDate", () => {
  it("returns the selected date in single mode", () => {
    const date = { year: 2026, month: 7, day: 15 };
    expect(getInitialSelectedDate("single", date)).toEqual(date);
    expect(getInitialSelectedDate("single", undefined)).toBeUndefined();
  });

  it("returns the range start in range mode", () => {
    expect(
      getInitialSelectedDate("range", {
        start: { year: 2026, month: 7, day: 10 },
        end: { year: 2026, month: 7, day: 20 },
      }),
    ).toEqual({ year: 2026, month: 7, day: 10 });

    expect(getInitialSelectedDate("range", undefined)).toBeUndefined();
  });

  it("returns the earliest selected date in multiple mode without mutating the input", () => {
    const dates = [
      { year: 2026, month: 7, day: 20 },
      { year: 2026, month: 7, day: 5 },
      { year: 2026, month: 7, day: 12 },
    ];

    expect(getInitialSelectedDate("multiple", dates)).toEqual({ year: 2026, month: 7, day: 5 });
    expect(dates[0]).toEqual({ year: 2026, month: 7, day: 20 });
    expect(getInitialSelectedDate("multiple", [])).toBeUndefined();
    expect(getInitialSelectedDate("multiple", undefined)).toBeUndefined();
  });
});

describe("validateYearRange & resolveMonthRange", () => {
  it("validates integer year ranges with start <= end", () => {
    expect(() => validateYearRange({ start: 2026, end: 2026 })).not.toThrow();
    expect(() => validateYearRange({ start: 2027, end: 2026 })).toThrow(RangeError);
    expect(() => validateYearRange({ start: 2026.5, end: 2027 })).toThrow(RangeError);
  });

  it("defaults monthRange to the full yearRange", () => {
    expect(resolveMonthRange({ start: 2025, end: 2026 }, undefined)).toEqual({
      start: { year: 2025, month: 1 },
      end: { year: 2026, month: 12 },
    });
  });

  it("rejects inverted or out-of-bounds monthRange", () => {
    expect(() =>
      resolveMonthRange(YEAR_RANGE, {
        start: { year: 2026, month: 9 },
        end: { year: 2026, month: 8 },
      }),
    ).toThrow(RangeError);

    expect(() =>
      resolveMonthRange(YEAR_RANGE, {
        start: { year: 2019, month: 12 },
        end: { year: 2026, month: 8 },
      }),
    ).toThrow(RangeError);

    expect(() =>
      resolveMonthRange(YEAR_RANGE, {
        start: { year: 2026, month: 1 },
        end: { year: 2031, month: 1 },
      }),
    ).toThrow(RangeError);
  });
});

describe("validateValue", () => {
  it("accepts undefined and valid values for each selection mode", () => {
    expect(() =>
      validateValue("single", undefined, YEAR_RANGE, MONTH_RANGE, "value"),
    ).not.toThrow();

    expect(() =>
      validateValue("single", { year: 2026, month: 7, day: 15 }, YEAR_RANGE, MONTH_RANGE, "value"),
    ).not.toThrow();

    expect(() =>
      validateValue(
        "range",
        {
          start: { year: 2026, month: 7, day: 10 },
          end: { year: 2026, month: 7, day: 15 },
        },
        YEAR_RANGE,
        MONTH_RANGE,
        "value",
      ),
    ).not.toThrow();

    expect(() =>
      validateValue(
        "multiple",
        [
          { year: 2026, month: 7, day: 10 },
          { year: 2026, month: 7, day: 15 },
        ],
        YEAR_RANGE,
        MONTH_RANGE,
        "value",
      ),
    ).not.toThrow();
  });

  it("rejects out-of-range dates, inverted ranges, and duplicate multiple dates", () => {
    expect(() =>
      validateValue("single", { year: 2026, month: 9, day: 1 }, YEAR_RANGE, MONTH_RANGE, "value"),
    ).toThrow(RangeError);

    expect(() =>
      validateValue(
        "range",
        {
          start: { year: 2026, month: 7, day: 20 },
          end: { year: 2026, month: 7, day: 10 },
        },
        YEAR_RANGE,
        MONTH_RANGE,
        "value",
      ),
    ).toThrow(RangeError);

    expect(() =>
      validateValue(
        "multiple",
        [
          { year: 2026, month: 7, day: 10 },
          { year: 2026, month: 7, day: 10 },
        ],
        YEAR_RANGE,
        MONTH_RANGE,
        "value",
      ),
    ).toThrow(RangeError);
  });
});

describe("getConstraintContext & isDateUnavailable", () => {
  it("reports deselect action for already-selected multiple dates", () => {
    const selected = { year: 2026, month: 7, day: 10 };

    const state = {
      selectionMode: "multiple" as const,
      value: [selected],
      rangeStartReadOnly: false,
    };

    expect(getConstraintContext(state, selected).action).toBe("deselect");
    expect(getConstraintContext(state, { year: 2026, month: 7, day: 11 }).action).toBe("select");
  });

  it("exposes rangeStart while picking range end or when rangeStartReadOnly is true", () => {
    const start = { year: 2026, month: 7, day: 10 };
    const end = { year: 2026, month: 7, day: 15 };
    const candidate = { year: 2026, month: 7, day: 18 };

    expect(
      getConstraintContext(
        { selectionMode: "range", value: { start }, rangeStartReadOnly: false },
        candidate,
      ).rangeStart,
    ).toEqual(start);

    expect(
      getConstraintContext(
        { selectionMode: "range", value: { start, end }, rangeStartReadOnly: false },
        candidate,
      ).rangeStart,
    ).toBeUndefined();

    expect(
      getConstraintContext(
        { selectionMode: "range", value: { start, end }, rangeStartReadOnly: true },
        candidate,
      ).rangeStart,
    ).toEqual(start);
  });

  it("handles monthRange, rangeStartReadOnly, and constraints in isDateUnavailable", () => {
    const start = { year: 2026, month: 7, day: 10 };

    const state = {
      selectionMode: "range" as const,
      value: { start },
      rangeStartReadOnly: true,
      monthRange: MONTH_RANGE,
      constraints: [dateOnOrAfter({ year: 2026, month: 7, day: 12 })],
    };

    expect(isDateUnavailable(state, { year: 2026, month: 5, day: 31 })).toBe(true);
    expect(isDateUnavailable(state, { year: 2026, month: 7, day: 9 })).toBe(true);
    // Read-only range start stays available even if a constraint would otherwise reject it.
    expect(isDateUnavailable(state, start)).toBe(false);
    expect(isDateUnavailable(state, { year: 2026, month: 7, day: 11 })).toBe(true);
    expect(isDateUnavailable(state, { year: 2026, month: 7, day: 12 })).toBe(false);
  });
});

describe("getNextSelectionValue", () => {
  it("handles single mode selection and no-op re-selection", () => {
    const day10 = { year: 2026, month: 7, day: 10 };
    const day12 = { year: 2026, month: 7, day: 12 };

    expect(
      getNextSelectionValue(
        { selectionMode: "single", value: undefined, rangeStartReadOnly: false },
        day10,
      ),
    ).toEqual(day10);

    expect(
      getNextSelectionValue(
        { selectionMode: "single", value: day10, rangeStartReadOnly: false },
        day10,
      ),
    ).toBeUndefined();

    expect(
      getNextSelectionValue(
        { selectionMode: "single", value: day10, rangeStartReadOnly: false },
        day12,
      ),
    ).toEqual(day12);
  });

  it("toggles and sorts dates in multiple mode", () => {
    const day10 = { year: 2026, month: 7, day: 10 };
    const day15 = { year: 2026, month: 7, day: 15 };

    expect(
      getNextSelectionValue(
        { selectionMode: "multiple", value: [day15], rangeStartReadOnly: false },
        day10,
      ),
    ).toEqual([day10, day15]);

    expect(
      getNextSelectionValue(
        { selectionMode: "multiple", value: [day10, day15], rangeStartReadOnly: false },
        day10,
      ),
    ).toEqual([day15]);
  });

  it("handles range mode transitions including rangeStartReadOnly", () => {
    const day10 = { year: 2026, month: 7, day: 10 };
    const day15 = { year: 2026, month: 7, day: 15 };
    const day08 = { year: 2026, month: 7, day: 8 };
    const day20 = { year: 2026, month: 7, day: 20 };

    expect(
      getNextSelectionValue(
        { selectionMode: "range", value: undefined, rangeStartReadOnly: false },
        day10,
      ),
    ).toEqual({ start: day10 });

    expect(
      getNextSelectionValue(
        { selectionMode: "range", value: { start: day10 }, rangeStartReadOnly: false },
        day15,
      ),
    ).toEqual({ start: day10, end: day15 });

    // Selecting before start restarts the range.
    expect(
      getNextSelectionValue(
        { selectionMode: "range", value: { start: day10 }, rangeStartReadOnly: false },
        day08,
      ),
    ).toEqual({ start: day08 });

    // Selecting after a completed range starts a new range.
    expect(
      getNextSelectionValue(
        { selectionMode: "range", value: { start: day10, end: day15 }, rangeStartReadOnly: false },
        day20,
      ),
    ).toEqual({ start: day20 });

    // With rangeStartReadOnly, only dates strictly after start change the end.
    expect(
      getNextSelectionValue(
        { selectionMode: "range", value: { start: day10, end: day15 }, rangeStartReadOnly: true },
        day10,
      ),
    ).toBeUndefined();

    expect(
      getNextSelectionValue(
        { selectionMode: "range", value: { start: day10, end: day15 }, rangeStartReadOnly: true },
        day15,
      ),
    ).toBeUndefined();

    expect(
      getNextSelectionValue(
        { selectionMode: "range", value: { start: day10, end: day15 }, rangeStartReadOnly: true },
        day20,
      ),
    ).toEqual({ start: day10, end: day20 });
  });
});

describe("getCellSelectionState", () => {
  it("computes single and multiple cell states", () => {
    const day10 = { year: 2026, month: 7, day: 10 };
    const day12 = { year: 2026, month: 7, day: 12 };

    expect(getCellSelectionState("single", day10, day10)).toEqual({
      isSelected: true,
      isRangeStart: false,
      isRangeEnd: false,
      isInRange: false,
    });

    expect(getCellSelectionState("multiple", [day10], day12)).toEqual({
      isSelected: false,
      isRangeStart: false,
      isRangeEnd: false,
      isInRange: false,
    });
  });

  it("computes range cell states for partial and completed ranges", () => {
    const day10 = { year: 2026, month: 7, day: 10 };
    const day12 = { year: 2026, month: 7, day: 12 };
    const day15 = { year: 2026, month: 7, day: 15 };

    expect(getCellSelectionState("range", { start: day10 }, day10)).toEqual({
      isSelected: true,
      isRangeStart: true,
      isRangeEnd: false,
      isInRange: false,
    });

    expect(getCellSelectionState("range", { start: day10, end: day15 }, day12)).toEqual({
      isSelected: true,
      isRangeStart: false,
      isRangeEnd: false,
      isInRange: true,
    });

    expect(getCellSelectionState("range", { start: day10, end: day15 }, day15)).toEqual({
      isSelected: true,
      isRangeStart: false,
      isRangeEnd: true,
      isInRange: false,
    });
  });
});

describe("resolveDatePickerValue", () => {
  it("returns an empty array when multiple mode has undefined value", () => {
    expect(resolveDatePickerValue("multiple", undefined)).toEqual([]);
    expect(resolveDatePickerValue("single", undefined)).toBeUndefined();
    expect(resolveDatePickerValue("range", undefined)).toBeUndefined();
    const dates = [{ year: 2026, month: 6, day: 1 }];
    expect(resolveDatePickerValue("multiple", dates)).toBe(dates);
  });
});
