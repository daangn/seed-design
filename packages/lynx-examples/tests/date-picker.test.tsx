import { createEvent, fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect, rs } from "@rstest/core";

import { describeScenarios, getByLabel, getByText, type ScenarioView } from "./scenarios";

function tap(target: Element, hint: string) {
  return expectRenderSnapshot(() => fireEvent.tap(target), hint);
}

/** 접근성 이름이 `date`(예: "2026년 7월 15일 수요일")로 시작하는 날짜 셀. 오늘·선택 상태 문구가 뒤에 붙는다. */
function cells(view: ScenarioView, date: string) {
  return Array.from(
    view.container.querySelectorAll<HTMLElement>(`[accessibility-label^="${date}"]`),
  );
}

function cell(view: ScenarioView, date: string, index = 0) {
  const element = cells(view, date)[index];
  if (element === undefined) throw new Error(`Missing date cell "${date}"`);
  return element;
}

/**
 * Time Picker 휠의 항목을 탭해 고릅니다(`time-picker.test.tsx`와 같은 방식).
 * 가짜 시계와 프레임은 이 동작 동안만 씁니다. 다른 시나리오의 날짜 계산에 영향을 주지 않게 합니다.
 */
function tapWheelItem(column: Element, index: number) {
  let now = 0;
  const frames = new Map<number, () => void>();
  let nextFrame = 1;
  const mainThread = lynxTestingEnv.mainThread.globalThis as Record<string, unknown>;
  const original = {
    requestAnimationFrame: mainThread["requestAnimationFrame"],
    cancelAnimationFrame: mainThread["cancelAnimationFrame"],
  };
  const advance = (ms: number) => {
    now += ms;
    rs.setSystemTime(now);
  };
  const touchColumn = (name: "touchstart" | "touchend", y: number) => {
    const payload = { eventType: "catchEvent", eventName: name, detail: { x: 100, y } };
    const event = createEvent(`catchEvent:${name}`, column, payload);
    Object.assign(event, payload);
    fireEvent(column, event);
  };

  rs.useFakeTimers({ toFake: ["Date"] });
  rs.setSystemTime(now);
  mainThread["requestAnimationFrame"] = (callback: () => void) => {
    const frame = nextFrame++;
    frames.set(frame, callback);
    return frame;
  };
  mainThread["cancelAnimationFrame"] = (frame: number) => frames.delete(frame);
  try {
    const mover = column.querySelector(".seed-wheel-picker__track")!
      .firstElementChild as HTMLElement;
    const item = mover.children[index] as HTMLElement;
    const payload = { eventType: "bindEvent", eventName: "touchstart", detail: { x: 100, y: 300 } };
    const event = createEvent("bindEvent:touchstart", item, payload);
    Object.assign(event, payload);
    fireEvent(item, event);
    touchColumn("touchstart", 300);
    advance(30);
    touchColumn("touchend", 300);

    let count = 0;
    for (const [frame, callback] of frames) {
      if (++count > 1000) throw new Error("TimePicker did not settle.");
      advance(16);
      frames.delete(frame);
      lynxTestingEnv.switchToMainThread();
      callback();
      lynxTestingEnv.switchToBackgroundThread();
    }
  } finally {
    mainThread["requestAnimationFrame"] = original.requestAnimationFrame;
    mainThread["cancelAnimationFrame"] = original.cancelAnimationFrame;
    rs.useRealTimers();
  }
}

describeScenarios("date-picker", import.meta.glob("../src/date-picker/*.tsx", { eager: true }), {
  preview: async (view) => {
    await tap(cell(view, "2026년 7월 15일 수요일"), "select date");
    expect(cell(view, "2026년 7월 15일 수요일").getAttribute("accessibility-traits")).toBe(
      "selected",
    );

    await tap(getByLabel(view, "다음 달"), "next month");
    expect(getByLabel(view, "2026년 8월")).toBeTruthy();

    await tap(getByLabel(view, "2026년 8월"), "open wheel");
    expect(getByLabel(view, "2026년 8월").getAttribute("accessibility-value")).toBe("expanded");

    await tap(getByLabel(view, "2026년 8월"), "close wheel");
    expect(getByLabel(view, "2026년 8월").getAttribute("accessibility-value")).toBe("collapsed");
  },
  "visible-ranges": async (view) => {
    await tap(getByText(view, "한 주"), "week layout");
    expect(view.container.querySelectorAll(".seed-date-picker-cell__root")).toHaveLength(7);

    await tap(getByLabel(view, "다음 주"), "next week");
    expect(cells(view, "2026년 8월 2일 일요일")).toHaveLength(1);

    await tap(getByText(view, "두 주"), "two weeks layout");
    expect(view.container.querySelectorAll(".seed-date-picker-cell__root")).toHaveLength(14);
  },
  "selection-modes": async (view) => {
    await tap(cell(view, "2026년 7월 20일 월요일", 0), "select single");
    expect(cell(view, "2026년 7월 20일 월요일", 0).getAttribute("accessibility-traits")).toBe(
      "selected",
    );

    await tap(cell(view, "2026년 7월 20일 월요일", 1), "start range");
    expect(cell(view, "2026년 7월 10일 금요일", 1).getAttribute("accessibility-traits")).toBe(
      "button",
    );

    await tap(cell(view, "2026년 7월 20일 월요일", 2), "add multiple");
    expect(cell(view, "2026년 7월 20일 월요일", 2).getAttribute("accessibility-traits")).toBe(
      "selected",
    );
  },
  reservation: async (view) => {
    await tap(cell(view, "2026년 7월 14일 화요일"), "select check-out");
    expect(view.container.textContent).toContain("체크아웃 2026-07-14");

    await tap(cell(view, "2026년 7월 20일 월요일"), "start new range");
    expect(view.container.textContent).toContain("체크인 2026-07-20 · 체크아웃을 선택하세요");

    await tap(cell(view, "2026년 7월 26일 일요일"), "tap range across booked date");
    expect(view.container.textContent).toContain("체크아웃을 선택하세요");
  },
  "read-only-range-start": async (view) => {
    await tap(cell(view, "2026년 8월 20일 목요일"), "change end");
    expect(view.container.textContent).toContain("광고 기간 2026.8.7 ~ 2026.8.20");

    await tap(cell(view, "2026년 8월 7일 금요일"), "tap read-only start");
    expect(view.container.textContent).toContain("광고 기간 2026.8.7 ~ 2026.8.20");
  },
  "custom-cell": async (view) => {
    await tap(cell(view, "2026년 7월 11일 토요일"), "select priced date");
    expect(cell(view, "2026년 7월 11일 토요일").getAttribute("accessibility-traits")).toBe(
      "selected",
    );

    await tap(cell(view, "2026년 7월 13일 월요일"), "tap unavailable date");
    expect(cell(view, "2026년 7월 13일 월요일").getAttribute("accessibility-traits")).toBe(
      "disabled",
    );
  },
  "date-and-time": async (view) => {
    await tap(cell(view, "2026년 7월 15일 수요일"), "select date");
    expect(view.container.textContent).toContain("2026.7.15. 14:30");

    await expectRenderSnapshot(() => tapWheelItem(getByLabel(view, "오전/오후"), 0), "select am");
    expect(view.container.textContent).toContain("2026.7.15. 02:30");
  },
  "navigation-actions": async (view) => {
    expect(getByLabel(view, "2026년 5월")).toBeTruthy();

    await tap(getByText(view, "오늘로 이동"), "navigate to today");
    expect(getByLabel(view, "2026년 7월")).toBeTruthy();
  },
});
