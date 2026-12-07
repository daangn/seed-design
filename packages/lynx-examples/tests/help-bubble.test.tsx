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

function openContents(view: ScenarioView) {
  return view.container.querySelectorAll(".seed-help-bubble__content").length;
}

function getCloseButtons(view: ScenarioView) {
  return Array.from(view.container.querySelectorAll('[accessibility-label="닫기"]'));
}

function tap(target: Element, hint: string) {
  return expectRenderSnapshot(() => fireEvent.tap(target), hint);
}

describeScenarios("help-bubble", import.meta.glob("../src/help-bubble/*.tsx", { eager: true }), {
  description: mountOnly,
  flip: mountOnly,
  "line-breaks": mountOnly,
  placement: mountOnly,
  "title-only": mountOnly,
  preview: async (view) => {
    expect(openContents(view)).toBe(1);
    await tap(getByLabel(view, "도움말"), "close");
    expect(openContents(view)).toBe(0);
    await tap(getByLabel(view, "도움말"), "reopen");
    expect(openContents(view)).toBe(1);
  },
  "close-button": async (view) => {
    expect(openContents(view)).toBe(1);
    await tap(getByLabel(view, "닫기"), "close");
    expect(openContents(view)).toBe(0);
    await tap(getByText(view, "토글"), "reopen");
    expect(openContents(view)).toBe(1);
  },
  "close-on-interact-outside": async (view) => {
    expect(openContents(view)).toBe(2);
    const [first, second] = view.getAllByText("토글") as HTMLElement[];
    if (!first || !second) throw new Error("Expected two toggle buttons");
    await tap(first, "close top");
    expect(openContents(view)).toBe(1);
    await tap(first, "reopen top");
    expect(openContents(view)).toBe(2);
    await tap(second, "close bottom");
    expect(openContents(view)).toBe(1);
    await tap(second, "reopen bottom");
    expect(openContents(view)).toBe(2);
  },
  anchor: async (view) => {
    expect(openContents(view)).toBe(2);
    const [uncontrolledClose] = getCloseButtons(view);
    if (!uncontrolledClose) throw new Error("Expected close button");
    await tap(uncontrolledClose, "close uncontrolled");
    expect(openContents(view)).toBe(1);
    await tap(getByLabel(view, "열림"), "close controlled by switch");
    expect(openContents(view)).toBe(0);
    await tap(getByLabel(view, "열림"), "reopen controlled by switch");
    expect(openContents(view)).toBe(1);
  },
  trigger: async (view) => {
    expect(openContents(view)).toBe(2);
    const [uncontrolledToggle] = view.getAllByText("토글") as HTMLElement[];
    if (!uncontrolledToggle) throw new Error("Expected toggle button");
    await tap(uncontrolledToggle, "close uncontrolled");
    expect(openContents(view)).toBe(1);
    await tap(uncontrolledToggle, "reopen uncontrolled");
    expect(openContents(view)).toBe(2);
    const [, controlledClose] = getCloseButtons(view);
    if (!controlledClose) throw new Error("Expected controlled close button");
    await tap(controlledClose, "close controlled");
    expect(openContents(view)).toBe(1);
    await tap(getByLabel(view, "열림"), "reopen controlled by switch");
    expect(openContents(view)).toBe(2);
  },
  portalled: async (view) => {
    expect(openContents(view)).toBe(2);
    await tap(getByText(view, "아래 버튼 0"), "tap underlying button");
    expect(view.container.textContent).toContain("아래 버튼 1");
    const [first, second] = view.getAllByText("window") as HTMLElement[];
    if (!first || !second) throw new Error("Expected two window buttons");
    await tap(first, "close first");
    expect(openContents(view)).toBe(1);
    await tap(first, "reopen first");
    expect(openContents(view)).toBe(2);
    await tap(second, "close second");
    expect(openContents(view)).toBe(1);
    await tap(second, "reopen second");
    expect(openContents(view)).toBe(2);
  },
  width: async (view) => {
    expect(openContents(view)).toBe(1);
    await tap(getByText(view, "300px"), "set width 300px");
    await tap(getByText(view, "none"), "set maxWidth none");
    expect(openContents(view)).toBe(1);
  },
  "z-index-offset": async (view) => {
    expect(view.container.textContent).toContain("default: 99, current: 104");
    await tap(getByText(view, "2"), "set offset 2");
    expect(view.container.textContent).toContain("default: 99, current: 101");
    await tap(getByText(view, "4"), "set offset 4");
    expect(view.container.textContent).toContain("default: 99, current: 103");
  },
});
