import { describe, expect, it, mock } from "bun:test";
import {
  createSliderDrag,
  getStickyLabelOffset,
  getThumbInBoundsOffset,
  normalizeSliderValues,
  setSliderValueAt,
  sliderPercent,
  sliderPrimitive,
  sliderValueAtRatio,
  snapSliderValue,
  stepSliderValue,
  type SliderPrimitiveOptions,
  type SliderRootSlotState,
  type SliderValueOptions,
} from "./slider";

const range: SliderValueOptions = { min: 0, max: 100 };

describe("slider values", () => {
  it("snaps to bounds and the step grid without floating point drift", () => {
    expect(snapSliderValue(14, { ...range, step: 10 })).toBe(10);
    expect(snapSliderValue(140, { ...range, step: 10 })).toBe(100);
    expect(snapSliderValue(0.34, { min: 0, max: 1, step: 0.1 })).toBe(0.3);
    expect(snapSliderValue(3e-7, { min: 0, max: 1, step: 1e-7 })).toBe(3e-7);
    expect(normalizeSliderValues([70, -2, 31], { ...range, step: 10 })).toEqual([0, 30, 70]);
    expect(normalizeSliderValues(undefined, range)).toEqual([50]);
  });

  it("rounds to the decimal count of a fractional min", () => {
    const options = { min: 0.05, max: 0.95, step: 0.1 };
    expect(snapSliderValue(0.17, options)).toBe(0.15);
    expect(snapSliderValue(stepSliderValue(0.05, 1, 1, options), options)).toBe(0.15);
    expect(snapSliderValue(stepSliderValue(0.15, -1, 1, options), options)).toBe(0.05);
  });

  it("swaps min and max when min is greater", () => {
    expect(snapSliderValue(140, { min: 100, max: 0, step: 10 })).toBe(100);
    expect(snapSliderValue(-5, { min: 100, max: 0, step: 10 })).toBe(0);
  });

  it("uses allowed values instead of step snapping", () => {
    expect(snapSliderValue(34, { ...range, step: 10, allowedValues: [5, 35, 90] })).toBe(35);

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
    // 0.3 - 0.2 is below 0.1 in floating point; the comparison tolerates that error.
    expect(setSliderValueAt([0.2, 0.5], 0.3, 1, options)?.values).toEqual([0.2, 0.3]);
    expect(setSliderValueAt([0.2, 0.5], 0.2, 1, options)).toBeNull();
    const twoSteps = { ...range, step: 10, minStepsBetweenThumbs: 2 };
    expect(setSliderValueAt([10, 50], 30, 1, twoSteps)?.values).toEqual([10, 30]);
    expect(setSliderValueAt([10, 50], 20, 1, twoSteps)).toBeNull();
    const offGrid = { min: 0, max: 99.5, step: 10, minStepsBetweenThumbs: 1 };
    expect(setSliderValueAt([80, 99.5], 90, 0, offGrid)).toBeNull();
    const tinyStep = { min: 0, max: 1, step: 1e-10, minStepsBetweenThumbs: 1 };
    expect(setSliderValueAt([0, 2e-10], 0, 1, tinyStep)).toBeNull();
    expect(setSliderValueAt([0, 2e-10], 1e-10, 1, tinyStep)?.values).toEqual([0, 1e-10]);
    const fractionalMin = { min: 0.05, max: 0.95, step: 0.1, minStepsBetweenThumbs: 1 };
    expect(setSliderValueAt([0.05, 0.55], 0.15, 1, fractionalMin)?.values).toEqual([0.05, 0.15]);

    const invalidStep = { ...range, step: 0, minStepsBetweenThumbs: 1 };
    expect(setSliderValueAt([10, 50], 10, 1, invalidStep)).toBeNull();
  });

  it("steps through allowed values and stops at the ends", () => {
    const options = { ...range, allowedValues: [40, 10, 30, 20] };
    expect(stepSliderValue(20, 1, 1, options)).toBe(30);
    expect(stepSliderValue(20, 1, 10, options)).toBe(40);
    expect(stepSliderValue(23, -1, 1, options)).toBe(10);
    expect(stepSliderValue(20, 1, 3, range)).toBe(23);
  });

  it("converts between values, percents and ratios", () => {
    expect(sliderValueAtRatio(0.25, { ...range, dir: "rtl" })).toBe(75);
    expect(sliderPercent(25, 0, 50)).toBe(50);
    expect(sliderPercent(5, 5, 5)).toBe(0);
  });

  it("keeps a thumb and a value indicator inside the track", () => {
    expect(getThumbInBoundsOffset(20, 0, 1)).toBe(10);
    expect(getThumbInBoundsOffset(20, 100, 1)).toBe(-10);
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

  it("commits the current values, including changes the parent made during the drag", () => {
    const { drag, commit, setValues } = setup();
    drag.begin(null, 0);
    drag.update(0.3);
    setValues([30, 90]);
    drag.update(0.3);
    drag.end();
    expect(commit).toHaveBeenCalledWith([30, 90]);
  });

  it("does not commit again after values were committed elsewhere during the drag", () => {
    const { drag, commit } = setup();
    drag.begin(null, 0);
    drag.update(0.5);
    drag.markCommitted();
    drag.end();
    expect(commit).not.toHaveBeenCalled();
    drag.begin(null, 0);
    drag.update(0.4);
    drag.markCommitted();
    drag.update(0.3);
    drag.end();
    expect(commit).toHaveBeenCalledWith([30, 80]);
  });

  it("ignores updates outside a drag", () => {
    const { drag, setValues } = setup();
    expect(drag.update(0.5)).toBe(false);
    expect(setValues).not.toHaveBeenCalled();
  });
});

describe("sliderPrimitive", () => {
  const { slots } = sliderPrimitive.definition;

  const create = (options: Partial<SliderPrimitiveOptions> = {}) => {
    const onValuesChange = mock((_values: number[]) => {});
    const onValuesCommit = mock((_values: number[]) => {});

    const instance = sliderPrimitive.create({
      ...range,
      step: 10,
      onValuesChange,
      onValuesCommit,
      ...options,
    });

    return { instance, api: instance.api, onValuesChange, onValuesCommit };
  };

  it("snaps and sorts default and controlled values, keeping one reference per controlled array", () => {
    expect(create({ min: 0, max: 5, step: 1 }).instance.get().values).toEqual([3]);
    expect(create({ defaultValues: [72, 18] }).instance.get().values).toEqual([20, 70]);
    expect(create({ values: [] }).instance.get().values).toEqual([50]);

    const unsorted = [72, 18];
    const { instance } = create({ values: unsorted });
    expect(instance.get().values).toEqual([20, 70]);

    expect(instance.get().values).toBe(
      instance.resolve({ ...range, step: 10, values: unsorted }).values,
    );

    const normalized = [20, 70];
    expect(create({ values: normalized }).instance.get().values).toBe(normalized);
  });

  it("reads values set earlier in the same tick before a controlled parent applies them", () => {
    const { api, onValuesChange } = create({ values: [20, 80] });
    api.setValueAt(30, 0);
    api.stepBy(0, 1);
    expect(onValuesChange.mock.calls).toEqual([[[30, 80]], [[40, 80]]]);
  });

  it("builds on its own values until a controlled parent passes another values array", async () => {
    const { instance, api, onValuesChange, onValuesCommit } = create({ values: [50] });
    api.beginPress(0.5);

    for (const ratio of [0.6, 0.7, 0.72]) {
      api.movePress(ratio);
      await Promise.resolve();
    }

    api.endPress();
    expect(instance.get().values).toEqual([50]);
    expect(onValuesChange.mock.calls).toEqual([[[60]], [[70]]]);
    expect(onValuesCommit.mock.calls).toEqual([[[70]]]);

    instance.setOptions({ ...instance.options(), values: [20] });
    api.stepBy(0, 1);
    expect(onValuesCommit.mock.calls.at(-1)).toEqual([[30]]);
  });

  it("tracks the pressed thumb across crossings and commits once when the press ends", () => {
    const { instance, api, onValuesCommit } = create({ defaultValues: [20, 80] });

    expect(api.beginPress(0.1)).toBe(0);
    expect(instance.get()).toMatchObject({ activeThumbIndex: 0, dragging: false });
    api.startDragging();
    api.movePress(0.9);
    expect(instance.get()).toEqual({ values: [80, 90], activeThumbIndex: 1, dragging: true });

    api.endPress();
    expect(instance.get()).toEqual({ values: [80, 90], activeThumbIndex: null, dragging: false });
    expect(onValuesCommit.mock.calls).toEqual([[[80, 90]]]);

    api.beginPress(0.9);
    api.movePress(0.5);
    api.endPress(true);
    expect(onValuesCommit).toHaveBeenCalledTimes(1);
  });

  it("only starts dragging inside a press", () => {
    const { instance, api } = create();
    api.startDragging();
    expect(instance.get().dragging).toBe(false);
  });

  it("blocks user input while disabled or readOnly but not the programmatic path", () => {
    for (const lock of [{ disabled: true }, { readOnly: true }]) {
      const { instance, api, onValuesCommit } = create({ ...lock, defaultValues: [50] });

      expect(api.beginPress(0.2)).toBeNull();
      expect(api.isPressing()).toBe(false);
      expect(api.stepBy(0, 1)).toBeNull();
      expect(api.setToStart()).toBeNull();
      expect(api.setToEnd()).toBeNull();
      expect(api.setValueAt(10, 0)).toEqual({ values: [10], index: 0 });
      expect(instance.get().values).toEqual([10]);
      expect(onValuesCommit).not.toHaveBeenCalled();
    }
  });

  it("stops moving and ends without a commit when it becomes disabled during a press", () => {
    const { instance, api, onValuesCommit } = create({ defaultValues: [50] });
    api.beginPress(0.5);
    api.movePress(0.2);

    instance.setOptions({ ...instance.options(), disabled: true });
    expect(api.movePress(0.9)).toBe(false);
    api.endPress();

    expect(instance.get()).toEqual({ values: [20], activeThumbIndex: null, dragging: false });
    expect(onValuesCommit).not.toHaveBeenCalled();
  });

  it("commits keyboard-style input and does not commit it again when the press ends", () => {
    const { api, onValuesCommit } = create({ defaultValues: [50] });
    api.beginPress(null, 0);
    api.movePress(0.6);
    expect(api.stepBy(0, 1, 2)).toEqual({ values: [80], index: 0 });
    api.endPress();
    expect(onValuesCommit.mock.calls).toEqual([[[80]]]);
  });

  it("moves the outer thumbs to the lowest and highest allowed values in any order", () => {
    const { instance, api } = create({ allowedValues: [60, 10, 90, 40], defaultValues: [40, 60] });
    api.setToStart();
    api.setToEnd();
    expect(instance.get().values).toEqual([10, 90]);
  });

  it("derives thumb, range and mark slots from logical percents", () => {
    const { instance, api } = create({ defaultValues: [20, 80], dir: "rtl", invalid: true });
    api.beginPress(null, 1);
    api.startDragging();
    const [state, options] = [instance.get(), instance.options()];

    const root: SliderRootSlotState = {
      disabled: false,
      readOnly: false,
      invalid: true,
      dragging: true,
      dir: "rtl",
    };

    expect(slots.root(state, options)).toEqual(root);

    expect(slots.thumb(state, options, "1")).toEqual({
      ...root,
      index: 1,
      value: 80,
      min: 0,
      max: 100,
      percent: 80,
      active: true,
    });

    expect(slots.thumb(state, options, "0").active).toBe(false);
    expect(slots.range(state, options)).toEqual({ ...root, startPercent: 20, endPercent: 80 });
    expect(slots.mark(state, options, "30")).toEqual({ ...root, value: 30, percent: 30 });

    const single = create({ defaultValues: [70] }).instance;

    expect(slots.range(single.get(), single.options())).toMatchObject({
      startPercent: 0,
      endPercent: 70,
    });
  });
});
