import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByLabel, type ScenarioView } from "./scenarios";

function isExpanded(view: ScenarioView, title: string) {
  return getByLabel(view, title).getAttribute("accessibility-value") === "펼쳐짐";
}

/** `title` trigger를 탭하고 측정 뒤 펼침 상태가 `expanded`인지 확인한다. */
async function tapTrigger(view: ScenarioView, title: string, hint: string, expanded: boolean) {
  await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, title)), hint);
  expect(isExpanded(view, title)).toBe(expanded);
}

/** 접힌 항목을 펼친 뒤 다시 접는다. 단일 선택 accordion의 기본 동작이다. */
async function expandAndCollapse(view: ScenarioView, title: string) {
  await tapTrigger(view, title, `expand ${title}`, true);
  await tapTrigger(view, title, `collapse ${title}`, false);
}

/** 단일 선택에서 다른 항목을 펼치면 앞 항목이 접힌다. */
async function switchItem(view: ScenarioView, from: string, to: string) {
  await tapTrigger(view, to, `switch to ${to}`, true);
  expect(isExpanded(view, from)).toBe(false);
}

describeScenarios("accordion", import.meta.glob("../src/accordion/*.tsx", { eager: true }), {
  preview: async (view) => {
    const contentInner = view.container.querySelector(".seed-accordion__contentInner");
    if (contentInner === null) throw new Error("Missing accordion content");
    await expectRenderSnapshot(
      () => fireEvent.layoutchange(contentInner, { height: 84 }),
      "measure content",
    );
    await expectRenderSnapshot(
      () => fireEvent.layoutchange(contentInner, { height: 84 }),
      "measure same content again",
    );
    await expandAndCollapse(view, "아코디언 항목 1");
    await tapTrigger(view, "아코디언 항목 1", "expand 아코디언 항목 1 again", true);
    await switchItem(view, "아코디언 항목 1", "아코디언 항목 2");
  },
  inline: (view) => expandAndCollapse(view, "아코디언 항목 1"),
  separated: (view) => expandAndCollapse(view, "아코디언 항목 1"),
  "with-description": (view) => expandAndCollapse(view, "아코디언 항목 1"),
  "with-prefix-icon": (view) => expandAndCollapse(view, "배송 방법"),
  "custom-content": (view) => expandAndCollapse(view, "배송 안내"),
  size: async (view) => {
    const [medium, large] = view.container.querySelectorAll(".seed-accordion__trigger");
    if (medium === undefined || large === undefined) throw new Error("Missing accordion triggers");
    await expectRenderSnapshot(() => fireEvent.tap(medium), "expand medium");
    await expectRenderSnapshot(() => fireEvent.tap(large), "expand large");
    expect(medium.getAttribute("accessibility-value")).toBe("펼쳐짐");
    expect(large.getAttribute("accessibility-value")).toBe("펼쳐짐");
  },
  "default-expanded": async (view) => {
    expect(isExpanded(view, "아코디언 항목 1")).toBe(true);
    await tapTrigger(view, "아코디언 항목 1", "collapse default item", false);
    await tapTrigger(view, "아코디언 항목 2", "expand 아코디언 항목 2", true);
  },
  multiple: async (view) => {
    await tapTrigger(view, "아코디언 항목 3", "expand third alongside open items", true);
    expect(isExpanded(view, "아코디언 항목 1")).toBe(true);
    expect(isExpanded(view, "아코디언 항목 2")).toBe(true);
    await tapTrigger(view, "아코디언 항목 1", "collapse first", false);
    expect(isExpanded(view, "아코디언 항목 3")).toBe(true);
  },
  disabled: async (view) => {
    await tapTrigger(view, "비활성화된 항목", "tap disabled", false);
    const [first] = view.container.querySelectorAll('[accessibility-label="활성화된 항목"]');
    if (first === undefined) throw new Error("Missing enabled trigger");
    await expectRenderSnapshot(() => fireEvent.tap(first), "expand enabled");
    expect(first.getAttribute("accessibility-value")).toBe("펼쳐짐");
  },
  controlled: async (view) => {
    await switchItem(view, "아코디언 항목 1", "아코디언 항목 2");
    await tapTrigger(view, "아코디언 항목 2", "collapse 아코디언 항목 2", false);
  },
  "controlled-required-open": async (view) => {
    await tapTrigger(view, "주문 전 확인 사항", "tap open item (rejected)", true);
    await switchItem(view, "주문 전 확인 사항", "배송 일정");
  },
  "value-changes": async (view) => {
    await tapTrigger(view, "결제 수단", "expand 결제 수단", true);
    expect(view.getByText('values: ["shipping","payment"]')).toBeTruthy();
    await tapTrigger(view, "배송 옵션", "collapse 배송 옵션", false);
    expect(view.getByText('values: ["payment"]')).toBeTruthy();
  },
});
