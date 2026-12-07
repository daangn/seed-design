import { createEvent, fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, beforeEach, expect, rs } from "@rstest/core";

import { describeScenarios, getByLabel, getByText } from "./scenarios";

let now = 0;
let frames = new Map<number, () => void>();

beforeEach(() => {
  now = 0;
  frames = new Map();
  rs.useFakeTimers({ toFake: ["Date"] });
  rs.setSystemTime(now);
  let nextFrame = 1;
  const mainThread = lynxTestingEnv.mainThread.globalThis as Record<string, unknown>;
  mainThread["requestAnimationFrame"] = (callback: () => void) => {
    const frame = nextFrame++;
    frames.set(frame, callback);
    return frame;
  };
  mainThread["cancelAnimationFrame"] = (frame: number) => frames.delete(frame);
});

afterEach(() => {
  rs.useRealTimers();
});

function advance(ms: number) {
  now += ms;
  rs.setSystemTime(now);
}

function runFrames() {
  let count = 0;
  for (const [frame, callback] of frames) {
    if (++count > 1000) throw new Error("TimePicker did not settle.");
    advance(16);
    frames.delete(frame);
    lynxTestingEnv.switchToMainThread();
    callback();
    lynxTestingEnv.switchToBackgroundThread();
  }
}

function touchColumn(column: Element, name: "touchstart" | "touchmove" | "touchend", y: number) {
  const payload = { eventType: "catchEvent", eventName: name, detail: { x: 100, y } };
  const event = createEvent(`catchEvent:${name}`, column, payload);
  Object.assign(event, payload);
  fireEvent(column, event);
}

function tapItem(column: Element, index: number) {
  const mover = column.querySelector(".seed-wheel-picker__track")!.firstElementChild as HTMLElement;
  const item = mover.children[index] as HTMLElement;
  const payload = { eventType: "bindEvent", eventName: "touchstart", detail: { x: 100, y: 300 } };
  const event = createEvent("bindEvent:touchstart", item, payload);
  Object.assign(event, payload);
  fireEvent(item, event);
  touchColumn(column, "touchstart", 300);
  advance(30);
  touchColumn(column, "touchend", 300);
  runFrames();
}

function dragColumn(column: Element, startY: number, moveYs: number[]) {
  touchColumn(column, "touchstart", startY);
  for (const y of moveYs) {
    advance(16);
    touchColumn(column, "touchmove", y);
  }
  advance(200);
  touchColumn(column, "touchend", moveYs.at(-1) ?? startY);
  runFrames();
}

describeScenarios("time-picker", import.meta.glob("../src/time-picker/*.tsx", { eager: true }), {
  preview: async (view) => {
    const period = getByLabel(view, "오전/오후");
    const hour = getByLabel(view, "시");
    const minute = getByLabel(view, "분");

    await expectRenderSnapshot(() => tapItem(period, 1), "select pm");
    expect(period.getAttribute("accessibility-value")).toBe("오후");

    await expectRenderSnapshot(() => dragColumn(hour, 300, [280, 250]), "drag hour");
    expect(hour.getAttribute("accessibility-value")).not.toBe("10");

    await expectRenderSnapshot(() => dragColumn(minute, 300, [280, 250]), "drag minute");
    expect(minute.getAttribute("accessibility-value")).not.toBe("30");
  },
  "bottom-sheet": async (view) => {
    await expectRenderSnapshot(
      () => fireEvent.tap(getByLabel(view, "영업 시작 시간, 오전 10:30")),
      "open sheet",
    );
    const period = getByLabel(view, "오전/오후");

    await expectRenderSnapshot(() => tapItem(period, 1), "select pm");
    expect(period.getAttribute("accessibility-value")).toBe("오후");

    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "완료")), "confirm");
    expect(view.container.textContent).toContain("오후 10:30");
  },
  controlled: async (view) => {
    const period = getByLabel(view, "오전/오후");

    await expectRenderSnapshot(() => tapItem(period, 1), "select pm");
    expect(view.container.textContent).toContain("22:30");
  },
  "date-value": async (view) => {
    const period = getByLabel(view, "오전/오후");

    await expectRenderSnapshot(() => tapItem(period, 0), "select am");
    expect(view.container.textContent).toContain("2026. 7. 28. 오전 1:30:00");
  },
  disabled: async (view) => {
    const period = getByLabel(view, "오전/오후");

    await expectRenderSnapshot(() => tapItem(period, 1), "tap disabled period");
    expect(period.getAttribute("accessibility-value")).toBe("오전");
  },
  inline: async (view) => {
    const period = getByLabel(view, "영업 시작 시간, 오전/오후");

    await expectRenderSnapshot(() => tapItem(period, 1), "select pm");
    expect(view.container.textContent).toContain("현재 설정: 오전 10:30");

    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "완료")), "save");
    expect(view.container.textContent).toContain("현재 설정: 오후 10:30");
  },
  localization: async (view) => {
    const period = getByLabel(view, "AM/PM");

    await expectRenderSnapshot(() => tapItem(period, 0), "select am");
    expect(period.getAttribute("accessibility-value")).toBe("AM");
  },
  "minute-step": async (view) => {
    const minute = getByLabel(view, "분");
    const initial = minute.getAttribute("accessibility-value");

    await expectRenderSnapshot(() => dragColumn(minute, 300, [280, 250]), "drag minute");
    expect(minute.getAttribute("accessibility-value")).not.toBe(initial);
  },
});
