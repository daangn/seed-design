import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByLabel, getByText, type ScenarioView } from "./scenarios";

function openContents(view: ScenarioView) {
  return view.container.querySelectorAll(".seed-select__content--open_true").length;
}

function getOpenContent(view: ScenarioView) {
  const content = view.container.querySelector(".seed-select__content--open_true");
  if (content === null) throw new Error("Missing open .seed-select__content");
  return content;
}

function getOpenItem(view: ScenarioView, label: string) {
  const item = getOpenContent(view).querySelector(`[accessibility-label="${label}"]`);
  if (item === null) throw new Error(`Missing open select item "${label}"`);
  return item;
}

function getOpenBackdrop(view: ScenarioView) {
  const backdrop = view.container.querySelector(
    ".seed-select__positioner--open_true > view > view",
  );
  if (backdrop === null) throw new Error("Missing open select backdrop");
  return backdrop;
}

function getTriggers(view: ScenarioView) {
  return Array.from(view.container.querySelectorAll(".seed-select-trigger__root"));
}

function tap(target: Element, hint: string) {
  return expectRenderSnapshot(() => fireEvent.tap(target), hint);
}

async function openAndSelect(view: ScenarioView, trigger: Element, item: string, prefix = "") {
  const label = prefix ? `${prefix} ` : "";
  await tap(trigger, `${label}open`);
  expect(openContents(view)).toBe(1);
  await tap(getOpenItem(view, item), `${label}select ${item}`);
  expect(openContents(view)).toBe(0);
}

describeScenarios("select", import.meta.glob("../src/select/*.tsx", { eager: true }), {
  preview: (view) => openAndSelect(view, getByLabel(view, "과일"), "바나나"),
  container: async (view) => {
    await openAndSelect(view, getByLabel(view, "과일"), "바나나");
    expect(view.container.textContent).toContain("마지막 닫힘 이유: itemSelect");
    await tap(getByText(view, "아래 버튼 0"), "tap underlying button");
    expect(view.container.textContent).toContain("아래 버튼 1");
  },
  controlled: async (view) => {
    await openAndSelect(view, getByLabel(view, "과일"), "바나나");
    expect(view.container.textContent).toContain("선택된 값: banana");
  },
  "controlled-open": async (view) => {
    await tap(getByText(view, "목록 열기"), "open by button");
    expect(openContents(view)).toBe(1);
    expect(view.container.textContent).toContain("목록 상태: 열림");
    await tap(getOpenBackdrop(view), "close by backdrop");
    expect(openContents(view)).toBe(0);
    expect(view.container.textContent).toContain("목록 상태: 닫힘");
    await openAndSelect(view, getByLabel(view, "과일"), "바나나", "trigger");
    expect(view.container.textContent).toContain("목록 상태: 닫힘");
  },
  "custom-label": async (view) => {
    await tap(getByLabel(view, "이동 수단"), "open");
    expect(openContents(view)).toBe(1);
    await tap(getOpenItem(view, "자동차"), "tap disabled item");
    expect(openContents(view)).toBe(1);
    await tap(getOpenItem(view, "자전거"), "select enabled item");
    expect(openContents(view)).toBe(0);
  },
  disabled: async (view) => {
    await tap(getByLabel(view, "과일"), "open");
    expect(openContents(view)).toBe(1);
    await tap(getOpenItem(view, "바나나"), "tap disabled item");
    expect(openContents(view)).toBe(1);
    await tap(getOpenItem(view, "체리"), "select enabled item");
    expect(openContents(view)).toBe(0);
    await tap(getByLabel(view, "비활성 과일"), "tap disabled trigger");
    expect(openContents(view)).toBe(0);
  },
  field: async (view) => {
    const [first, second] = getTriggers(view);
    if (!first || !second) throw new Error("Expected two select triggers");
    await openAndSelect(view, first, "바나나", "default");
    await openAndSelect(view, second, "체리", "invalid");
  },
  "format-value": async (view) => {
    const [first, second] = getTriggers(view);
    if (!first || !second) throw new Error("Expected two select triggers");
    await tap(first, "comma open");
    expect(openContents(view)).toBe(1);
    await tap(getOpenItem(view, "체리"), "comma toggle 체리");
    expect(openContents(view)).toBe(1);
    await tap(getOpenBackdrop(view), "comma close");
    expect(openContents(view)).toBe(0);

    await tap(second, "summary open");
    expect(openContents(view)).toBe(1);
    await tap(getOpenItem(view, "체리"), "summary toggle 체리");
    expect(openContents(view)).toBe(1);
    await tap(getOpenBackdrop(view), "summary close");
    expect(openContents(view)).toBe(0);
  },
  groups: (view) => openAndSelect(view, getByLabel(view, "지역"), "파리"),
  "long-list": (view) => openAndSelect(view, getByLabel(view, "예약 시간"), "14:30"),
  multiple: async (view) => {
    await tap(getByLabel(view, "과일"), "open");
    expect(openContents(view)).toBe(1);
    await tap(getOpenItem(view, "바나나"), "select 바나나");
    expect(openContents(view)).toBe(1);
    await tap(getOpenItem(view, "사과"), "deselect 사과");
    expect(openContents(view)).toBe(1);
    await tap(getOpenBackdrop(view), "close");
    expect(openContents(view)).toBe(0);
  },
  "open-change-reason": async (view) => {
    await tap(getByLabel(view, "과일"), "open by trigger");
    expect(openContents(view)).toBe(1);
    expect(view.container.textContent).toContain("마지막 열림 이유: trigger");
    await tap(getOpenItem(view, "바나나"), "close by item");
    expect(openContents(view)).toBe(0);
    expect(view.container.textContent).toContain("마지막 닫힘 이유: itemSelect");
    await tap(getByLabel(view, "과일"), "reopen by trigger");
    expect(openContents(view)).toBe(1);
    await tap(getOpenBackdrop(view), "close by backdrop");
    expect(openContents(view)).toBe(0);
    expect(view.container.textContent).toContain("마지막 닫힘 이유: interactOutside");
  },
  placement: (view) => openAndSelect(view, getByLabel(view, "과일"), "바나나"),
  size: async (view) => {
    await openAndSelect(view, getByLabel(view, "과일 (large)"), "바나나", "large");
    await openAndSelect(view, getByLabel(view, "과일 (medium)"), "바나나", "medium");
  },
  "with-description": (view) => openAndSelect(view, getByLabel(view, "배송 방법"), "빠른 배송"),
  "with-prefix-icon": (view) => openAndSelect(view, getByLabel(view, "공유 대상"), "전체 공개"),
});
