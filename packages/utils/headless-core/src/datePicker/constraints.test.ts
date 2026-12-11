import { describe, expect, it } from "bun:test";

import {
  dateOnOrAfter,
  dateOnOrBefore,
  excludeDates,
  maxSelectionCount,
  rangeDayCountAtLeast,
  rangeDayCountAtMost,
} from "./constraints";
import type { DatePickerConstraintContext } from "./types";

const SINGLE_CTX: DatePickerConstraintContext = {
  selectionMode: "single",
  value: undefined,
  rangeStart: undefined,
  action: "select",
};

describe("dateOnOrAfter & dateOnOrBefore", () => {
  it("allows boundary dates inclusively", () => {
    const min = dateOnOrAfter({ year: 2026, month: 7, day: 10 });
    const max = dateOnOrBefore({ year: 2026, month: 7, day: 20 });

    expect(min({ year: 2026, month: 7, day: 9 }, SINGLE_CTX)).toBe(false);
    expect(min({ year: 2026, month: 7, day: 10 }, SINGLE_CTX)).toBe(true);
    expect(max({ year: 2026, month: 7, day: 20 }, SINGLE_CTX)).toBe(true);
    expect(max({ year: 2026, month: 7, day: 21 }, SINGLE_CTX)).toBe(false);
  });
});

describe("excludeDates", () => {
  const isDay12 = (date: { day: number }) => date.day === 12;

  it("blocks dates matching the predicate and spanning ranges in default range scope", () => {
    const constraint = excludeDates(isDay12);

    const rangeCtx: DatePickerConstraintContext = {
      selectionMode: "range",
      value: { start: { year: 2026, month: 7, day: 10 } },
      rangeStart: { year: 2026, month: 7, day: 10 },
      action: "select",
    };

    expect(constraint({ year: 2026, month: 7, day: 12 }, SINGLE_CTX)).toBe(false);
    expect(constraint({ year: 2026, month: 7, day: 11 }, rangeCtx)).toBe(true);
    expect(constraint({ year: 2026, month: 7, day: 15 }, rangeCtx)).toBe(false);
    // Candidates before rangeStart restart the range, so only the candidate itself is checked.
    expect(constraint({ year: 2026, month: 7, day: 8 }, rangeCtx)).toBe(true);
  });

  it("allows spanning excluded dates when scope is selection", () => {
    const constraint = excludeDates(isDay12, { scope: "selection" });

    const rangeCtx: DatePickerConstraintContext = {
      selectionMode: "range",
      value: { start: { year: 2026, month: 7, day: 10 } },
      rangeStart: { year: 2026, month: 7, day: 10 },
      action: "select",
    };

    expect(constraint({ year: 2026, month: 7, day: 12 }, rangeCtx)).toBe(false);
    expect(constraint({ year: 2026, month: 7, day: 15 }, rangeCtx)).toBe(true);
  });
});

describe("rangeDayCountAtLeast & rangeDayCountAtMost", () => {
  it("validates count >= 1 integer", () => {
    expect(() => rangeDayCountAtLeast(0)).toThrow(RangeError);
    expect(() => rangeDayCountAtLeast(1.5)).toThrow(RangeError);
    expect(() => rangeDayCountAtMost(0)).toThrow(RangeError);
    expect(() => rangeDayCountAtMost(-1)).toThrow(RangeError);
  });

  it("checks inclusive day count when rangeStart is active", () => {
    const atLeast3 = rangeDayCountAtLeast(3);
    const atMost5 = rangeDayCountAtMost(5);

    const rangeCtx: DatePickerConstraintContext = {
      selectionMode: "range",
      value: { start: { year: 2026, month: 7, day: 10 } },
      rangeStart: { year: 2026, month: 7, day: 10 },
      action: "select",
    };

    expect(atLeast3({ year: 2026, month: 7, day: 11 }, rangeCtx)).toBe(false);
    expect(atLeast3({ year: 2026, month: 7, day: 12 }, rangeCtx)).toBe(true);
    expect(atMost5({ year: 2026, month: 7, day: 14 }, rangeCtx)).toBe(true);
    expect(atMost5({ year: 2026, month: 7, day: 15 }, rangeCtx)).toBe(false);
    // Candidates before rangeStart and non-range modes are unaffected.
    expect(atLeast3({ year: 2026, month: 7, day: 9 }, rangeCtx)).toBe(true);
    expect(atMost5({ year: 2026, month: 7, day: 20 }, SINGLE_CTX)).toBe(true);
  });
});

describe("maxSelectionCount", () => {
  it("validates count >= 1 integer", () => {
    expect(() => maxSelectionCount(0)).toThrow(RangeError);
    expect(() => maxSelectionCount(2.5)).toThrow(RangeError);
  });

  it("limits new selections in multiple mode while allowing deselection", () => {
    const max2 = maxSelectionCount(2);
    const day10 = { year: 2026, month: 7, day: 10 };
    const day11 = { year: 2026, month: 7, day: 11 };
    const day12 = { year: 2026, month: 7, day: 12 };

    expect(
      max2(day12, {
        selectionMode: "multiple",
        value: [day10],
        rangeStart: undefined,
        action: "select",
      }),
    ).toBe(true);

    expect(
      max2(day12, {
        selectionMode: "multiple",
        value: [day10, day11],
        rangeStart: undefined,
        action: "select",
      }),
    ).toBe(false);

    expect(
      max2(day10, {
        selectionMode: "multiple",
        value: [day10, day11],
        rangeStart: undefined,
        action: "deselect",
      }),
    ).toBe(true);

    expect(max2(day12, SINGLE_CTX)).toBe(true);
  });
});
