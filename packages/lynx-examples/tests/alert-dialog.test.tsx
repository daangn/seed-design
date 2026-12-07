import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByText, type ScenarioView } from "./scenarios";

function openContents(view: ScenarioView) {
  return view.container.querySelectorAll(".seed-alert-dialog__content").length;
}

function tap(target: Element, hint: string) {
  return expectRenderSnapshot(() => fireEvent.tap(target), hint);
}

/** `trigger`로 열고 footer action `close`로 닫는다. 측정 뒤 열림·닫힘을 확인한다. */
async function openAndClose(view: ScenarioView, trigger = "열기", close = "취소") {
  await tap(getByText(view, trigger), "open");
  expect(openContents(view)).toBe(1);
  await tap(getByText(view, close), `close with ${close}`);
  expect(openContents(view)).toBe(0);
}

describeScenarios("alert-dialog", import.meta.glob("../src/alert-dialog/*.tsx", { eager: true }), {
  preview: (view) => openAndClose(view),
  neutral: (view) => openAndClose(view),
  critical: (view) => openAndClose(view, "열기", "확인"),
  single: (view) => openAndClose(view, "열기", "확인"),
  "long-content": (view) => openAndClose(view),
  portalled: (view) => openAndClose(view),
  wrap: (view) => openAndClose(view, "열기", "긴 레이블 예시"),
  "skip-animation": (view) => openAndClose(view, "애니메이션 없이 열기"),
  controlled: async (view) => {
    await openAndClose(view);
    expect(view.container.textContent).toContain("열림 상태: false");
  },
  nonpreferred: async (view) => {
    await tap(getByText(view, "열기"), "open");
    expect(openContents(view)).toBe(1);
    const [primary] = view.getAllByText("라벨") as HTMLElement[];
    await tap(primary!, "close with primary action");
    expect(openContents(view)).toBe(0);
  },
  "prevent-close": async (view) => {
    await tap(getByText(view, "열기"), "open");
    await tap(getByText(view, "확인"), "confirm while close is prevented");
    expect(openContents(view)).toBe(1);
    await tap(getByText(view, "닫힘 허용"), "allow close");
    await tap(getByText(view, "확인"), "close");
    expect(openContents(view)).toBe(0);
  },
});
