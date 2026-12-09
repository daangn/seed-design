import { describe, expect, it, mock } from "bun:test";
import {
  createSliderDrag,
  getStickyLabelOffset,
  normalizeSliderValues,
  setSliderValueAt,
  sliderValueAtRatio,
  snapSliderValue,
  stepSliderValue,
  type SliderValueOptions,
} from "./slider";

const range: SliderValueOptions = { min: 0, max: 100 };

describe("slider values", () => {
  it("snaps to the step grid without floating point drift", () => {
    expect(snapSliderValue(0.34, { min: 0, max: 1, step: 0.1 })).toBe(0.3);
    expect(snapSliderValue(0.17, { min: 0.05, max: 1, step: 0.1 })).toBe(0.15);
    expect(snapSliderValue(3e-7, { min: 0, max: 1, step: 1e-7 })).toBe(3e-7);
    expect(snapSliderValue(140, range)).toBe(100);
  });

  it("snaps to the closest allowed value instead of the step grid", () => {
    expect(snapSliderValue(26, { ...range, allowedValues: [10, 20, 30] })).toBe(30);
    expect(normalizeSliderValues(undefined, range)).toEqual([50]);
    expect(normalizeSliderValues([70, -2, 31], { ...range, step: 10 })).toEqual([0, 30, 70]);
    expect(normalizeSliderValues([89, 6], { ...range, allowedValues: [5, 35, 90] })).toEqual([
      5, 90,
    ]);
    expect(snapSliderValue(-8, { ...range, step: 10, allowedValues: [-10, 50] })).toBe(-10);
  });

  it("follows the dragged thumb when it passes another thumb", () => {
    expect(setSliderValueAt([20, 60], 80, 0, range)).toEqual({ values: [60, 80], index: 1 });
  });

  it("rejects unchanged values and values closer than minStepsBetweenThumbs", () => {
    expect(setSliderValueAt([20, 60], 20.2, 0, range)).toBeNull();
    const options = { min: 0, max: 1, step: 0.1, minStepsBetweenThumbs: 1 };
    // 0.3 - 0.2는 부동소수점으로 0.1보다 작다. 반올림해 비교하므로 허용된다.
    expect(setSliderValueAt([0.2, 0.5], 0.3, 1, options)?.values).toEqual([0.2, 0.3]);
    expect(setSliderValueAt([0.2, 0.5], 0.2, 1, options)).toBeNull();
    const twoSteps = { ...range, step: 10, minStepsBetweenThumbs: 2 };
    expect(setSliderValueAt([10, 50], 30, 1, twoSteps)?.values).toEqual([10, 30]);
    expect(setSliderValueAt([10, 50], 20, 1, twoSteps)).toBeNull();
  });

  it("steps through allowed values and stops at the ends", () => {
    const options = { ...range, allowedValues: [40, 10, 30, 20] };
    expect(stepSliderValue(20, 1, 1, options)).toBe(30);
    expect(stepSliderValue(20, 1, 10, options)).toBe(40);
    expect(stepSliderValue(23, -1, 1, options)).toBe(10);
    expect(stepSliderValue(20, 1, 3, range)).toBe(23);
  });

  it("maps a ratio from the right edge in RTL", () => {
    expect(sliderValueAtRatio(0.25, { ...range, dir: "rtl" })).toBe(75);
  });

  it("keeps a value indicator inside the track", () => {
    expect(getStickyLabelOffset(40, 0, 20, 200, 1)).toBe(20);
    expect(getStickyLabelOffset(40, 50, 20, 200, 1)).toBe(0);
  });
});

describe("createSliderDrag", () => {
  function setup(options: SliderValueOptions = range, initial = [20, 80]) {
    let values = initial;
    const setValues = mock((next: number[]) => {
      values = next;
    });
    const commit = mock((_values: number[]) => {});
    const drag = createSliderDrag({ values: () => values, setValues, commit }, () => options);
    return { drag, setValues, commit, values: () => values };
  }

  it("grabs the nearest thumb and commits the last value once", () => {
    const { drag, commit, values } = setup();
    expect(drag.begin(0.7)).toBe(1);
    expect(drag.update(0.7)).toBe(true);
    expect(drag.update(0.75)).toBe(true);
    drag.end();
    expect(values()).toEqual([20, 75]);
    expect(commit).toHaveBeenCalledTimes(1);
    expect(commit).toHaveBeenCalledWith([20, 75]);
    expect(drag.active()).toBe(false);
  });

  it("does not commit a canceled drag or a drag that changed nothing", () => {
    const { drag, commit } = setup();
    drag.begin(0.2);
    drag.update(0.2);
    drag.end();
    drag.begin(0.5);
    drag.update(0.5);
    drag.end(true);
    expect(commit).not.toHaveBeenCalled();
  });

  it("maps ratios from the right edge in RTL and keeps the grabbed thumb across crossings", () => {
    const { drag, setValues } = setup({ ...range, dir: "rtl" });
    drag.begin(null, 0);
    drag.update(0.1);
    expect(setValues).toHaveBeenLastCalledWith([80, 90], 1);
    expect(drag.index()).toBe(1);
  });

  it("ignores updates outside a drag", () => {
    const { drag, setValues } = setup();
    expect(drag.update(0.5)).toBe(false);
    expect(setValues).not.toHaveBeenCalled();
  });
});
