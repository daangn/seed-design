import { runOnBackground } from "@lynx-js/react";
import { fireEvent, render } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, describe, expect, it, rs } from "@rstest/core";
import { usePressTap } from "./usePressTap";

function target() {
  const node = elementTree.root?.querySelector<HTMLElement>(".target");
  if (!node) throw new Error("Missing press target");
  return node;
}

afterEach(() => {
  rs.restoreAllMocks();
});

describe("usePressTap main-thread:bindtap", () => {
  it("skips the consumer handler while disabled without leaving an empty worklet", async () => {
    const mainThreadTap = rs.fn();

    const mainThreadWarn = rs
      .spyOn(lynxTestingEnv.mainThread.globalThis.console, "warn")
      .mockImplementation(() => {});

    function Example({ disabled }: { disabled: boolean }) {
      function handleMainThreadTap() {
        "main thread";
        runOnBackground(mainThreadTap)();
      }

      const { pressed: _pressed, ...pressProps } = usePressTap({
        disabled,
        mainThreadOnTap: handleMainThreadTap,
      });

      return <view className="target" {...pressProps} />;
    }

    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = render(<Example disabled={false} />, {
        enableMainThread: true,
        enableBackgroundThread: true,
      });
    }, "mount");

    await expectRenderSnapshot(() => fireEvent.tap(target(), {}), "tap enabled");
    expect(mainThreadTap).toHaveBeenCalledTimes(1);

    await expectRenderSnapshot(() => view.rerender(<Example disabled />), "disable");
    await expectRenderSnapshot(() => fireEvent.tap(target(), {}), "tap disabled");
    expect(mainThreadTap).toHaveBeenCalledTimes(1);

    await expectRenderSnapshot(() => view.rerender(<Example disabled={false} />), "re-enable");
    await expectRenderSnapshot(() => fireEvent.tap(target(), {}), "tap re-enabled");
    expect(mainThreadTap).toHaveBeenCalledTimes(2);

    expect(mainThreadWarn).not.toHaveBeenCalled();
  });
});
