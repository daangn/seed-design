import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByLabel, mountOnly, type ScenarioView } from "./scenarios";

function tap(view: ScenarioView, label: string, hint: string) {
  return expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, label)), hint);
}

function stateOf(view: ScenarioView, label: string) {
  return getByLabel(view, label).getAttribute("accessibility-value");
}

function statuses(view: ScenarioView) {
  return Array.from(
    view.container.querySelectorAll(".chip-preview__status"),
    (status) => status.textContent,
  );
}

describeScenarios("chip", import.meta.glob("../src/chip/*.tsx", { eager: true }), {
  preview: async (view) => {
    await tap(view, "Toggle Chip", "toggle on");
    await tap(view, "Radio Chip 2", "select second radio");
    expect([stateOf(view, "Toggle Chip"), stateOf(view, "Radio Chip 2")]).toEqual([
      "checked",
      "selected",
    ]);
  },
  small: mountOnly,
  medium: mountOnly,
  large: mountOnly,
  solid: mountOnly,
  "outline-strong": mountOnly,
  "outline-weak": mountOnly,
  "prefix-icon": mountOnly,
  "prefix-avatar": mountOnly,
  "suffix-icon": mountOnly,
  "icon-only": async (view) => {
    await tap(view, "Receive notifications", "toggle on and swap icon");
    await tap(view, "10 seconds", "select second radio");
    expect([stateOf(view, "Receive notifications"), stateOf(view, "10 seconds")]).toEqual([
      "checked",
      "selected",
    ]);
  },
  "glass-effect": async (view) => {
    await tap(view, "Toggle 2", "toggle on");
    await tap(view, "Clear style", "switch to clear glass");
    await tap(view, "Interactive", "turn off interactive glass");
    expect([
      stateOf(view, "Toggle 2"),
      stateOf(view, "Clear style"),
      stateOf(view, "Interactive"),
    ]).toEqual(["checked", "checked", "not checked"]);
  },
  "value-changes": async (view) => {
    await tap(view, "Toggle Chip", "toggle on");
    await tap(view, "Radio 2", "select second radio");
    expect(statuses(view)).toEqual([
      "onCheckedChange called: 1 times, last value: true",
      "onValueChange called: 1 times, last value: option2",
    ]);
  },
});
