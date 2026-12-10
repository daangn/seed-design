import { act, renderHook } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";
import { useToggle } from "./useToggle";

const fakeEvent = {} as Parameters<ReturnType<typeof useToggle>["rootProps"]["bindtap"]>[0];

describe("useToggle", () => {
  describe("uncontrolled", () => {
    it("starts from defaultPressed", () => {
      const { result } = renderHook(() => useToggle({ defaultPressed: true }));
      expect(result.current.pressed).toBe(true);
    });

    it("toggles pressed", async () => {
      const { result } = renderHook(() => useToggle({ defaultPressed: false }));
      await expectRenderSnapshot(() => act(() => result.current.toggle()), "toggle");
      expect(result.current.pressed).toBe(true);
    });
  });

  describe("interaction via rootProps", () => {
    it("toggles on bindtap", () => {
      const { result } = renderHook(() => useToggle({ defaultPressed: false }));
      act(() => result.current.rootProps.bindtap(fakeEvent));
      expect(result.current.pressed).toBe(true);
    });

    it("does not toggle on bindtap when disabled", () => {
      const onPressedChange = rs.fn();
      const bindtap = rs.fn();

      function mainThreadTap() {
        "main thread";
      }

      const { result } = renderHook(() =>
        useToggle({
          disabled: true,
          defaultPressed: false,
          onPressedChange,
          bindtap,
          "main-thread:bindtap": mainThreadTap,
        }),
      );

      act(() => result.current.rootProps.bindtap(fakeEvent));
      expect(result.current.pressed).toBe(false);
      expect(onPressedChange).not.toHaveBeenCalled();
      expect(bindtap).not.toHaveBeenCalled();
      expect(result.current.rootProps["accessibility-traits"]).toBe("disabled");
    });

    it("runs the consumer bindtap before the pressed change", () => {
      const calls: string[] = [];

      const { result } = renderHook(() =>
        useToggle({
          bindtap: () => calls.push("bindtap"),
          onPressedChange: (pressed) => calls.push(`pressed:${pressed}`),
        }),
      );

      act(() => result.current.rootProps.bindtap(fakeEvent));
      expect(calls).toEqual(["bindtap", "pressed:true"]);
      expect(result.current.rootProps["accessibility-value"]).toBe("pressed");
    });
  });
});

it("preserves consecutive uncontrolled toggles before a render", () => {
  const onPressedChange = rs.fn();
  const { result } = renderHook(() => useToggle({ onPressedChange }));

  act(() => {
    result.current.toggle();
    result.current.toggle();
  });

  expect(result.current.pressed).toBe(false);
  expect(onPressedChange.mock.calls).toEqual([[true], [false]]);
});

it("uses the latest controlled value and callback", () => {
  const first = rs.fn();
  const next = rs.fn();

  const { result, rerender } = renderHook((props) => useToggle(props), {
    initialProps: { pressed: false, onPressedChange: first },
  });

  const tap = result.current.rootProps.bindtap;
  rerender({ pressed: true, onPressedChange: next });
  act(() => tap(fakeEvent));
  expect(next).toHaveBeenCalledExactlyOnceWith(false);
  expect(first).not.toHaveBeenCalled();
  expect(result.current.pressed).toBe(true);
});
