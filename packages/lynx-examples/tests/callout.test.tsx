import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByLabel, mountOnly } from "./scenarios";

describeScenarios("callout", import.meta.glob("../src/callout/*.tsx", { eager: true }), {
  preview: async (view) => {
    const actionable = view.container.querySelector('[class*="interactive_true"]');
    if (actionable === null) throw new Error("Missing ActionableCallout");

    await expectRenderSnapshot(() => fireEvent.touchstart(actionable, {}), "press actionable");
    expect(actionable.className).toContain("pressed_true");

    await expectRenderSnapshot(() => fireEvent.touchend(actionable, {}), "release actionable");
    expect(actionable.className).not.toContain("pressed_true");

    const closeButton = getByLabel(view, "닫기");
    await expectRenderSnapshot(() => fireEvent.tap(closeButton), "dismiss");
    expect(view.container.querySelector('[accessibility-label="닫기"]')).toBeNull();
  },
  neutral: mountOnly,
  informative: mountOnly,
  positive: mountOnly,
  warning: mountOnly,
  critical: mountOnly,
  magic: mountOnly,
  "text-only": mountOnly,
  "with-icon": mountOnly,
  "with-title-text": mountOnly,
  "with-link-label": mountOnly,
  "with-all": mountOnly,
});
