import { act, renderHook } from "@lynx-js/react/testing-library";
import type { Position, Rect } from "@seed-design/lynx-react-floating";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect, it, rs } from "@rstest/core";
import { useSelect } from "./useSelect";

it("does not render again for unchanged geometry but publishes changed rects", async () => {
  const rendered = rs.fn();

  const { result } = renderHook(() => {
    rendered();
    return useSelect({ defaultOpen: true });
  });

  const rect: Rect = { left: 0, top: 0, right: 100, bottom: 40, width: 100, height: 40 };

  const position: Position = {
    left: 0,
    top: 40,
    width: 100,
    height: 80,
    placement: "bottom",
    transformOrigin: "top center",
    availableWidth: 320,
    availableHeight: 640,
  };

  act(() => result.current.setPosition(position, rect, rect));
  const renders = rendered.mock.calls.length;
  const previous = result.current;

  await expectRenderSnapshot(
    () => act(() => result.current.setPosition({ ...position }, { ...rect }, { ...rect })),
    "same geometry",
  );

  expect(rendered).toHaveBeenCalledTimes(renders);
  expect(result.current).toBe(previous);
  const shifted = { ...rect, left: 10, right: 110 };

  await expectRenderSnapshot(
    () => act(() => result.current.setPosition(position, shifted, rect)),
    "shift layer",
  );

  expect(result.current.layerRect).toEqual(shifted);
  expect(result.current.triggerRect).toBe(previous.triggerRect);
});
