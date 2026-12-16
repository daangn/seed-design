import { createRef } from "@lynx-js/react";
import { fireEvent, render, waitSchedule } from "@lynx-js/react/testing-library";
import { beforeEach, describe, expect, it, rs } from "@rstest/core";

import { PreferredMotionContext, type PreferredMotion } from "./PreferredMotionContext";
import { ScaleFeedback } from "./ScaleFeedback";
import { PressDelayContext, ScrollContainerContext } from "@seed-design/lynx-react-use-press-tap";

beforeEach(() => {
  const mainThread = lynxTestingEnv.mainThread.globalThis;
  const backgroundThread = lynxTestingEnv.backgroundThread.globalThis;
  const systemInfo = mainThread["SystemInfo"];
  const backgroundSystemInfo = backgroundThread["SystemInfo"];
  const { __GetParent, __GetTag } = mainThread;
  mainThread["SystemInfo"] = { ...systemInfo, lynxSdkVersion: "3.6" };
  // Main Thread timer callbacks run while the test environment has Background globals active.
  backgroundThread["SystemInfo"] = { ...backgroundSystemInfo, lynxSdkVersion: "3.6" };
  // The test environment lacks __GetParent and __GetTag returns an uppercase nodeName, so match
  // native behavior.
  mainThread.__GetParent = (element: Element) => element.parentElement;
  mainThread.__GetTag = (element: Element) => element.localName;

  return () => {
    mainThread["SystemInfo"] = systemInfo;
    backgroundThread["SystemInfo"] = backgroundSystemInfo;
    mainThread.__GetParent = __GetParent;
    mainThread.__GetTag = __GetTag;
  };
});

function Example({
  disabled,
  preferredMotion,
  delay,
  inScrollView,
  onTouchStart,
}: {
  disabled?: boolean;
  preferredMotion?: PreferredMotion;
  delay?: number;
  inScrollView?: boolean;
  onTouchStart?: () => void;
}) {
  const feedback = (
    <ScaleFeedback disabled={disabled} onTouchStart={onTouchStart}>
      <view />
    </ScaleFeedback>
  );

  return (
    <PreferredMotionContext.Provider value={preferredMotion}>
      <PressDelayContext.Provider value={delay}>
        {inScrollView ? (
          <ScrollContainerContext.Provider value={true}>
            <scroll-view>{feedback}</scroll-view>
          </ScrollContainerContext.Provider>
        ) : (
          feedback
        )}
      </PressDelayContext.Provider>
    </PreferredMotionContext.Provider>
  );
}

const DELAY = 30;
// Matches the short-tap pulse in `@seed-design/lynx-react-use-press-tap`.
const PRESS_PULSE_DURATION = 150;

function touchAt(x: number, y: number) {
  return { detail: { x, y } };
}

async function renderTarget(props: Parameters<typeof Example>[0] = {}) {
  const view = render(<Example {...props} />, {
    enableMainThread: true,
    enableBackgroundThread: true,
  });

  await flushSchedule();
  const root = view.container.children[0] as HTMLElement;
  const target = (props.inScrollView ? root.children[0] : root) as HTMLElement;
  // Without a layout measurement at touchstart, scale comes from the computed width and height.
  target.style.width = "40px";
  target.style.height = "40px";
  return { ...view, target };
}

async function flushSchedule() {
  if (rs.isFakeTimers()) {
    await rs.advanceTimersByTimeAsync(0);
    return;
  }

  await waitSchedule();
}

function lastScale() {
  const animations = [...elementTree.animationMap.values()];
  return animations.at(-1)?.keyframes.at(-1)?.transform;
}

describe("ScaleFeedback", () => {
  it("forwards the consumer ref and clears it on unmount", async () => {
    const ref = createRef<unknown>();

    const { unmount } = render(
      <ScaleFeedback ref={ref}>
        <view />
      </ScaleFeedback>,
      { enableMainThread: true, enableBackgroundThread: true },
    );

    await waitSchedule();

    expect(ref.current).toBeTruthy();
    unmount();
    await waitSchedule();
    expect(ref.current).toBeNull();
  });

  it.each(["touchend", "touchcancel"] as const)(
    "scales down on touchstart and back on %s",
    async (finish) => {
      const { target } = await renderTarget();

      fireEvent.touchstart(target, {});
      await waitSchedule();
      expect(lastScale()).toBe("scale(0.95)");

      fireEvent[finish](target, {});
      await waitSchedule();
      expect(lastScale()).toBe("scale(1)");
    },
  );

  it.each([
    { name: "disabled", props: { disabled: true } },
    { name: "reduced motion", props: { preferredMotion: "reduced" as const } },
  ])("does not scale while $name but still reports the touch", async ({ props }) => {
    const onTouchStart = rs.fn();
    const { target } = await renderTarget({ ...props, onTouchStart });

    fireEvent.touchstart(target, {});
    await waitSchedule();

    expect(lastScale()).toBeUndefined();
    expect(onTouchStart).toHaveBeenCalledTimes(1);
  });

  it("restores the scale immediately when disabled during a press", async () => {
    const { target, rerender } = await renderTarget();

    fireEvent.touchstart(target, {});
    await waitSchedule();
    expect(lastScale()).toBe("scale(0.95)");

    rerender(<Example disabled />);
    await waitSchedule();

    const animation = [...elementTree.animationMap.values()].at(-1);
    expect(animation?.keyframes.at(-1)?.transform).toBe("scale(1)");
    expect(animation?.options).toMatchObject({ duration: 0 });
  });
});

describe("ScaleFeedback with a delay", () => {
  beforeEach(() => {
    rs.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

    return () => {
      rs.useRealTimers();
    };
  });

  it("starts the scale only after the touch is held for the delay", async () => {
    const onTouchStart = rs.fn();
    const { target } = await renderTarget({ delay: DELAY, inScrollView: true, onTouchStart });

    fireEvent.touchstart(target, touchAt(10, 10));
    await flushSchedule();
    expect(lastScale()).toBeUndefined();
    expect(onTouchStart).toHaveBeenCalledTimes(1);

    await rs.advanceTimersByTimeAsync(DELAY);
    await flushSchedule();
    expect(lastScale()).toBe("scale(0.95)");

    fireEvent.touchend(target, touchAt(10, 10));
    await flushSchedule();
    expect(lastScale()).toBe("scale(1)");
  });

  it("plays a short press when the touch ends before the delay", async () => {
    const { target } = await renderTarget({ delay: DELAY, inScrollView: true });

    fireEvent.touchstart(target, touchAt(10, 10));
    fireEvent.touchend(target, touchAt(10, 10));
    await flushSchedule();
    expect(lastScale()).toBe("scale(0.95)");

    await rs.advanceTimersByTimeAsync(PRESS_PULSE_DURATION);
    await flushSchedule();
    expect(lastScale()).toBe("scale(1)");
  });

  it("scales immediately outside a scroll container", async () => {
    const { target } = await renderTarget({ delay: DELAY });

    fireEvent.touchstart(target, touchAt(10, 10));
    await flushSchedule();

    expect(lastScale()).toBe("scale(0.95)");
  });

  it("cancels a pending scale when the touch moves past the threshold", async () => {
    const { target } = await renderTarget({ delay: DELAY, inScrollView: true });

    fireEvent.touchstart(target, touchAt(10, 10));
    fireEvent.touchmove(target, touchAt(10, 18));
    await flushSchedule();
    fireEvent.touchmove(target, touchAt(10, 25));
    await rs.advanceTimersByTimeAsync(DELAY * 2);
    await flushSchedule();

    expect(lastScale()).toBeUndefined();
  });

  it("does not scale when reduced motion turns on while the press waits", async () => {
    const { target, rerender } = await renderTarget({ delay: DELAY, inScrollView: true });

    fireEvent.touchstart(target, touchAt(10, 10));
    await flushSchedule();
    rerender(<Example delay={DELAY} inScrollView preferredMotion="reduced" />);
    await flushSchedule();
    await rs.advanceTimersByTimeAsync(DELAY * 2);
    await flushSchedule();
    expect(lastScale()).not.toBe("scale(0.95)");

    fireEvent.touchend(target, touchAt(10, 10));
    rerender(<Example delay={DELAY} inScrollView />);
    await flushSchedule();
    fireEvent.touchstart(target, touchAt(10, 10));
    await rs.advanceTimersByTimeAsync(DELAY);
    await flushSchedule();
    expect(lastScale()).toBe("scale(0.95)");
  });

  it("restores a started scale when the touch moves past the threshold", async () => {
    const { target } = await renderTarget({ delay: DELAY, inScrollView: true });

    fireEvent.touchstart(target, touchAt(10, 10));
    await rs.advanceTimersByTimeAsync(DELAY);
    await flushSchedule();
    expect(lastScale()).toBe("scale(0.95)");

    fireEvent.touchmove(target, touchAt(25, 10));
    await flushSchedule();
    expect(lastScale()).toBe("scale(1)");
  });
});
