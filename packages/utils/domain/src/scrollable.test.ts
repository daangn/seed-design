import { describe, expect, it } from "bun:test";
import { computeScrollEdges } from "./scrollable";

describe("computeScrollEdges", () => {
  it("reports no scroll when content fits viewport", () => {
    expect(
      computeScrollEdges({
        scrollTop: 0,
        scrollLeft: 0,
        scrollHeight: 100,
        scrollWidth: 200,
        clientHeight: 100,
        clientWidth: 200,
      }),
    ).toEqual({
      hasVerticalScroll: false,
      hasHorizontalScroll: false,
      canScrollTop: false,
      canScrollBottom: false,
      canScrollLeft: false,
      canScrollRight: false,
      isAtTop: true,
      isAtBottom: true,
      isAtLeft: true,
      isAtRight: true,
    });
  });

  it("reports middle and boundary scroll states with tolerance", () => {
    expect(
      computeScrollEdges({
        scrollTop: 50,
        scrollLeft: 99.5,
        scrollHeight: 300,
        scrollWidth: 300,
        clientHeight: 100,
        clientWidth: 200,
      }),
    ).toEqual({
      hasVerticalScroll: true,
      hasHorizontalScroll: true,
      canScrollTop: true,
      canScrollBottom: true,
      canScrollLeft: true,
      canScrollRight: false,
      isAtTop: false,
      isAtBottom: false,
      isAtLeft: false,
      isAtRight: true,
    });
  });
});
