import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByLabel, getByText, type ScenarioView } from "./scenarios";

function openContents(view: ScenarioView) {
  return view.container.querySelectorAll(".seed-dialog__content").length;
}

function tap(view: ScenarioView, target: Element, hint: string) {
  return expectRenderSnapshot(() => fireEvent.tap(target), hint);
}

/** `trigger`로 열고 `close`(footer action 텍스트 또는 닫기 버튼)로 닫는다. 측정 뒤 열림·닫힘을 확인한다. */
async function openAndClose(view: ScenarioView, trigger: string, close = "취소") {
  await tap(view, getByText(view, trigger), `open ${trigger}`);
  expect(openContents(view)).toBe(1);
  const closeTarget = close === "닫기" ? getByLabel(view, close) : getByText(view, close);
  await tap(view, closeTarget, `close ${trigger}`);
  expect(openContents(view)).toBe(0);
}

describeScenarios("dialog", import.meta.glob("../src/dialog/*.tsx", { eager: true }), {
  preview: (view) => openAndClose(view, "Open Dialog"),
  trigger: (view) => openAndClose(view, "Open"),
  "footer-layout": (view) => openAndClose(view, "Footer 레이아웃"),
  "long-content": (view) => openAndClose(view, "Open Dialog"),
  portalled: (view) => openAndClose(view, "열기"),
  controlled: (view) => openAndClose(view, "열기"),
  body: async (view) => {
    await openAndClose(view, "짧은 본문 (스크롤 없음)");
    await openAndClose(view, "긴 본문 (스크롤 적용)");
  },
  "custom-body": async (view) => {
    await openAndClose(view, "maxHeight 200px");
    await openAndClose(view, "minHeight + 가운데 정렬");
    await openAndClose(view, "paddingX 0");
  },
  size: async (view) => {
    await openAndClose(view, "Medium Dialog");
    await openAndClose(view, "Large Dialog");
  },
  "show-close-button": async (view) => {
    await openAndClose(view, "닫기 액션 있음", "닫기");
    await openAndClose(view, "닫기 액션 없음");
  },
  "prevent-close": async (view) => {
    await tap(view, getByText(view, "열기"), "open");
    await tap(view, getByText(view, "확인"), "confirm while close is prevented");
    expect(openContents(view)).toBe(1);
    await tap(view, getByText(view, "전환"), "allow close");
    await tap(view, getByText(view, "확인"), "close");
    expect(openContents(view)).toBe(0);
  },
});
