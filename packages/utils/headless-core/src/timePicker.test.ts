import { describe, expect, it, mock } from "bun:test";
import { timePickerPrimitive } from "./timePicker";

describe("timePickerPrimitive", () => {
  it("normalizes values to minuteStep on read and preserves normalized minute on period/hour change", () => {
    const onValueChange = mock(() => {});

    const instance = timePickerPrimitive.create({
      defaultValue: { hour: 9, minute: 3 },
      minuteStep: 5,
      onValueChange,
    });

    const initialSlot = timePickerPrimitive.definition.slots.root(
      instance.get(),
      instance.options(),
    );

    expect(initialSlot.hour).toBe(9);
    expect(initialSlot.minute).toBe(5);
    expect(initialSlot.period).toBe("am");
    expect(initialSlot.displayHour).toBe(9);

    instance.api.setPeriod("pm");
    expect(instance.get().value).toEqual({ hour: 21, minute: 5 });
    expect(onValueChange).toHaveBeenLastCalledWith({ hour: 21, minute: 5 });

    instance.api.setHour(12, { stepDelta: 3 });
    expect(instance.get().value).toEqual({ hour: 0, minute: 5 });
    expect(onValueChange).toHaveBeenLastCalledWith({ hour: 0, minute: 5 });
  });

  it("does not emit when setting an equivalent value", () => {
    const onValueChange = mock(() => {});

    const instance = timePickerPrimitive.create({
      defaultValue: { hour: 10, minute: 15 },
      minuteStep: 5,
      onValueChange,
    });

    expect(instance.api.setValue({ hour: 10, minute: 15 })).toBe(false);
    expect(instance.api.setPeriod("am")).toBe(false);
    expect(instance.api.setHour(10)).toBe(false);
    expect(instance.api.setMinute(15)).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("blocks user column updates while disabled", () => {
    const onValueChange = mock(() => {});

    const instance = timePickerPrimitive.create({
      defaultValue: { hour: 10, minute: 15 },
      disabled: true,
      onValueChange,
    });

    expect(instance.api.setPeriod("pm")).toBe(false);
    expect(instance.api.setHour(11)).toBe(false);
    expect(instance.api.setMinute(20)).toBe(false);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
