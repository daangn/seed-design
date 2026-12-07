import { createEvent, fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, beforeEach, expect, rs } from "@rstest/core";

import { describeScenarios, getByLabel, type ScenarioView } from "./scenarios";

let now = 0;
let frames = new Map<number, () => void>();

function advance(ms: number) {
  now += ms;
  rs.setSystemTime(now);
}

function runMainThreadFrames(limit = 200) {
  let count = 0;
  for (const [frame, callback] of frames) {
    if (count >= limit) throw new Error("LoopScroll main-thread animation did not settle.");
    count += 1;
    advance(16);
    frames.delete(frame);
    lynxTestingEnv.switchToMainThread();
    try {
      callback();
    } finally {
      lynxTestingEnv.switchToBackgroundThread();
    }
  }
}

function touch(
  target: Element,
  name: "touchstart" | "touchmove" | "touchend",
  x: number,
  y: number,
) {
  const payload = { eventType: "catchEvent", eventName: name, detail: { x, y } };
  const event = createEvent(`catchEvent:${name}`, target, payload);
  Object.assign(event, payload);
  fireEvent(target, event);
}

function dragWheel(target: Element, distance: number) {
  touch(target, "touchstart", 100, 400);
  advance(100);
  touch(target, "touchmove", 100, 400 - distance / 2);
  advance(100);
  touch(target, "touchmove", 100, 400 - distance);
  advance(300);
  touch(target, "touchend", 100, 400 - distance);
  runMainThreadFrames();
}

function byId(view: ScenarioView, id: string) {
  const el = view.container.querySelector(`#${id}`);
  if (!el) throw new Error(`Missing #${id}`);
  return el;
}

beforeEach(() => {
  now = 0;
  frames = new Map();
  let nextFrame = 1;
  rs.useFakeTimers({ toFake: ["Date"] });
  rs.setSystemTime(now);
  const mainThread = lynxTestingEnv.mainThread.globalThis as Record<string, unknown>;
  mainThread.requestAnimationFrame = (callback: () => void) => {
    const id = nextFrame++;
    frames.set(id, callback);
    return id;
  };
  mainThread.cancelAnimationFrame = (id: number) => {
    frames.delete(id);
  };
});

afterEach(() => {
  rs.useRealTimers();
});

describeScenarios("loop-scroll", import.meta.glob("../src/loop-scroll/*.tsx", { eager: true }), {
  standalone: async (view) => {
    await expectRenderSnapshot(() => {
      fireEvent.tap(getByLabel(view, "5개월 뒤로 이동"));
    }, "advance index + 5");
    await expectRenderSnapshot(() => runMainThreadFrames(), "settle smooth advance");
    expect(byId(view, "loop-scroll-status").textContent).toContain("index=5");

    await expectRenderSnapshot(
      () => dragWheel(byId(view, "loop-scroll-wheel"), 44),
      "drag wheel 1 step",
    );
    expect(byId(view, "loop-scroll-status").textContent).toContain("changes=1");
  },
  "in-bottom-sheet": async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "시트 열기")), "open sheet");
    expect(byId(view, "loop-scroll-sheet-status").textContent).toContain("open=true");

    await expectRenderSnapshot(
      () => dragWheel(byId(view, "loop-scroll-sheet-wheel"), 44),
      "drag wheel in sheet",
    );
    expect(byId(view, "loop-scroll-sheet-status").textContent).toContain("index=1");
  },
  "in-scroll-view": async (view) => {
    await expectRenderSnapshot(
      () => dragWheel(byId(view, "loop-scroll-nested-wheel"), 44),
      "drag wheel while enabled",
    );
    expect(byId(view, "loop-scroll-outer-status").textContent).toContain("index=1");

    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "휠 끄기")), "disable wheel");
    expect(byId(view, "loop-scroll-outer-status").textContent).toContain("disabled=true");

    await expectRenderSnapshot(
      () => dragWheel(byId(view, "loop-scroll-nested-wheel"), 44),
      "drag disabled wheel",
    );
    expect(byId(view, "loop-scroll-outer-status").textContent).toContain("index=1");

    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "휠 켜기")), "enable wheel");
    expect(byId(view, "loop-scroll-outer-status").textContent).toContain("disabled=false");

    const outerScroll = byId(view, "loop-scroll-outer-scroll");
    await expectRenderSnapshot(() => {
      const payload = { detail: { scrollTop: 120 } };
      const event = createEvent("bindEvent:scroll", outerScroll, payload);
      Object.assign(event, payload);
      outerScroll.dispatchEvent(event);
    }, "scroll outer view");
    expect(byId(view, "loop-scroll-outer-status").textContent).toContain("scrollTop=120");
  },
  "two-columns": async (view) => {
    await expectRenderSnapshot(
      () => dragWheel(byId(view, "loop-scroll-hour"), 44),
      "drag hour wheel",
    );
    expect(byId(view, "loop-scroll-two-columns-status").textContent).toBe("hour=10 minute=30");

    await expectRenderSnapshot(
      () => dragWheel(byId(view, "loop-scroll-minute"), 44),
      "drag minute wheel",
    );
    expect(byId(view, "loop-scroll-two-columns-status").textContent).toBe("hour=10 minute=31");
  },
  "three-columns": async (view) => {
    await expectRenderSnapshot(
      () => dragWheel(byId(view, "loop-scroll-month"), 44),
      "drag month to February",
    );
    expect(byId(view, "loop-scroll-three-columns-status").textContent).toContain("2월 28일");

    await expectRenderSnapshot(
      () => dragWheel(byId(view, "loop-scroll-year"), 44),
      "drag year wheel",
    );
    expect(byId(view, "loop-scroll-three-columns-status").textContent).toContain("2027년");

    await expectRenderSnapshot(
      () => dragWheel(byId(view, "loop-scroll-day"), 44),
      "drag day wheel",
    );
    expect(byId(view, "loop-scroll-three-columns-status").textContent).toContain("1일");
  },
});
