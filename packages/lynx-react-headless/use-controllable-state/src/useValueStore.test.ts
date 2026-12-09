import { renderHook } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";
import { useValueStore } from "./useValueStore";

describe("useValueStore", () => {
  it("keeps the store and notifies subscribers after the value changes", async () => {
    const { result, rerender } = renderHook(
      (props: { value: number }) => useValueStore(props.value),
      {
        initialProps: { value: 0 },
      },
    );
    const store = result.current;
    const listener = rs.fn(() => store.getSnapshot());
    const unsubscribe = store.subscribe(listener);

    await expectRenderSnapshot(() => rerender({ value: 1 }), "update value");
    expect(result.current).toBe(store);
    expect(listener).toHaveReturnedWith(1);

    rerender({ value: 1 });
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    rerender({ value: 2 });
    expect(store.getSnapshot()).toBe(2);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});
