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

function checkedState(view: ScenarioView, label: string) {
  return getByLabel(view, label).getAttribute("accessibility-value");
}

/** 두 그룹이 같은 "제출" 버튼을 둔다. `index`번째 그룹의 버튼이다. */
function submitButton(view: ScenarioView, index: number) {
  const button = (view.getAllByText("제출") as HTMLElement[])[index];
  if (button === undefined) throw new Error(`Missing submit button ${index}`);
  return button;
}

describeScenarios("checkbox", import.meta.glob("../src/checkbox/*.tsx", { eager: true }), {
  preview: async (view) => {
    await tap(getByLabel(view, "디자인"), "check 디자인");
    await tap(getByLabel(view, "개발"), "uncheck 개발");
    expect([checkedState(view, "디자인"), checkedState(view, "개발")]).toEqual([
      "checked",
      "not checked",
    ]);
  },
  brand: mountOnly,
  neutral: mountOnly,
  size: mountOnly,
  weights: mountOnly,
  "long-label": mountOnly,
  checkmark: async (view) => {
    await tap(getByLabel(view, "regular"), "check custom composition");
    expect(checkedState(view, "regular")).toBe("checked");
  },
  indeterminate: async (view) => {
    await tap(getByLabel(view, "indeterminate"), "toggle indeterminate");
    // `indeterminate` prop이 고정이라 checked가 바뀌어도 mixed로 남는다.
    expect(checkedState(view, "indeterminate")).toBe("mixed");
  },
  disabled: async (view) => {
    await tap(getByLabel(view, "Disabled Checked, Square"), "tap disabled checked");
    await tap(getByLabel(view, "Disabled without Checked, Ghost"), "tap disabled unchecked");
    expect([
      checkedState(view, "Disabled Checked, Square"),
      checkedState(view, "Disabled without Checked, Ghost"),
    ]).toEqual(["checked", "not checked"]);
  },
  fieldset: async (view) => {
    await tap(submitButton(view, 0), "submit fruits with Apple");
    getByText(view, "Apple은 선택할 수 없습니다.");
    await tap(getByLabel(view, "Apple"), "uncheck Apple");
    await tap(submitButton(view, 0), "resubmit fruits");
    expect(view.queryByText("Apple은 선택할 수 없습니다.")).toBeNull();

    await tap(submitButton(view, 1), "submit terms without required");
    getByText(view, "필수 항목에 동의해 주세요.");
    await tap(getByLabel(view, "이용약관 동의 (필수)"), "agree terms");
    await tap(submitButton(view, 1), "resubmit terms");
    expect(view.queryByText("필수 항목에 동의해 주세요.")).toBeNull();
  },
  "value-changes": async (view) => {
    await tap(getByLabel(view, "Click me"), "check");
    expect(view.container.querySelector(".checkbox-preview__status")?.textContent).toBe(
      "onCheckedChange called: 1 times, last value: true",
    );
  },
});
