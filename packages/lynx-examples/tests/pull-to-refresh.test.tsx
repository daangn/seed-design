import { createEvent, fireEvent } from "@lynx-js/react/testing-library";
import { runWorkletCtx, type Worklet } from "@lynx-js/react/worklet-runtime/bindings";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { afterEach, beforeEach, expect, rs } from "@rstest/core";

import { describeScenarios, getByLabel, getByText, type ScenarioView } from "./scenarios";

interface GestureElement extends HTMLElement {
  gesture?: { config: { callbacks: { name: string; callback: Worklet }[] } };
}

function findPtrContent(view: ScenarioView): GestureElement {
  const candidates = [...view.container.querySelectorAll<GestureElement>("scroll-view, list")];
  const el = candidates.find((node) => node.gesture?.config?.callbacks);
  if (!el) throw new Error("Missing PullToRefresh gesture content element");
  return el;
}

function triggerPull(content: GestureElement, distance: number) {
  const callbacks = new Map(
    content.gesture!.config.callbacks.map(({ name, callback }) => [name, callback]),
  );
  const consume = rs.fn();
  const run = (name: string, y: number) => {
    const callback = callbacks.get(name);
    if (!callback) throw new Error(`Missing gesture callback ${name}`);
    lynxTestingEnv.switchToMainThread();
    try {
      runWorkletCtx(callback, [
        { params: { clientY: y, clientX: 100 }, currentTarget: { element: null } },
        { __ConsumeGesture: consume },
      ]);
    } finally {
      lynxTestingEnv.switchToBackgroundThread();
    }
  };
  run("onBegin", 100);
  run("onUpdate", 110);
  run("onUpdate", 100 + distance);
  run("onEnd", 100 + distance);
}

function fireTouch(element: Element, name: "touchstart" | "touchend", eventType = "bindEvent") {
  const payload = { eventType, eventName: name };
  const event = createEvent(`${eventType}:${name}`, element, payload);
  Object.assign(event, payload);
  fireEvent(element, event);
}

function statusText(view: ScenarioView) {
  return view.container.querySelector(".ptr-preview__status")?.textContent ?? "";
}

beforeEach(() => {
  rs.useFakeTimers({ toFake: ["setTimeout", "Date"] });
  rs.setSystemTime(0);
  const mt = lynxTestingEnv.mainThread.globalThis as Record<string, unknown>;
  mt.__InvokeUIMethod = (
    _element: unknown,
    _method: string,
    _params: Record<string, unknown>,
    callback: (result: { code: number; data: null }) => void,
  ) => callback({ code: 0, data: null });
});

afterEach(() => {
  rs.useRealTimers();
});

async function pullAndRefresh(view: ScenarioView) {
  const content = findPtrContent(view);
  await expectRenderSnapshot(() => triggerPull(content, 200), "pull to refresh");
  expect(statusText(view)).toContain("refresh 횟수: 1");
  await expectRenderSnapshot(() => rs.advanceTimersByTimeAsync(1000), "complete refresh");
  expect(statusText(view)).toContain("refresh 완료");
}

describeScenarios(
  "pull-to-refresh",
  import.meta.glob("../src/pull-to-refresh/*.tsx", { eager: true }),
  {
    preview: (view) => pullAndRefresh(view),
    list: (view) => pullAndRefresh(view),
    disabled: async (view) => {
      const toggle = getByLabel(view, "Disabled");
      await expectRenderSnapshot(() => fireEvent.tap(toggle), "disable pull-to-refresh");
      expect(statusText(view)).toContain("disabled: true");

      const content = findPtrContent(view);
      await expectRenderSnapshot(() => triggerPull(content, 200), "pull while disabled");
      expect(statusText(view)).toContain("refresh 횟수: 0");

      await expectRenderSnapshot(() => fireEvent.tap(toggle), "enable pull-to-refresh");
      expect(statusText(view)).toContain("disabled: false");
      await pullAndRefresh(view);
    },
    "prevent-pull": async (view) => {
      const root = view.container.querySelector(".ptr-preview__frame");
      const protectedRegion = view.container.querySelector(".ptr-preview__protected");
      if (!root || !protectedRegion) throw new Error("Missing pull-to-refresh elements");
      const content = findPtrContent(view);
      await expectRenderSnapshot(() => {
        fireTouch(root, "touchstart", "capture-bind");
        fireTouch(protectedRegion, "touchstart");
        triggerPull(content, 200);
      }, "pull inside protected region");
      expect(statusText(view)).toContain("refresh 횟수: 0");

      await expectRenderSnapshot(() => {
        fireTouch(root, "touchstart", "capture-bind");
        triggerPull(content, 200);
      }, "pull inside pullable region");
      expect(statusText(view)).toContain("refresh 횟수: 1");
      await expectRenderSnapshot(() => rs.advanceTimersByTimeAsync(1000), "complete refresh");
      expect(statusText(view)).toContain("refresh 완료");
    },
    tabs: async (view) => {
      await pullAndRefresh(view);
      await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "Tab 2")), "switch to tab 2");
      await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "Tab 1")), "switch to tab 1");
    },
  },
);
