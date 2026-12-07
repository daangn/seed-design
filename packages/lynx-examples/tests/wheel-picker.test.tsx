import { createEvent, fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, beforeEach, expect, rs } from "@rstest/core";

import { describeScenarios, getByLabel } from "./scenarios";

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
    if (++count > 1000) throw new Error("WheelPicker did not settle.");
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

describeScenarios("wheel-picker", import.meta.glob("../src/wheel-picker/*.tsx", { eager: true }), {
  preview: async (view) => {
    const building = getByLabel(view, "동");
    const unit = getByLabel(view, "호수");

    await expectRenderSnapshot(() => tapItem(building, 3), "select building");
    expect(view.container.textContent).toContain("104동 1202호");

    await expectRenderSnapshot(() => dragColumn(unit, 300, [280, 250]), "drag unit");
    expect(unit.getAttribute("accessibility-value")).not.toBe("1202호");
  },
  "package-api": async (view) => {
    const column = getByLabel(view, "글자 크기");

    await expectRenderSnapshot(() => tapItem(column, 2), "select large");
    expect(view.container.textContent).toContain("선택값: 크게");
  },
  "react-element-label": async (view) => {
    const column = getByLabel(view, "색상");

    await expectRenderSnapshot(() => tapItem(column, 1), "select blue");
    expect(view.container.textContent).toContain("선택값: blue");
  },
  states: async (view) => {
    const column = getByLabel(view, "중요도");

    await expectRenderSnapshot(() => tapItem(column, 2), "tap disabled item");
    expect(column.getAttribute("accessibility-value")).toBe("보통");
  },
});
