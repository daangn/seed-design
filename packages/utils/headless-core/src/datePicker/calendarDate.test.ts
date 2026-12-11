import { describe, expect, it } from "bun:test";
import {
  addDays,
  addDaysWithinCalendar,
  addMonths,
  addYears,
  assertValidDate,
  compareDates,
  eachDateInclusive,
  getDayOfWeek,
  getDaysInMonth,
  inclusiveDayCount,
} from "./calendarDate";
import type { DatePickerDate } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

function toUtc(date: DatePickerDate) {
  return Date.UTC(date.year, date.month - 1, date.day);
}

function fromUtc(time: number): DatePickerDate {
  const date = new Date(time);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

function* eachDay(start: DatePickerDate, end: DatePickerDate) {
  for (let time = toUtc(start); time <= toUtc(end); time += DAY_MS) yield fromUtc(time);
}

const first = { year: 1900, month: 1, day: 1 };
const last = { year: 2100, month: 12, day: 31 };

describe("calendarDate", () => {
  it("matches UTC Date for every day from 1900 to 2100", () => {
    for (const date of eachDay(first, last)) {
      const time = toUtc(date);

      expect(getDayOfWeek(date)).toBe(new Date(time).getUTCDay());
      expect(getDaysInMonth(date)).toBe(new Date(Date.UTC(date.year, date.month, 0)).getUTCDate());
      expect(compareDates(date, first)).toBe((time - toUtc(first)) / DAY_MS);

      for (const days of [-400, -7, -1, 1, 6, 7, 400]) {
        expect(addDays(date, days)).toEqual(fromUtc(time + days * DAY_MS));
      }
    }
  });

  it("clamps the day to the end of the month when adding months and years", () => {
    for (let year = 1900; year <= 2100; year++) {
      for (let month = 1; month <= 12; month++) {
        const date = { year, month, day: new Date(Date.UTC(year, month, 0)).getUTCDate() };

        for (const months of [-13, -1, 1, 12, 25]) {
          const target = new Date(Date.UTC(year, month - 1 + months, 1));
          const targetYear = target.getUTCFullYear();
          const targetMonth = target.getUTCMonth() + 1;
          const lastDay = new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate();

          expect(addMonths(date, months)).toEqual({
            year: targetYear,
            month: targetMonth,
            day: Math.min(date.day, lastDay),
          });
        }
      }
    }

    expect(addYears({ year: 2024, month: 2, day: 29 }, 1)).toEqual({
      year: 2025,
      month: 2,
      day: 28,
    });

    expect(addYears({ year: 2024, month: 2, day: 29 }, 4)).toEqual({
      year: 2028,
      month: 2,
      day: 29,
    });
  });

  it("pins results past 9999-12-31 and folds results before year 1 into a BC year", () => {
    const end = { year: 9999, month: 12, day: 31 };

    expect(addDays(end, 1)).toEqual(end);
    expect(addDays({ year: 9999, month: 12, day: 30 }, 7)).toEqual(end);
    expect(addMonths({ year: 9999, month: 12, day: 1 }, 1)).toEqual(end);
    expect(addYears({ year: 9999, month: 6, day: 15 }, 1)).toEqual(end);
    expect(addDays({ year: 1, month: 1, day: 1 }, -1)).toEqual({ year: 1, month: 12, day: 31 });
    expect(addMonths({ year: 1, month: 1, day: 15 }, -1)).toEqual({ year: 1, month: 12, day: 15 });
  });

  it("stops ranges and grid offsets at the last supported date", () => {
    const end = { year: 9999, month: 12, day: 31 };

    expect(eachDateInclusive({ year: 9999, month: 12, day: 30 }, end)).toEqual([
      { year: 9999, month: 12, day: 30 },
      end,
    ]);

    expect(addDaysWithinCalendar(end, 0)).toEqual(end);
    expect(addDaysWithinCalendar(end, 1)).toBeUndefined();
    expect(inclusiveDayCount(end, { year: 9999, month: 12, day: 30 })).toBe(0);
  });

  it("rejects dates outside the Gregorian calendar of years 1-9999", () => {
    expect(() => assertValidDate({ year: 2024, month: 2, day: 29 }, "value")).not.toThrow();
    expect(() => assertValidDate({ year: 2023, month: 2, day: 29 }, "value")).toThrow(RangeError);
    expect(() => assertValidDate({ year: 0, month: 1, day: 1 }, "value")).toThrow(RangeError);
    expect(() => assertValidDate({ year: 10000, month: 1, day: 1 }, "value")).toThrow(RangeError);
    expect(() => assertValidDate({ year: 2024, month: 13, day: 1 }, "value")).toThrow(RangeError);
    expect(() => assertValidDate({ year: 2024, month: 1, day: 1.5 }, "value")).toThrow(RangeError);
  });
});
