import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, beforeEach, expect, rs } from "@rstest/core";

import { describeScenarios, getByLabel, getByText, type ScenarioView } from "./scenarios";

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

function openContents(view: ScenarioView) {
  return view.container.querySelectorAll(".seed-menu-sheet__content").length;
}

function getContent(view: ScenarioView) {
  const content = view.container.querySelector(".seed-menu-sheet__content");
  if (content === null) throw new Error("Missing .seed-menu-sheet__content");
  return content;
}

function getBackdrop(view: ScenarioView) {
  const backdrop = view.container.querySelector(".seed-menu-sheet__backdrop");
  if (backdrop === null) throw new Error("Missing .seed-menu-sheet__backdrop");
  return backdrop;
}

function tap(target: Element, hint: string) {
  return expectRenderSnapshot(() => fireEvent.tap(target), hint);
}

/** `SheetBackdrop`은 진입이 끝나 `Entered`가 된 뒤에만 탭을 받는다. 테스트 환경은 `layoutchange`를 보내지 않아 fit 크기를 알린다. */
function measureSheetLayout(view: ScenarioView) {
  return expectRenderSnapshot(() => {
    const inner = getContent(view).firstElementChild;
    if (inner === null) throw new Error("Missing inner sheet content");
    fireEvent.layoutchange(inner, { detail: { width: 375, height: 300 } });
  }, "layout");
}

async function openAndCloseByBackdrop(view: ScenarioView, trigger = "메뉴 열기") {
  await tap(getByText(view, trigger), `open ${trigger}`);
  expect(openContents(view)).toBe(1);
  await measureSheetLayout(view);
  await tap(getBackdrop(view), `close ${trigger}`);
  expect(openContents(view)).toBe(0);
}

describeScenarios("menu-sheet", import.meta.glob("../src/menu-sheet/*.tsx", { eager: true }), {
  preview: async (view) => {
    await tap(getByText(view, "메뉴 열기"), "open");
    expect(openContents(view)).toBe(1);
    expect(view.container.textContent).toContain("열림: true");
    await measureSheetLayout(view);
    await tap(getBackdrop(view), "close");
    expect(openContents(view)).toBe(0);
    expect(view.container.textContent).toContain("열림: false");
  },
  controlled: async (view) => {
    await tap(getByText(view, "상태로 열기"), "open by state");
    expect(openContents(view)).toBe(1);
    expect(view.container.textContent).toContain("열림 상태: true");
    await measureSheetLayout(view);
    await tap(getBackdrop(view), "close after state open");
    expect(openContents(view)).toBe(0);
    expect(view.container.textContent).toContain("열림 상태: false");
    await tap(getByText(view, "메뉴 열기"), "open by trigger");
    expect(openContents(view)).toBe(1);
    await measureSheetLayout(view);
    await tap(getBackdrop(view), "close after trigger open");
    expect(openContents(view)).toBe(0);
  },
  "open-change-reason": async (view) => {
    await tap(getByText(view, "메뉴 열기"), "open by trigger");
    expect(openContents(view)).toBe(1);
    expect(view.container.textContent).toContain("마지막 열림 이유: trigger");
    await tap(getByLabel(view, "닫기"), "close by closeButton");
    expect(openContents(view)).toBe(0);
    expect(view.container.textContent).toContain("마지막 닫힘 이유: closeButton");
    await tap(getByText(view, "메뉴 열기"), "reopen by trigger");
    expect(openContents(view)).toBe(1);
    await measureSheetLayout(view);
    await tap(getBackdrop(view), "close by backdrop");
    expect(openContents(view)).toBe(0);
    expect(view.container.textContent).toContain("마지막 닫힘 이유: interactOutside");
  },
  "with-close-button": async (view) => {
    await tap(getByText(view, "메뉴 열기"), "open");
    expect(openContents(view)).toBe(1);
    await tap(getByLabel(view, "닫기"), "close");
    expect(openContents(view)).toBe(0);
  },
  "skip-animation": (view) => openAndCloseByBackdrop(view, "즉시 메뉴 열기"),
  "long-content": (view) => openAndCloseByBackdrop(view),
  "overriding-label-align": (view) => openAndCloseByBackdrop(view),
  portalled: (view) => openAndCloseByBackdrop(view),
  "with-prefix-icon": (view) => openAndCloseByBackdrop(view),
  "with-title-and-description": (view) => openAndCloseByBackdrop(view),
  "with-title": (view) => openAndCloseByBackdrop(view),
  "without-prefix-icon": (view) => openAndCloseByBackdrop(view),
});
