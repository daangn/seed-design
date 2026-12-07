import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import {
  describeScenarios,
  getByLabel,
  getByText,
  mountOnly,
  type ScenarioView,
} from "./scenarios";

function tap(target: Element, hint: string) {
  return expectRenderSnapshot(() => fireEvent.tap(target), hint);
}

function selectedState(view: ScenarioView, label: string) {
  return getByLabel(view, label).getAttribute("accessibility-value");
}

/** 두 그룹이 같은 "제출" 버튼을 둔다. `index`번째 그룹의 버튼이다. */
function submitButton(view: ScenarioView, index: number) {
  const button = (view.getAllByText("제출") as HTMLElement[])[index];
  if (button === undefined) throw new Error(`Missing submit button ${index}`);
  return button;
}

describeScenarios("radio-group", import.meta.glob("../src/radio-group/*.tsx", { eager: true }), {
  preview: async (view) => {
    await tap(getByLabel(view, "Banana"), "select Banana");
    expect(selectedState(view, "Banana")).toBe("selected");
  },
  brand: mountOnly,
  neutral: mountOnly,
  size: mountOnly,
  weights: mountOnly,
  "long-label": mountOnly,
  radiomark: async (view) => {
    await tap(getByLabel(view, "bold"), "select custom composition");
    expect(selectedState(view, "bold")).toBe("selected");
  },
  disabled: async (view) => {
    await tap(getByLabel(view, "Disabled option"), "tap disabled item");
    expect(selectedState(view, "Disabled option")).toBe("not selected");
    await tap(getByLabel(view, "Another active option"), "select active item");
    expect(selectedState(view, "Another active option")).toBe("selected");
  },
  "radio-group-field": async (view) => {
    await tap(submitButton(view, 0), "submit contact with email");
    getByText(view, "이메일은 선택할 수 없습니다.");
    await tap(getByLabel(view, "전화"), "select 전화");
    await tap(submitButton(view, 0), "resubmit contact");
    expect(view.queryByText("이메일은 선택할 수 없습니다.")).toBeNull();

    await tap(getByLabel(view, "옵션 2"), "tap disabled 옵션 2");
    await tap(submitButton(view, 1), "submit option with 옵션 1");
    getByText(view, "옵션 1은 선택할 수 없습니다.");
    await tap(getByLabel(view, "옵션 3"), "select 옵션 3");
    await tap(submitButton(view, 1), "resubmit option");
    expect(view.queryByText("옵션 1은 선택할 수 없습니다.")).toBeNull();
  },
  "value-changes": async (view) => {
    await tap(getByLabel(view, "Banana"), "select Banana");
    expect(view.container.querySelector(".radio-group-preview__status")?.textContent).toBe(
      "onValueChange called: 1 times, last value: banana",
    );
  },
});
