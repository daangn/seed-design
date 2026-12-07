import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect, rs } from "@rstest/core";

import { describeScenarios, getByLabel, mountOnly, type ScenarioView } from "./scenarios";

/** 버튼을 눌렀다 뗀다. 측정 뒤 눌림 상태가 켜졌다 꺼졌는지 확인한다. */
async function press(view: ScenarioView, label: string) {
  const button = getByLabel(view, label);
  await expectRenderSnapshot(() => fireEvent.touchstart(button, {}), `press ${label}`);
  expect(button.className).toContain("pressed_true");
  await expectRenderSnapshot(() => fireEvent.touchend(button, {}), `release ${label}`);
  expect(button.className).not.toContain("pressed_true");
}

describeScenarios(
  "action-button",
  import.meta.glob("../src/action-button/*.tsx", { eager: true }),
  {
    preview: (view) => press(view, "라벨"),
    "brand-solid": mountOnly,
    "brand-outline": mountOnly,
    "critical-solid": mountOnly,
    "neutral-solid": mountOnly,
    "neutral-outline": mountOnly,
    "neutral-weak": mountOnly,
    bleed: mountOnly,
    ghost: (view) => press(view, "Default (fg.neutral)"),
    "prefix-icon": (view) => press(view, "라벨"),
    "suffix-icon": (view) => press(view, "라벨"),
    "icon-only": (view) => press(view, "추가"),
    disabled: async (view) => {
      const button = getByLabel(view, "라벨");
      await expectRenderSnapshot(() => {
        fireEvent.touchstart(button, {});
        fireEvent.touchend(button, {});
        fireEvent.tap(button);
      }, "tap disabled");
      expect(button.className).not.toContain("pressed_true");
    },
    loading: async (view) => {
      // 예제가 2초 뒤 loading을 끈다. timer를 직접 진행해 그 전이도 잰다.
      rs.useFakeTimers({ toFake: ["setTimeout"] });
      try {
        const button = getByLabel(view, "시간이 걸리는 액션");
        await expectRenderSnapshot(() => fireEvent.tap(button), "start loading");
        expect(button.className).toContain("loading_true");
        await expectRenderSnapshot(() => rs.advanceTimersByTimeAsync(2000), "finish loading");
        expect(button.className).not.toContain("loading_true");
      } finally {
        rs.useRealTimers();
      }
    },
  },
);
