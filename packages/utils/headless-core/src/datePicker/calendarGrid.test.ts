import { describe, expect, it } from "bun:test";
import {
  assertViewDateInRange,
  getDisplayMonthDate,
  getMonthWeekCount,
  getMonthWeekStarts,
  getViewMoveAvailability,
  getViewMoveTarget,
  getWeekStart,
  normalizeViewDate,
} from "./calendarGrid";
import type { DatePickerDate, DatePickerWeekStartsOn } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_STARTS: readonly DatePickerWeekStartsOn[] = [0, 1, 2, 3, 4, 5, 6];
const yearRange = { start: 2025, end: 2027 };
const monthRange = { start: { year: 2025, month: 1 }, end: { year: 2027, month: 12 } };

function fromUtc(time: number): DatePickerDate {
  const date = new Date(time);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

function toUtc(date: DatePickerDate) {
  return Date.UTC(date.year, date.month - 1, date.day);
}

function weekStartOracle(date: DatePickerDate, weekStartsOn: number) {
  const time = toUtc(date);
  const distance = (new Date(time).getUTCDay() - weekStartsOn + 7) % 7;
  return fromUtc(time - distance * DAY_MS);
}

describe("calendarGrid", () => {
  it("matches UTC Date for every month grid from 1900 to 2100", () => {
    for (let year = 1900; year <= 2100; year++) {
      for (let month = 1; month <= 12; month++) {
        const firstDay = { year, month, day: 1 };
        const lastDay = fromUtc(Date.UTC(year, month, 0));

        for (const weekStartsOn of WEEK_STARTS) {
          const firstWeekTime = toUtc(weekStartOracle(firstDay, weekStartsOn));
          const lastWeekTime = toUtc(weekStartOracle(lastDay, weekStartsOn));

          const expected = Array.from(
            { length: (lastWeekTime - firstWeekTime) / (7 * DAY_MS) + 1 },
            (_, index) => fromUtc(firstWeekTime + index * 7 * DAY_MS),
          );

          expect(getMonthWeekStarts(firstDay, weekStartsOn)).toEqual(expected);
          expect(getMonthWeekCount(firstDay, weekStartsOn)).toBe(expected.length);
          expect(getWeekStart(lastDay, weekStartsOn)).toEqual(expected.at(-1)!);
          expect(normalizeViewDate(lastDay, "month", weekStartsOn)).toEqual(firstDay);
          expect(normalizeViewDate(lastDay, "twoWeeks", weekStartsOn)).toEqual(expected.at(-1)!);
        }
      }
    }
  });

  it("stops the month grid at 9999-12-31", () => {
    expect(getMonthWeekStarts({ year: 9999, month: 12, day: 1 }, 5).at(-1)).toEqual({
      year: 9999,
      month: 12,
      day: 31,
    });
  });

  it("accepts a week-layout view date whose week overlaps the month range", () => {
    const firstWeekStart = { year: 2024, month: 12, day: 29 };

    expect(() =>
      assertViewDateInRange(firstWeekStart, yearRange, monthRange, "week", 0, "viewDate"),
    ).not.toThrow();

    expect(() =>
      assertViewDateInRange(firstWeekStart, yearRange, monthRange, "month", 0, "viewDate"),
    ).toThrow(RangeError);

    expect(() =>
      assertViewDateInRange(
        { year: 2024, month: 12, day: 28 },
        yearRange,
        monthRange,
        "week",
        0,
        "viewDate",
      ),
    ).toThrow(RangeError);
  });

  it("shows the month that holds most of the first row in Two Weeks", () => {
    expect(
      getDisplayMonthDate({ year: 2026, month: 7, day: 26 }, "twoWeeks", 0, monthRange),
    ).toEqual({ year: 2026, month: 7, day: 29 });

    expect(getDisplayMonthDate({ year: 2026, month: 7, day: 26 }, "week", 0, monthRange)).toEqual({
      year: 2026,
      month: 8,
      day: 1,
    });

    expect(
      getDisplayMonthDate({ year: 2025, month: 12, day: 28 }, "twoWeeks", 0, {
        start: { year: 2026, month: 1 },
        end: { year: 2026, month: 12 },
      }),
    ).toEqual({ year: 2026, month: 1, day: 3 });
  });

  it("moves the view one page and reports the range bounds", () => {
    expect(getViewMoveTarget({ year: 2025, month: 1, day: 5 }, "week", -1, monthRange)).toEqual({
      year: 2025,
      month: 1,
      day: 1,
    });

    expect(getViewMoveTarget({ year: 2026, month: 1, day: 1 }, "month", 1, monthRange)).toEqual({
      year: 2026,
      month: 2,
      day: 1,
    });

    expect(getViewMoveAvailability({ year: 2024, month: 12, day: 29 }, "week", monthRange)).toEqual(
      { previous: false, next: true },
    );

    expect(getViewMoveAvailability({ year: 2027, month: 12, day: 1 }, "month", monthRange)).toEqual(
      { previous: true, next: false },
    );
  });
});
