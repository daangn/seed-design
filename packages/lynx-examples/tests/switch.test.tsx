import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-vitest-config/renders";

import { describeScenarios, getByLabel, mountOnly, type ScenarioView } from "./scenarios";

function tapSwitch(view: ScenarioView, label: string, hint: string) {
  return expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, label)), hint);
}

describeScenarios("switch", import.meta.glob("../src/switch/*.tsx", { eager: true }), {
  preview: (view) => tapSwitch(view, "Switch", "toggle off"),
  brand: mountOnly,
  neutral: mountOnly,
  sizes: mountOnly,
  "long-label": mountOnly,
  switchmark: (view) => tapSwitch(view, "regular", "toggle custom composition on"),
  disabled: async (view) => {
    await tapSwitch(view, "Not Checked (Brand)", "tap disabled");
    await tapSwitch(view, "Disable switches", "enable all");
  },
  "value-changes": (view) => tapSwitch(view, "Click me", "toggle on"),
});
