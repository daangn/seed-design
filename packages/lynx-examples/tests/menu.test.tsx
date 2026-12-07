import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByLabel, getByText, type ScenarioView } from "./scenarios";

function openContents(view: ScenarioView) {
  return view.container.querySelectorAll(".seed-menu__content").length;
}

function getBackdrop(view: ScenarioView) {
  const backdrop = view.container.querySelector(".seed-menu__positioner > view > view");
  if (backdrop === null) throw new Error("Missing menu backdrop");
  return backdrop;
}

function tap(target: Element, hint: string) {
  return expectRenderSnapshot(() => fireEvent.tap(target), hint);
}

async function openAndSelect(view: ScenarioView, trigger = "열기", item = "추가") {
  await tap(getByText(view, trigger), `open ${trigger}`);
  expect(openContents(view)).toBe(1);
  await tap(getByLabel(view, item), `select ${item}`);
  expect(openContents(view)).toBe(0);
}

describeScenarios("menu", import.meta.glob("../src/menu/*.tsx", { eager: true }), {
  preview: (view) => openAndSelect(view, "열기", "라이브러리에 추가"),
  anchor: async (view) => {
    await tap(getByLabel(view, "메뉴"), "open by switch");
    expect(openContents(view)).toBe(1);
    await tap(getBackdrop(view), "tap backdrop ignored");
    expect(openContents(view)).toBe(1);
    await tap(getByLabel(view, "추가"), "close by item");
    expect(openContents(view)).toBe(0);
  },
  container: async (view) => {
    await tap(getByText(view, "window에 열기"), "open");
    expect(openContents(view)).toBe(1);
    await tap(getByLabel(view, "추가"), "select item");
    expect(openContents(view)).toBe(0);
    expect(view.container.textContent).toContain("마지막 닫힘 이유: itemClick");
    await tap(getByText(view, "아래 버튼 0"), "tap underlying button");
    expect(view.container.textContent).toContain("아래 버튼 1");
  },
  disabled: async (view) => {
    await tap(getByText(view, "열기"), "open");
    expect(openContents(view)).toBe(1);
    await tap(getByLabel(view, "수정"), "tap disabled item");
    expect(openContents(view)).toBe(1);
    await tap(getByLabel(view, "추가"), "select enabled item");
    expect(openContents(view)).toBe(0);
  },
  "match-reference-width": (view) => openAndSelect(view),
  "open-change-reason": async (view) => {
    await tap(getByText(view, "열기"), "open by trigger");
    expect(openContents(view)).toBe(1);
    expect(view.container.textContent).toContain("마지막 열림 이유: trigger");
    await tap(getByLabel(view, "추가"), "close by item");
    expect(openContents(view)).toBe(0);
    expect(view.container.textContent).toContain("마지막 닫힘 이유: itemClick");
    await tap(getByText(view, "열기"), "reopen by trigger");
    expect(openContents(view)).toBe(1);
    await tap(getBackdrop(view), "close by backdrop");
    expect(openContents(view)).toBe(0);
    expect(view.container.textContent).toContain("마지막 닫힘 이유: interactOutside");
  },
  placement: async (view) => {
    for (const placement of [
      "top-end",
      "top",
      "top-start",
      "left-end",
      "right-end",
      "left",
      "right",
      "left-start",
      "right-start",
      "bottom-end",
      "bottom",
      "bottom-start",
    ]) {
      await openAndSelect(view, placement);
    }
  },
  size: async (view) => {
    await openAndSelect(view, "Medium");
    await openAndSelect(view, "Small");
    await openAndSelect(view, "Responsive");
  },
  tone: (view) => openAndSelect(view, "열기", "삭제"),
  "with-description": (view) => openAndSelect(view, "열기", "라이브러리에 추가"),
});
