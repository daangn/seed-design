import { describe, expect, it } from "bun:test";
import {
  computeWheelLoopRecenter,
  computeWheelStepDelta,
  getWheelCentralPhysicalIndex,
  getWheelPhysicalOptionCount,
  projectWheelMomentumTarget,
  resolveWheelReleaseDuration,
  resolveWheelSnapIndex,
  toWheelLogicalIndex,
} from "./wheel-picker";

describe("wheel-picker pure math", () => {
  it("snaps scroll offset to nearest clamped valid index", () => {
    expect(resolveWheelSnapIndex(-20, 40, 5)).toBe(0);
    expect(resolveWheelSnapIndex(59, 40, 5)).toBe(1);
    expect(resolveWheelSnapIndex(61, 40, 5)).toBe(2);
    expect(resolveWheelSnapIndex(999, 40, 5)).toBe(4);
    expect(resolveWheelSnapIndex(50, 40, 0)).toBe(0);
  });

  it("projects momentum with maxMomentumItems cap and boundary clamp", () => {
    expect(
      projectWheelMomentumTarget({
        scrollOffset: 80,
        velocity: 10, // huge velocity capped at +3 items
        itemSize: 40,
        itemCount: 10,
      }),
    ).toEqual({ index: 5, offset: 200 });

    expect(
      projectWheelMomentumTarget({
        scrollOffset: 40,
        velocity: -10,
        itemSize: 40,
        itemCount: 10,
      }),
    ).toEqual({ index: 0, offset: 0 });
  });

  it("computes loop recenter only when drifting into edge buffer", () => {
    const optionCount = 12;
    const visibleItemCount = 5;
    const physicalCount = getWheelPhysicalOptionCount(optionCount, visibleItemCount, true);
    const center = getWheelCentralPhysicalIndex(3, optionCount, visibleItemCount, true);

    expect(toWheelLogicalIndex(center, optionCount)).toBe(3);

    expect(
      computeWheelLoopRecenter({
        physicalIndex: center,
        optionCount,
        visibleItemCount,
        physicalOptionCount: physicalCount,
      }),
    ).toBeNull();

    const nearTop = 3;

    expect(
      computeWheelLoopRecenter({
        physicalIndex: nearTop,
        optionCount,
        visibleItemCount,
        physicalOptionCount: physicalCount,
      }),
    ).toBe(center);
  });

  it("computes linear and shortest circular step deltas", () => {
    expect(computeWheelStepDelta(1, 4, 10, false)).toBe(3);
    expect(computeWheelStepDelta(9, 1, 10, true)).toBe(2);
    expect(computeWheelStepDelta(1, 9, 10, true)).toBe(-2);
  });

  it("interpolates release duration within minDuration..maxDuration", () => {
    expect(resolveWheelReleaseDuration(0, 40)).toBe(220);
    expect(resolveWheelReleaseDuration(80, 40)).toBe(300);
    expect(resolveWheelReleaseDuration(400, 40)).toBe(360);
  });
});
