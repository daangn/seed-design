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

beforeEach(() => {
  // ReactLynx Testing Library의 NodesRef.invoke는 미구현이라 throw하므로 no-op으로 둔다.
  const nodesRefPrototype = Object.getPrototypeOf(
    (
      lynx.createSelectorQuery() as unknown as { selectUniqueID(id: number): object }
    ).selectUniqueID(0),
  );
  rs.spyOn(nodesRefPrototype, "invoke").mockImplementation(() => ({ exec: () => {} }));
});

afterEach(() => {
  rs.restoreAllMocks();
});

function selectedTriggerText(view: ScenarioView) {
  return view.container.querySelector('[accessibility-value="selected"]')?.textContent;
}

describeScenarios("tabs", import.meta.glob("../src/tabs/*.tsx", { eager: true }), {
  preview: async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "라벨2")), "select tab 2");
    expect(selectedTriggerText(view)).toBe("라벨2");

    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "라벨3")), "select tab 3");
    expect(selectedTriggerText(view)).toBe("라벨3");
  },
  "size-small": mountOnly,
  "size-medium": mountOnly,
  "layout-fill": mountOnly,
  "layout-hug": mountOnly,
  notification: async (view) => {
    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "라벨2")),
      "select notified tab 2",
    );
    expect(selectedTriggerText(view)).toBe("라벨2");
  },
  disabled: async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "라벨2")), "tap disabled tab 2");
    expect(selectedTriggerText(view)).toBe("라벨1");

    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "라벨3")), "select tab 3");
    expect(selectedTriggerText(view)).toBe("라벨3");
  },
  "dynamic-height": async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "라벨2")), "select tab 2");
    expect(selectedTriggerText(view)).toBe("라벨2");

    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "라벨3")), "select tab 3");
    expect(selectedTriggerText(view)).toBe("라벨3");
  },
  standalone: async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "라벨2")), "select tab 2");
    expect(view.queryByText("Content 2")).not.toBeNull();
  },
  "sticky-list": async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "라벨2")), "select tab 2");
    expect(selectedTriggerText(view)).toBe("라벨2");
  },
  swipeable: async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "라벨3")), "select tab 3");
    expect(selectedTriggerText(view)).toBe("라벨3");

    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "라벨1")), "select tab 1");
    expect(selectedTriggerText(view)).toBe("라벨1");
  },
  "scroll-top": async (view) => {
    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "라벨1")),
      "tap active tab 1 to scroll top",
    );
    expect(selectedTriggerText(view)).toBe("라벨1");

    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "라벨2")), "select tab 2");
    expect(selectedTriggerText(view)).toBe("라벨2");

    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "라벨2")),
      "tap active tab 2 to scroll top",
    );
    expect(selectedTriggerText(view)).toBe("라벨2");
  },
  "tone-transparent": mountOnly,
  "extend-safe-area": async (view) => {
    await expectRenderSnapshot(
      () => fireEvent.tap(getByLabel(view, "안전 영역까지 확장")),
      "enable extendSafeAreaX",
    );
    expect(view.queryByText("확장 후 (TO BE) · extendSafeAreaX=true")).not.toBeNull();

    await expectRenderSnapshot(
      () => fireEvent.tap(getByLabel(view, "탭 너비 균등하게")),
      "enable fill triggerLayout",
    );

    await expectRenderSnapshot(
      () => fireEvent.tap(getByLabel(view, "선택한 탭 중앙 정렬")),
      "enable center scrollAlign",
    );

    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "중고거래")), "select tab");
    expect(selectedTriggerText(view)).toBe("중고거래");
  },
});
