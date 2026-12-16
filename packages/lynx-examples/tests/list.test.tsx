import { createEvent, fireEvent } from "@lynx-js/react/testing-library";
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

function statusText(view: ScenarioView) {
  return view.container.querySelector(".list-preview__status")?.textContent;
}

describeScenarios("list", import.meta.glob("../src/list/*.tsx", { eager: true }), {
  preview: mountOnly,
  header: mountOnly,
  affixes: async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "토글 버튼")), "toggle on");
    expect(view.queryByText("선택됨")).not.toBeNull();
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "선택됨")), "toggle off");
    expect(view.queryByText("토글 버튼")).not.toBeNull();
  },
  "bottom-sheet": async (view) => {
    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "BottomSheet 열기")),
      "open sheet",
    );
    expect(view.queryByText("교통수단")).not.toBeNull();

    const checkedCount = () =>
      view.container.querySelectorAll('.seed-checkmark__root[class*="checked_true"]').length;
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "버스")), "check 버스");
    expect(checkedCount()).toBe(1);
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "지하철")), "check 지하철");
    expect(checkedCount()).toBe(2);
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "초기화")), "reset selection");
    expect(checkedCount()).toBe(0);
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "택시")), "check 택시");
    expect(checkedCount()).toBe(1);
    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "경로 찾기")),
      "submit and close",
    );
  },
  check: async (view) => {
    await expectRenderSnapshot(
      () => fireEvent.tap(getByLabel(view, "알림 수신 동의")),
      "uncheck 알림 수신 동의",
    );
    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "마케팅 정보 수신 동의")),
      "uncheck 마케팅 정보 수신 동의",
    );
    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "Ghost Variant")),
      "check Ghost Variant",
    );
  },
  "long-press": async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "첫 번째 항목")), "tap item");
    expect(statusText(view)).toBe("첫 번째 항목 탭함");
  },
  clickable: async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "편집")), "tap 편집");
    expect(statusText(view)).toBe("편집 클릭됨");

    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "모아보기")), "tap 모아보기");
    expect(view.queryByText("모아보는 중")).not.toBeNull();

    await expectRenderSnapshot(
      () =>
        fireEvent.tap(getByText(view, "리스트 항목 전체와 우측의 토글 액션을 각각 탭할 수 있어요")),
      "tap list button item",
    );
    expect(statusText(view)).toBe("리스트 아이템 클릭됨");

    const customButton = view.container.querySelector(".list-preview__custom-button");
    if (!customButton) throw new Error("Missing .list-preview__custom-button");
    await expectRenderSnapshot(() => {
      const payload = { eventType: "catchEvent", eventName: "tap" };
      const event = createEvent("catchEvent:tap", customButton, payload);
      Object.assign(event, payload);
      fireEvent(customButton, event);
    }, "tap 커스텀 버튼");
    expect(statusText(view)).toBe("커스텀 버튼 클릭됨");

    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "URL 복사")), "tap URL 복사");
    expect(view.queryByText("복사됨")).not.toBeNull();

    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "링크 이동도 ListButtonItem으로 처리해요.")),
      "tap link item",
    );
    expect(statusText(view)).toBe("링크 이동 요청됨");
  },
  disabled: async (view) => {
    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "활성화된 ListCheckItem")),
      "toggle enabled check item",
    );
    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "비활성화된 ListButtonItem")),
      "tap disabled button item",
    );
    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "비활성화된 ListCheckItem")),
      "tap disabled check item",
    );
    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "비활성화된 ListRadioItem")),
      "tap disabled radio item",
    );
  },
  highlighted: async (view) => {
    const toggle = view.container.querySelector('[class*="seed-switch__root"]');
    if (!toggle) throw new Error("Missing Switch root");
    await expectRenderSnapshot(() => fireEvent.tap(toggle), "highlight off");
    await expectRenderSnapshot(() => fireEvent.tap(toggle), "highlight on");
  },
  radio: async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "옵션 2")), "select 옵션 2");
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "옵션 3")), "select 옵션 3");
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "옵션 1")), "select 옵션 1");
  },
  switch: async (view) => {
    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "삭제하기 전에 확인")),
      "toggle 삭제하기 전에 확인 on",
    );
    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "메시지 요약")),
      "toggle 메시지 요약 off",
    );
  },
});
