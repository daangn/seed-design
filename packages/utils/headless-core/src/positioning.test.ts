import { describe, expect, it } from "bun:test";
import {
  getTransformOrigin,
  normalizePositioning,
  type NormalizedPositioning,
  type Placement,
} from "./positioning";

describe("getTransformOrigin", () => {
  const keywordCases: Array<[Placement, string]> = [
    ["top", "center bottom"],
    ["top-start", "left bottom"],
    ["top-end", "right bottom"],
    ["bottom", "center top"],
    ["bottom-start", "left top"],
    ["bottom-end", "right top"],
    ["left", "right center"],
    ["left-start", "right top"],
    ["left-end", "right bottom"],
    ["right", "left center"],
    ["right-start", "left top"],
    ["right-end", "left bottom"],
  ];

  const percentCases: Array<[Placement, string]> = [
    ["top", "50% 100%"],
    ["top-start", "0% 100%"],
    ["top-end", "100% 100%"],
    ["bottom", "50% 0%"],
    ["bottom-start", "0% 0%"],
    ["bottom-end", "100% 0%"],
    ["left", "100% 50%"],
    ["left-start", "100% 0%"],
    ["left-end", "100% 100%"],
    ["right", "0% 50%"],
    ["right-start", "0% 0%"],
    ["right-end", "0% 100%"],
  ];

  it("maps all 12 placements in keyword format", () => {
    for (const [placement, expected] of keywordCases) {
      expect(getTransformOrigin(placement, { format: "keyword" })).toBe(expected);
    }
  });

  it("maps all 12 placements in percent format", () => {
    for (const [placement, expected] of percentCases) {
      expect(getTransformOrigin(placement, { format: "percent" })).toBe(expected);
    }
  });

  it("preserves web fallback for unknown placements in keyword format", () => {
    expect(getTransformOrigin("", { format: "keyword" })).toBe("center top");
    expect(getTransformOrigin("unknown", { format: "keyword" })).toBe("center top");
    expect(getTransformOrigin("unknown-start", { format: "keyword" })).toBe("left top");
    expect(getTransformOrigin("unknown-end", { format: "keyword" })).toBe("right top");
  });

  it("preserves Lynx fallback for unknown placements in percent format", () => {
    expect(getTransformOrigin("", { format: "percent" })).toBe("0% 50%");
    expect(getTransformOrigin("unknown", { format: "percent" })).toBe("0% 50%");
    expect(getTransformOrigin("unknown-start", { format: "percent" })).toBe("0% 0%");
    expect(getTransformOrigin("unknown-end", { format: "percent" })).toBe("0% 100%");
  });
});

describe("normalizePositioning", () => {
  const defaults: NormalizedPositioning = {
    placement: "bottom",
    flip: { fallbackStrategy: "bestFit" },
    shift: { mainAxis: true, crossAxis: false, limit: true },
    gutter: 0,
    overflowPadding: 8,
    arrowPadding: 4,
  };

  it("defaults to bottom with bestFit flip, a limited main-axis slide, gutter 0, overflowPadding 8, arrowPadding 4", () => {
    expect(normalizePositioning({})).toEqual(defaults);
  });

  it("treats explicitly undefined options as their defaults", () => {
    expect(
      normalizePositioning({
        placement: undefined,
        flip: undefined,
        slide: undefined,
        gutter: undefined,
        overflowPadding: undefined,
        arrowPadding: undefined,
      }),
    ).toEqual(defaults);
  });

  it("keeps given values, including 0", () => {
    expect(
      normalizePositioning({
        placement: "top",
        flip: false,
        slide: false,
        gutter: 4,
        overflowPadding: 0,
        arrowPadding: 0,
      }),
    ).toEqual({
      placement: "top",
      flip: false,
      shift: false,
      gutter: 4,
      overflowPadding: 0,
      arrowPadding: 0,
    });
  });

  it("reads web fallback placements", () => {
    expect(normalizePositioning({ flip: ["top", "left"] }).flip).toEqual({
      fallbackStrategy: "bestFit",
      fallbackPlacements: ["top", "left"],
    });
  });

  it("reads flip objects", () => {
    expect(normalizePositioning({ flip: { fallbackStrategy: "initialPlacement" } }).flip).toEqual({
      fallbackStrategy: "initialPlacement",
    });

    expect(normalizePositioning({ flip: { fallbackPlacements: ["top"] } }).flip).toEqual({
      fallbackStrategy: "bestFit",
      fallbackPlacements: ["top"],
    });
  });
});
