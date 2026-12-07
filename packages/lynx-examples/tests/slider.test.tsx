import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { beforeEach, expect, rs } from "@rstest/core";

import { describeScenarios, getByText, type ScenarioView } from "./scenarios";

beforeEach(() => {
  const query = lynx.createSelectorQuery() as unknown as { selectUniqueID(id: number): object };
  const nodesRefPrototype = Object.getPrototypeOf(query.selectUniqueID(0));
  rs.spyOn(nodesRefPrototype, "invoke").mockImplementation((call: unknown) => {
    const { method, success } = call as { method?: string; success?: (res: unknown) => void };
    if (method === "boundingClientRect") {
      return {
        exec: () => {
          success?.({ left: 10, right: 110, width: 100, top: 0, bottom: 20, height: 20 });
        },
      };
    }
    return { exec: () => {} };
  });
});

function sliderRoots(view: ScenarioView) {
  return [...view.container.querySelectorAll(".seed-slider__root")];
}

function thumbValues(root: Element) {
  return [...root.querySelectorAll(".seed-slider__thumb")].map((thumb) =>
    thumb.getAttribute("accessibility-value"),
  );
}

async function dragSlider(root: Element, startX: number, moveX: number, prefix = "") {
  const label = (step: string) => (prefix ? `${prefix} ${step}` : step);
  await expectRenderSnapshot(
    () => fireEvent.touchstart(root, { eventType: "catchEvent", touches: [{ pageX: startX }] }),
    label("touchstart"),
  );
  await expectRenderSnapshot(
    () => fireEvent.touchmove(root, { eventType: "catchEvent", touches: [{ pageX: moveX }] }),
    label("touchmove"),
  );
  await expectRenderSnapshot(
    () => fireEvent.touchend(root, { eventType: "catchEvent", changedTouches: [{ pageX: moveX }] }),
    label("touchend"),
  );
}

describeScenarios("slider", import.meta.glob("../src/slider/*.tsx", { eager: true }), {
  preview: async (view) => {
    const [root] = sliderRoots(view);
    await dragSlider(root!, 60, 80);
    expect(thumbValues(root!)).toEqual(["minimum 0, maximum 100, current 70"]);
  },
  basic: async (view) => {
    const [first, second] = sliderRoots(view);
    await dragSlider(first!, 60, 80, "first");
    expect(thumbValues(first!)).toEqual(["minimum 0, maximum 10, current 7"]);

    await dragSlider(second!, 70, 90, "second");
    expect(thumbValues(second!)).toEqual(["minimum 0, maximum 1000, current 800"]);
  },
  controlled: async (view) => {
    const [root] = sliderRoots(view);
    await dragSlider(root!, 60, 80);
    expect(view.container.textContent).toContain("[70]");

    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "Set Min")), "set min");
    expect(view.container.textContent).toContain("[0]");

    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "Set Max")), "set max");
    expect(view.container.textContent).toContain("[100]");

    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "Reset")), "reset");
    expect(view.container.textContent).toContain("[50]");
  },
  disabled: async (view) => {
    const [single, range] = sliderRoots(view);
    await dragSlider(single!, 60, 80, "single");
    expect(thumbValues(single!)).toEqual(["minimum 0, maximum 100, current 50"]);

    await dragSlider(range!, 35, 50, "range");
    expect(thumbValues(range!)).toEqual([
      "minimum 0, maximum 100, current 25",
      "minimum 0, maximum 100, current 75",
    ]);
  },
  "allowed-values": async (view) => {
    const [root] = sliderRoots(view);
    await dragSlider(root!, 30, 80);
    expect(view.container.textContent).toContain("[2,19]");
  },
  "custom-value-indicator-label": async (view) => {
    const [root] = sliderRoots(view);
    await dragSlider(root!, 60, 80);
    expect(thumbValues(root!)).toEqual(["20,000", "700,000"]);
  },
  field: async (view) => {
    const [first, second] = sliderRoots(view);
    await dragSlider(first!, 60, 90, "first");
    expect(thumbValues(first!)).toEqual(["11"]);

    await dragSlider(second!, 60, 80, "second");
    expect(thumbValues(second!)).toEqual(["minimum 0, maximum 1000, current 700"]);
  },
  "get-aria-label": async (view) => {
    const [root] = sliderRoots(view);
    await dragSlider(root!, 40, 70);
    expect(view.container.textContent).toContain("values: [10,60]");
  },
  "get-aria-value-text": async (view) => {
    const [root] = sliderRoots(view);
    await dragSlider(root!, 60, 90);
    expect(view.container.textContent).toContain('["월요일","금요일"]');
  },
  "hide-range": async (view) => {
    const [single, range] = sliderRoots(view);
    await dragSlider(single!, 70, 90, "single");
    expect(thumbValues(single!)).toEqual(["minimum 0, maximum 100, current 80"]);

    await dragSlider(range!, 90, 70, "range");
    expect(thumbValues(range!)).toEqual([
      "minimum 0, maximum 100, current 20",
      "minimum 0, maximum 100, current 60",
    ]);
  },
  "hide-value-indicator": async (view) => {
    const [root] = sliderRoots(view);
    await dragSlider(root!, 60, 80);
    expect(thumbValues(root!)).toEqual(["minimum 0, maximum 100, current 70"]);
  },
  markers: async (view) => {
    const [temp, value] = sliderRoots(view);
    await dragSlider(temp!, 60, 85, "temp");
    expect(thumbValues(temp!)).toEqual(["75°C"]);

    await dragSlider(value!, 40, 70, "value");
    expect(thumbValues(value!)).toEqual(["minimum 0, maximum 100, current 60"]);
  },
  range: async (view) => {
    const [root] = sliderRoots(view);
    await dragSlider(root!, 30, 40, "min thumb");
    expect(thumbValues(root!)).toEqual([
      "minimum 0, maximum 100, current 30",
      "minimum 0, maximum 100, current 80",
    ]);

    await dragSlider(root!, 90, 70, "max thumb");
    expect(thumbValues(root!)).toEqual([
      "minimum 0, maximum 100, current 30",
      "minimum 0, maximum 100, current 60",
    ]);
  },
  "range-min-steps": async (view) => {
    const [root] = sliderRoots(view);
    await dragSlider(root!, 30, 60);
    expect(view.container.textContent).toContain("[50,80]");
  },
  rtl: async (view) => {
    const [temp, range] = sliderRoots(view);
    await dragSlider(temp!, 70, 40, "temp");
    expect(thumbValues(temp!)).toEqual(["70°C"]);

    await dragSlider(range!, 80, 90, "range");
    expect(thumbValues(range!)).toEqual([
      "minimum 0, maximum 100, current 20",
      "minimum 0, maximum 100, current 50",
    ]);
  },
  steps: async (view) => {
    const [root] = sliderRoots(view);
    await dragSlider(root!, 60, 83);
    expect(view.container.textContent).toContain("[70]");
  },
  "ticks-thick": async (view) => {
    const [root] = sliderRoots(view);
    await dragSlider(root!, 60, 80);
    expect(thumbValues(root!)).toEqual(["minimum 0, maximum 100, current 70"]);
  },
  "ticks-thin": async (view) => {
    const [root] = sliderRoots(view);
    await dragSlider(root!, 60, 80);
    expect(thumbValues(root!)).toEqual(["minimum 0, maximum 100, current 70"]);
  },
  "value-changes": async (view) => {
    const [root] = sliderRoots(view);
    await expectRenderSnapshot(
      () => fireEvent.touchstart(root!, { eventType: "catchEvent", touches: [{ pageX: 60 }] }),
      "touchstart",
    );
    expect(view.container.textContent).toContain("Current value: [50]");
    expect(view.container.textContent).toContain("Committed value: [20]");

    await expectRenderSnapshot(
      () => fireEvent.touchmove(root!, { eventType: "catchEvent", touches: [{ pageX: 80 }] }),
      "touchmove",
    );
    expect(view.container.textContent).toContain("Current value: [70]");
    expect(view.container.textContent).toContain("Committed value: [20]");

    await expectRenderSnapshot(
      () => fireEvent.touchend(root!, { eventType: "catchEvent", changedTouches: [{ pageX: 80 }] }),
      "touchend",
    );
    expect(view.container.textContent).toContain("Current value: [70]");
    expect(view.container.textContent).toContain("Committed value: [70]");
  },
  "value-indicator-trigger": async (view) => {
    const [autoSlider, activeSlider] = sliderRoots(view);
    await dragSlider(autoSlider!, 60, 80, "auto");
    expect(thumbValues(autoSlider!)).toEqual(["minimum 0, maximum 100, current 70"]);

    await dragSlider(activeSlider!, 60, 80, "active");
    expect(thumbValues(activeSlider!)).toEqual(["minimum 0, maximum 100, current 70"]);
  },
});
