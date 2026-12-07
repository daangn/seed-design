import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, beforeEach, expect, rs } from "@rstest/core";

import { describeScenarios, getByLabel, getByText, type ScenarioView } from "./scenarios";

const originalRequestAnimationFrame = globalThis.requestAnimationFrame;

beforeEach(() => {
  rs.useFakeTimers({ toFake: ["Date"] });
  // `@lynx-js/motion/mini`의 `animate()`는 main thread에서 전역 `requestAnimationFrame`과 `Date.now()`로
  // 닫기 애니메이션을 진행한다. main thread rAF를 `lynx.requestAnimationFrame`에 연결하고
  // 프레임마다 16ms씩 시계를 진행해 60fps로 정착시킨다.
  const mainThreadRaf = ((callback?: FrameRequestCallback) => {
    if (!callback) return 0;
    if (!__MAIN_THREAD__) return originalRequestAnimationFrame(callback);
    return lynxTestingEnv.mainThread.globalThis.lynx.requestAnimationFrame((time: number) => {
      rs.advanceTimersByTime(16);
      const wasMainThread = __MAIN_THREAD__;
      if (!wasMainThread) lynxTestingEnv.switchToMainThread();
      try {
        callback(time);
      } finally {
        if (!wasMainThread) lynxTestingEnv.switchToBackgroundThread();
      }
    });
  }) as typeof requestAnimationFrame;
  globalThis.requestAnimationFrame = mainThreadRaf;
  lynxTestingEnv.mainThread.globalThis.requestAnimationFrame = mainThreadRaf;
});

afterEach(() => {
  globalThis.requestAnimationFrame = originalRequestAnimationFrame;
  rs.useRealTimers();
});

function openContents(view: ScenarioView) {
  return view.container.querySelectorAll(".seed-bottom-sheet__content").length;
}

function tap(target: Element, hint: string) {
  return expectRenderSnapshot(() => fireEvent.tap(target), hint);
}

/** `trigger`로 열고 닫기 버튼(또는 footer 버튼 텍스트)으로 닫는다. 측정 뒤 열림·닫힘을 확인한다. */
async function openAndClose(view: ScenarioView, trigger = "Open", closeByText?: string) {
  await tap(getByText(view, trigger), `open ${trigger}`);
  expect(openContents(view)).toBe(1);
  const closeTarget = closeByText ? getByText(view, closeByText) : getByLabel(view, "닫기");
  await tap(closeTarget, `close ${trigger}`);
  expect(openContents(view)).toBe(0);
}

describeScenarios("bottom-sheet", import.meta.glob("../src/bottom-sheet/*.tsx", { eager: true }), {
  preview: (view) => openAndClose(view),
  trigger: (view) => openAndClose(view),
  "handle-only": (view) => openAndClose(view),
  "long-content": (view) => openAndClose(view),
  "max-height": (view) => openAndClose(view),
  portalled: (view) => openAndClose(view),
  "skip-animation": (view) => openAndClose(view),
  "with-scroll-fog": (view) => openAndClose(view),
  "header-align": async (view) => {
    await openAndClose(view, "Left (기본값)");
    await openAndClose(view, "Center");
  },
  "show-close-button": (view) => openAndClose(view, "Open", "닫기"),
  "show-handle": (view) => openAndClose(view, "Open", "닫기"),
  controlled: async (view) => {
    await tap(getByText(view, "1초 후 열기"), "schedule open");
    await expectRenderSnapshot(
      () => new Promise<void>((resolve) => setTimeout(resolve, 1050)),
      "open after timeout",
    );
    expect(openContents(view)).toBe(1);
    await tap(getByLabel(view, "닫기"), "close");
    expect(openContents(view)).toBe(0);
  },
  "snap-points": async (view) => {
    await tap(getByText(view, "Snap Points 열기"), "open");
    expect(openContents(view)).toBe(1);
    await tap(getByText(view, "80%"), "snap to 80%");
    await tap(getByText(view, "45%"), "snap to 45%");
    await tap(getByText(view, "닫기"), "close");
    expect(openContents(view)).toBe(0);
  },
});
