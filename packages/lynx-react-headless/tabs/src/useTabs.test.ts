import { act, renderHook } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect, it, rs } from "@rstest/core";
import { useTabs } from "./useTabs";

it("ignores unchanged or unregistered trigger disabled updates", async () => {
  const rendered = rs.fn();
  const { result } = renderHook(() => {
    rendered();
    return useTabs({ defaultValue: "a" });
  });
  act(() => {
    result.current.registerTrigger("a", false);
  });
  const first = result.current;
  const renders = rendered.mock.calls.length;
  act(() => result.current.updateTriggerDisabled("a", false));
  act(() => result.current.updateTriggerDisabled("missing", true));
  expect(rendered).toHaveBeenCalledTimes(renders);
  expect(result.current).toBe(first);
  await expectRenderSnapshot(
    () => act(() => result.current.updateTriggerDisabled("a", true)),
    "disable trigger",
  );
  expect(result.current.items).toEqual([{ value: "a", disabled: true }]);
});
