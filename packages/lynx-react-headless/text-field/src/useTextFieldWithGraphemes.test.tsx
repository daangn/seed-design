import { act, renderHook } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";

import { useTextFieldWithGraphemes } from "./useTextFieldWithGraphemes";

describe("useTextFieldWithGraphemes", () => {
  it("counts extended grapheme clusters", () => {
    const { result } = renderHook(() => useTextFieldWithGraphemes({ defaultValue: "👨‍👩‍👧‍👦🏳️‍🌈é" }));

    expect(result.current.graphemes).toEqual(["👨‍👩‍👧‍👦", "🏳️‍🌈", "é"]);
    expect(result.current.counterProps).toEqual({ current: 3, max: 0 });
  });

  it("keeps the graphemes of each field across rerenders while its value stays", () => {
    const { result, rerender } = renderHook(() => ({
      a: useTextFieldWithGraphemes({ defaultValue: "abc" }),
      b: useTextFieldWithGraphemes({ defaultValue: "xyz" }),
    }));

    const { a, b } = result.current;
    rerender();

    expect(result.current.a.graphemes).toBe(a.graphemes);
    expect(result.current.b.graphemes).toBe(b.graphemes);
  });

  it("reports the original and grapheme-sliced values", async () => {
    const onValueChange = rs.fn();

    const { result } = renderHook(() =>
      useTextFieldWithGraphemes({ maxGraphemeCount: 2, onValueChange }),
    );

    await expectRenderSnapshot(() => {
      act(() => {
        result.current.textFieldRootProps.onValueChange("A👨‍👩‍👧‍👦B");
      });
    }, "onValueChange");

    expect(onValueChange).toHaveBeenCalledWith({
      value: "A👨‍👩‍👧‍👦B",
      graphemes: ["A", "👨‍👩‍👧‍👦", "B"],
      slicedValue: "A👨‍👩‍👧‍👦",
      slicedGraphemes: ["A", "👨‍👩‍👧‍👦"],
    });

    expect(result.current.counterProps).toEqual({ current: 3, max: 2 });
  });

  it("keeps a controlled value fixed", () => {
    const onValueChange = rs.fn();

    const { result } = renderHook(() =>
      useTextFieldWithGraphemes({ value: "고정", onValueChange }),
    );

    act(() => {
      result.current.textFieldRootProps.onValueChange("변경");
    });

    expect(result.current.textFieldRootProps.value).toBe("고정");
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  it("counts graphemes past the max without capping native insertion", () => {
    const family = "👨‍👩‍👧‍👦";

    const { result } = renderHook(() =>
      useTextFieldWithGraphemes({ value: `${family}AB`, maxGraphemeCount: 2 }),
    );

    expect(result.current.textFieldRootProps).not.toHaveProperty("nativeInsertionMaxLength");
    expect(result.current.counterProps).toEqual({ current: 3, max: 2 });
  });
});
