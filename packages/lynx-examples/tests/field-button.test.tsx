import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, beforeEach, expect, rs } from "@rstest/core";

import { describeScenarios, getByLabel, getByText, mountOnly } from "./scenarios";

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

describeScenarios("field-button", import.meta.glob("../src/field-button/*.tsx", { eager: true }), {
  "both-affixes": mountOnly,
  enabled: mountOnly,
  indicator: mountOnly,
  prefix: mountOnly,
  size: mountOnly,
  suffix: mountOnly,
  preview: async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "동네 선택")), "select value");
    expect(view.queryByText("판교동")).not.toBeNull();
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "지우기")), "clear value");
    expect(view.queryByText("동네를 선택해 주세요")).not.toBeNull();
  },
  "basic-usage": async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "도시 선택")), "select city");
    expect(view.queryByText("서울")).not.toBeNull();
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "지우기")), "clear city");
    expect(view.queryByText("도시를 선택해주세요")).not.toBeNull();
  },
  "bottom-sheet": async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "동네 선택")), "open sheet");
    expect(view.queryByText("판교동 선택")).not.toBeNull();
    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "판교동 선택")),
      "select 판교동 and close",
    );
    expect(view.queryByText("판교동")).not.toBeNull();
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "지우기")), "clear value");
    expect(view.queryByText("동네를 선택해주세요")).not.toBeNull();
  },
  "clear-button": async (view) => {
    expect(view.queryByText("판교동")).not.toBeNull();
    await expectRenderSnapshot(
      () => fireEvent.tap(getByLabel(view, "동네 선택. 현재 동네는 판교동입니다.")),
      "change value",
    );
    expect(view.queryByText("정자동")).not.toBeNull();
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "지우기")), "clear value");
    expect(view.queryByText("동네를 선택해주세요")).not.toBeNull();
  },
  disabled: async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "값 선택")), "tap disabled");
  },
  "read-only": async (view) => {
    await expectRenderSnapshot(
      () => fireEvent.tap(getByLabel(view, "현재 값: 플레이스홀더")),
      "tap read-only",
    );
  },
  "value-placeholder": async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "값 설정")), "set value");
    expect(view.queryByText("값 설정됨")).not.toBeNull();
    await expectRenderSnapshot(
      () => fireEvent.tap(getByLabel(view, "값 지우기. 현재: 값 설정됨")),
      "clear value",
    );
    expect(view.queryByText("탭하여 값 설정")).not.toBeNull();
  },
});
