import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-vitest-config/renders";
import { afterEach, expect, vi } from "vitest";

import { describeScenarios, getByText, mountOnly, type ScenarioView } from "./scenarios";

afterEach(() => {
  vi.useRealTimers();
});

function isLoading(view: ScenarioView) {
  return (
    view.container
      .querySelector(".seed-contextual-floating-button__root")
      ?.className.includes("loading_true") ?? false
  );
}

describeScenarios(
  "contextual-floating-button",
  import.meta.glob("../src/contextual-floating-button/*.tsx", { eager: true }),
  {
    preview: mountOnly,
    solid: mountOnly,
    layer: mountOnly,
    "icon-only": mountOnly,
    "float-composition": mountOnly,
    loading: async (view) => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      await expectRenderSnapshot(
        () => fireEvent.tap(getByText(view, "시간이 걸리는 액션")),
        "start loading",
      );
      expect(isLoading(view)).toBe(true);
      await expectRenderSnapshot(() => vi.advanceTimersByTimeAsync(2000), "finish loading");
      expect(isLoading(view)).toBe(false);
    },
  },
);
