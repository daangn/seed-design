import { describe, expect, it, mock } from "bun:test";
import { datePickerPrimitive, type DatePickerPrimitiveOptions } from "./primitive";

const { header, cell } = datePickerPrimitive.definition.slots;

function createOptions(
  overrides: Partial<DatePickerPrimitiveOptions> = {},
): DatePickerPrimitiveOptions {
  return {
    selectionMode: "single",
    visibleRange: "month",
    weekStartsOn: 0,
    yearRange: { start: 1900, end: 2100 },
    monthRange: { start: { year: 1900, month: 1 }, end: { year: 2100, month: 12 } },
    constraints: [],
    today: { year: 2026, month: 3, day: 15 },
    disabled: false,
    readOnly: false,
    rangeStartReadOnly: false,
    ...overrides,
  };
}

describe("datePickerPrimitive", () => {
  it("starts the view at the selected date, clamped to the month range and normalized", () => {
    const instance = datePickerPrimitive.create(
      createOptions({
        defaultValue: { year: 2024, month: 5, day: 20 },
        monthRange: { start: { year: 2024, month: 6 }, end: { year: 2024, month: 12 } },
      }),
    );

    expect(instance.get().viewDate).toEqual({ year: 2024, month: 6, day: 1 });
  });

  it("starts multiple selection with an empty array", () => {
    const instance = datePickerPrimitive.create(createOptions({ selectionMode: "multiple" }));
    expect(instance.get().value).toEqual([]);
  });

  it("reads an empty selection kept from single mode as an empty multiple selection", () => {
    const contextValues: unknown[] = [];
    const date = { year: 2026, month: 3, day: 2 };
    const instance = datePickerPrimitive.create(createOptions());

    const options = createOptions({
      selectionMode: "multiple",
      constraints: [
        (_date, context) => {
          contextValues.push(context.value);
          return true;
        },
      ],
    });

    instance.setOptions(options);
    expect(cell(instance.get(), options, "2026-03-02").isUnavailable).toBe(false);
    expect(instance.api.select(date)).toBe(true);
    expect(contextValues.slice(0, 2)).toEqual([[], []]);
    expect(instance.get().value).toEqual([date]);
  });

  it("stores an uncontrolled selection before calling onValueChange", () => {
    const instance = datePickerPrimitive.create(
      createOptions({
        onValueChange: (value) => {
          expect(instance.get().value).toBe(value);
        },
      }),
    );

    expect(instance.api.select({ year: 2026, month: 3, day: 2 })).toBe(true);
    expect(instance.get().value).toEqual({ year: 2026, month: 3, day: 2 });
  });

  it("ignores selection while disabled, read-only, or unavailable", () => {
    const onValueChange = mock(() => {});
    const date = { year: 2026, month: 3, day: 2 };

    for (const overrides of [
      { disabled: true },
      { readOnly: true },
      { constraints: [() => false] },
    ] satisfies Partial<DatePickerPrimitiveOptions>[]) {
      const instance = datePickerPrimitive.create(createOptions({ ...overrides, onValueChange }));
      expect(instance.api.select(date)).toBe(false);
    }

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("clamps and normalizes view changes and skips the callback when the view stays", () => {
    const onViewDateChange = mock(() => {});

    const instance = datePickerPrimitive.create(
      createOptions({
        visibleRange: "week",
        defaultViewDate: { year: 2026, month: 3, day: 15 },
        monthRange: { start: { year: 2026, month: 1 }, end: { year: 2026, month: 6 } },
        onViewDateChange,
      }),
    );

    expect(instance.api.setViewDate({ year: 2026, month: 3, day: 18 })).toBe(false);
    expect(instance.api.setViewDate({ year: 2027, month: 1, day: 10 })).toBe(true);
    expect(onViewDateChange).toHaveBeenCalledTimes(1);
    expect(onViewDateChange).toHaveBeenLastCalledWith({ year: 2026, month: 6, day: 28 });
  });

  it("validates navigateToDate against the year and month ranges", () => {
    const instance = datePickerPrimitive.create(createOptions());

    expect(() => instance.api.navigateToDate({ year: 1800, month: 1, day: 1 })).toThrow(
      "actions.navigateToDate(date)",
    );
  });

  it("does not move the view while the wheel is open", () => {
    const instance = datePickerPrimitive.create(createOptions());
    instance.api.toggleWheel();

    expect(instance.api.moveNext()).toBeUndefined();
    expect(instance.get().viewDate).toEqual({ year: 2026, month: 3, day: 1 });

    instance.api.closeWheel();
    expect(instance.api.moveNext()).toEqual({ year: 2026, month: 4, day: 1 });
    expect(instance.get().viewDate).toEqual({ year: 2026, month: 4, day: 1 });
  });

  it("keeps the view when the wheel closes on the month it opened at", () => {
    const instance = datePickerPrimitive.create(createOptions());
    instance.api.toggleWheel();
    instance.api.navigateToDate({ year: 2026, month: 8, day: 10 });

    expect(instance.api.closeWheel()).toBeUndefined();
    expect(instance.get().wheelOpen).toBe(false);
    expect(instance.get().viewDate).toEqual({ year: 2026, month: 8, day: 1 });
  });

  it("shows the wheel month on close, through the 4th in Two Weeks", () => {
    const instance = datePickerPrimitive.create(createOptions({ visibleRange: "twoWeeks" }));
    instance.api.toggleWheel();
    instance.api.setWheelYear(2027);
    instance.api.setWheelMonth(9);

    expect(header(instance.get(), instance.options())).toMatchObject({
      wheelOpen: true,
      wheelYear: 2027,
      wheelMonth: 9,
    });

    expect(instance.api.toggleWheel()).toEqual({ year: 2027, month: 9, day: 4 });

    expect(header(instance.get(), instance.options())).toMatchObject({
      displayYear: 2027,
      displayMonth: 9,
      wheelOpen: false,
    });
  });

  it("derives cell state from its date key", () => {
    const instance = datePickerPrimitive.create(
      createOptions({
        selectionMode: "range",
        defaultValue: { start: { year: 2026, month: 3, day: 10 } },
        rangeStartReadOnly: true,
      }),
    );

    expect(cell(instance.get(), instance.options(), "2026-03-10")).toMatchObject({
      isSelected: true,
      isRangeStart: true,
      isRangeStartReadOnly: true,
      isRangeComplete: false,
      isUnavailable: false,
    });

    expect(cell(instance.get(), instance.options(), "2026-03-09").isUnavailable).toBe(true);
    expect(cell(instance.get(), instance.options(), "2026-03-15").isToday).toBe(true);
  });
});
