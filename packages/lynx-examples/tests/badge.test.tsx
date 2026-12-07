import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, beforeEach, expect, rs } from "@rstest/core";

import {
  describeScenarios,
  getByLabel,
  getByText,
  mountOnly,
  type ScenarioView,
} from "./scenarios";

const originalRequestAnimationFrame = globalThis.requestAnimationFrame;

beforeEach(() => {
  rs.useFakeTimers({ toFake: ["Date"] });
  // `@lynx-js/motion/mini`의 `animate()`는 main thread에서 전역 `requestAnimationFrame`과 `Date.now()`로
  // 닫기 애니메이션을 진행한다. 테스트 환경의 전역 rAF는 background thread에서 실행돼 `runOnBackground`가
  // 실패하고 `commits.mjs`의 `lynx.requestAnimationFrame` 정착 대기에도 잡히지 않으며, 프레임 간격이 ~3ms라
  // 300ms 애니메이션이 60프레임 안에 끝나지 않는다. main thread rAF를 `lynx.requestAnimationFrame`에 연결하고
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

describeScenarios("badge", import.meta.glob("../src/badge/*.tsx", { eager: true }), {
  preview: mountOnly,
  action: async (view) => {
    const log = rs.spyOn(console, "log").mockImplementation(() => {});
    await tap(getByLabel(view, "도움말"), "tap action");
    expect(log).toHaveBeenCalledWith("도움말 열기");
    log.mockRestore();
  },
  "bottom-sheet": async (view) => {
    await tap(getByLabel(view, "집주인 인증 안내"), "open");
    expect(openContents(view)).toBe(1);
    await tap(getByText(view, "확인"), "close");
    expect(openContents(view)).toBe(0);
  },
  brand: mountOnly,
  critical: mountOnly,
  informative: mountOnly,
  neutral: mountOnly,
  positive: mountOnly,
  warning: mountOnly,
  prefix: mountOnly,
  truncating: mountOnly,
});
