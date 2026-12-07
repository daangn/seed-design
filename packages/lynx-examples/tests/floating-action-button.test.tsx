import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByLabel, type ScenarioView } from "./scenarios";

async function press(target: Element, hintLabel: string) {
  await expectRenderSnapshot(() => fireEvent.touchstart(target, {}), `press ${hintLabel}`);
  expect(target.className).toContain("pressed_true");
  await expectRenderSnapshot(() => fireEvent.touchend(target, {}), `release ${hintLabel}`);
  expect(target.className).not.toContain("pressed_true");
}

function getFab(view: ScenarioView, label: string) {
  const element = view.container.querySelector(
    `[class*="floating-action-button"][accessibility-label="${label}"]`,
  );
  if (element === null) throw new Error(`Missing FAB "${label}"`);
  return element;
}

function getSwitch(view: ScenarioView, label: string) {
  const element = view.container.querySelector(`[class*="switch"][accessibility-label="${label}"]`);
  if (element === null) throw new Error(`Missing Switch "${label}"`);
  return element;
}

describeScenarios(
  "floating-action-button",
  import.meta.glob("../src/floating-action-button/*.tsx", { eager: true }),
  {
    preview: (view) => press(getByLabel(view, "Example FAB"), "Example FAB"),
    extended: async (view) => {
      const fab = getFab(view, "Extended");
      const toggle = getSwitch(view, "Extended");
      expect(fab.className).toContain("extended_true");

      await expectRenderSnapshot(() => fireEvent.tap(toggle), "collapse");
      expect(fab.className).toContain("extended_false");

      await expectRenderSnapshot(() => fireEvent.tap(toggle), "expand");
      expect(fab.className).toContain("extended_true");

      await press(fab, "Extended");
    },
    "float-composition": (view) => press(getByLabel(view, "알림 설정"), "알림 설정"),
    "glass-effect": async (view) => {
      const clearSwitch = getByLabel(view, "Clear style");
      const interactiveSwitch = getByLabel(view, "Interactive");
      const fab = getByLabel(view, "Glass");

      await expectRenderSnapshot(() => fireEvent.tap(clearSwitch), "enable clear style");
      expect(clearSwitch.getAttribute("accessibility-value")).toBe("checked");

      await expectRenderSnapshot(() => fireEvent.tap(interactiveSwitch), "disable interactive");
      expect(interactiveSwitch.getAttribute("accessibility-value")).not.toBe("checked");

      await press(fab, "Glass");
    },
  },
);
