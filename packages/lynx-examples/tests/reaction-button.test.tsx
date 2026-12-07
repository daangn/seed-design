import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect, rs } from "@rstest/core";

import { describeScenarios, mountOnly, type ScenarioView } from "./scenarios";

function getReactionButton(view: ScenarioView) {
  const element = view.container.querySelector('[class*="reaction-button"]');
  if (element === null) throw new Error("Missing ReactionButton");
  return element;
}

describeScenarios(
  "reaction-button",
  import.meta.glob("../src/reaction-button/*.tsx", { eager: true }),
  {
    preview: async (view) => {
      const button = getReactionButton(view);
      await expectRenderSnapshot(() => fireEvent.tap(button), "toggle on");
      expect(button.className).toContain("selected_true");

      await expectRenderSnapshot(() => fireEvent.tap(button), "toggle off");
      expect(button.className).not.toContain("selected_true");
    },
    small: mountOnly,
    xsmall: mountOnly,
    disabled: async (view) => {
      const button = getReactionButton(view);
      await expectRenderSnapshot(() => fireEvent.tap(button), "tap disabled");
      expect(button.className).not.toContain("selected_true");
    },
    loading: async (view) => {
      // 예제가 2초 뒤 loading을 끄고 pressed를 토글한다.
      rs.useFakeTimers({ toFake: ["setTimeout"] });
      try {
        const button = getReactionButton(view);
        await expectRenderSnapshot(() => fireEvent.tap(button), "start loading");
        expect(button.className).toContain("loading_true");

        await expectRenderSnapshot(() => rs.advanceTimersByTimeAsync(2000), "finish loading");
        expect(button.className).not.toContain("loading_true");
        expect(button.className).toContain("selected_true");
      } finally {
        rs.useRealTimers();
      }
    },
  },
);
