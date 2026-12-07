import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByLabel, getByText, type ScenarioView } from "./scenarios";

function tap(target: Element, hint: string) {
  return expectRenderSnapshot(() => fireEvent.tap(target), hint);
}

/** `group`(accessibility-label) 안의 `label` 항목. 같은 이름의 항목이 다른 그룹에 있을 수 있다. */
function item(view: ScenarioView, group: string, label: string) {
  const element = getByLabel(view, group).querySelector(`[accessibility-label="${label}"]`);
  if (element === null) throw new Error(`Missing item "${label}" in "${group}"`);
  return element;
}

function selected(view: ScenarioView, group: string) {
  return getByLabel(view, group)
    .querySelector('[accessibility-value="selected"]')
    ?.getAttribute("accessibility-label");
}

describeScenarios(
  "segmented-control",
  import.meta.glob("../src/segmented-control/*.tsx", { eager: true }),
  {
    preview: async (view) => {
      await tap(item(view, "Sort by", "New"), "select New");
      expect(selected(view, "Sort by")).toBe("New");
    },
    "long-label": async (view) => {
      await tap(item(view, "정렬 기준", "인기 많은 순"), "select last");
      expect(selected(view, "정렬 기준")).toBe("인기 많은 순");
    },
    "fixed-width": async (view) => {
      await tap(item(view, "Sort by", "Hot"), "select Hot in wide");
      await tap(item(view, "Trip Type", "Multi-City Journey"), "select notified item in narrow");
      expect([selected(view, "Sort by"), selected(view, "Trip Type")]).toEqual([
        "Hot",
        "Multi-City Journey",
      ]);
    },
    disabled: async (view) => {
      await tap(item(view, "Sort by", "New"), "tap item in disabled group");
      await tap(item(view, "Pasta", "Pesto"), "tap disabled item");
      expect([selected(view, "Sort by"), selected(view, "Pasta")]).toEqual(["Hot", "Marinara"]);
      await tap(item(view, "Pasta", "Carbonara"), "select enabled item");
      expect(selected(view, "Pasta")).toBe("Carbonara");
    },
    notification: async (view) => {
      await tap(item(view, "Billing Method", "Annual"), "select Annual and clear notification");
      expect(selected(view, "Billing Method")).toBe("Annual");
      await tap(getByText(view, "Reset Notification"), "reset notification");
      await tap(item(view, "Billing Method", "Monthly"), "select Monthly");
      expect(selected(view, "Billing Method")).toBe("Monthly");
    },
    "value-changes": async (view) => {
      await tap(item(view, "Sort by", "New"), "select New");
      expect(view.container.querySelector(".segmented-control-example__status")?.textContent).toBe(
        "onValueChange called: 1 times, last value: new",
      );
    },
  },
);
