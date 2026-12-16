import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByText, type ScenarioView } from "./scenarios";

function getByClass(view: ScenarioView, className: string) {
  const element = view.container.querySelector(`.${className}`);
  if (element === null) throw new Error(`Missing element ".${className}"`);
  return element;
}

describeScenarios(
  "scale-feedback",
  import.meta.glob("../src/scale-feedback/*.tsx", { eager: true }),
  {
    "delayed-scroll": async (view) => {
      await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "5단 책장")), "tap item");
      await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "즉시")), "select no delay");

      expect(getByClass(view, "scale-feedback-example__status").textContent).toBe("선택: 5단 책장");
    },
    "self-and-content": async (view) => {
      const self = getByClass(view, "scale-feedback-example__self");
      const contentTrigger = getByClass(view, "scale-feedback-example__content-root");

      await expectRenderSnapshot(() => fireEvent.touchstart(self, {}), "press self");
      await expectRenderSnapshot(() => fireEvent.touchend(self, {}), "release self");
      await expectRenderSnapshot(() => fireEvent.touchstart(contentTrigger, {}), "press content");
      await expectRenderSnapshot(() => fireEvent.touchend(contentTrigger, {}), "release content");

      expect(self).not.toBeNull();
      expect(contentTrigger).not.toBeNull();
    },
  },
);
