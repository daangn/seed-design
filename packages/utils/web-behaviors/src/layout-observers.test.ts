import { describe, expect, it, mock } from "bun:test";
import {
  binarySearchMiddleTruncate,
  computeAvoidedOverlapOffset,
  observeElementSize,
  observeElementsSizeMap,
  observeScrollEdges,
} from "./layout-observers";

function makeRect(top: number, bottom: number, height = bottom - top): DOMRectReadOnly {
  return {
    top,
    bottom,
    height,
    left: 0,
    right: 300,
    width: 300,
    x: 0,
    y: top,
    toJSON() {
      return {};
    },
  };
}

describe("layout-observers", () => {
  it("observes single and mapped element border-box sizes", () => {
    const elA = document.createElement("div");
    Object.defineProperty(elA, "offsetWidth", { value: 100 });
    Object.defineProperty(elA, "offsetHeight", { value: 40 });

    const onSingle = mock();
    const cleanupSingle = observeElementSize(elA, onSingle);
    expect(onSingle).toHaveBeenCalledWith({ width: 100, height: 40 });
    cleanupSingle();

    const onMap = mock();
    const cleanupMap = observeElementsSizeMap(new Map([["a", elA]]), onMap);

    const firstMap = onMap.mock.calls[0]?.[0] as ReadonlyMap<
      string,
      { width: number; height: number }
    >;

    expect(firstMap.get("a")).toEqual({ width: 100, height: 40 });
    cleanupMap();
  });

  it("observes scroll edges using @seed-design/domain/scrollable", () => {
    const el = document.createElement("div");
    Object.defineProperty(el, "scrollTop", { value: 20, configurable: true });
    Object.defineProperty(el, "scrollHeight", { value: 200 });
    Object.defineProperty(el, "clientHeight", { value: 100 });

    const onChange = mock();
    const cleanup = observeScrollEdges(el, onChange);

    expect(onChange).toHaveBeenCalledWith({
      hasVerticalScroll: true,
      hasHorizontalScroll: false,
      canScrollTop: true,
      canScrollBottom: true,
      canScrollLeft: false,
      canScrollRight: false,
      isAtTop: false,
      isAtBottom: false,
      isAtLeft: true,
      isAtRight: true,
    });

    cleanup();
  });

  it("computes bottom avoided overlap offset for floating snackbar region", () => {
    const region = { height: 50 };
    expect(computeAvoidedOverlapOffset(region, [], 800)).toBe(0);
    // Element sits at bottom [740..800], bottomGap = 0 <= 50, top = 740 > 50 -> offset = 800 - 740 = 60
    expect(computeAvoidedOverlapOffset(region, [makeRect(740, 800)], 800)).toBe(60);
    // Element sits far above bottom [500..560], bottomGap = 240 > 50 -> offset = 0
    expect(computeAvoidedOverlapOffset(region, [makeRect(500, 560)], 800)).toBe(0);
  });

  it("binary-searches middle truncation preserving end characters when possible", () => {
    const unchanged = binarySearchMiddleTruncate({
      text: "short.txt",
      end: 4,
      fits: (candidate) => candidate.length <= 12,
    });

    expect(unchanged).toEqual({ text: "short.txt", truncated: false });

    const truncated = binarySearchMiddleTruncate({
      text: "very-long-filename.pdf",
      end: 4,
      ellipsis: "…",
      fits: (candidate) => candidate.length <= 10,
    });

    expect(truncated).toEqual({ text: "very-….pdf", truncated: true });

    const tight = binarySearchMiddleTruncate({
      text: "abcdef.longext",
      end: 8,
      ellipsis: "…",
      fits: (candidate) => candidate.length <= 4,
    });

    expect(tight).toEqual({ text: "…ext", truncated: true });
  });
});
