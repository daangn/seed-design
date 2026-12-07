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

function statusText(view: ScenarioView) {
  return view.container.querySelector(".app-bar-preview__status")?.textContent;
}

describeScenarios("app-bar", import.meta.glob("../src/app-bar/*.tsx", { eager: true }), {
  preview: mountOnly,
  "platform-layouts": mountOnly,
  "title-and-subtitle": mountOnly,
  "left-and-right-actions": async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "뒤로")), "tap back");
    expect(statusText(view)).toBe("마지막 액션: 뒤로");
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "닫기")), "tap close");
    expect(statusText(view)).toBe("마지막 액션: 닫기");
  },
  "multiple-actions": async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "뒤로")), "tap back");
    expect(statusText(view)).toBe("마지막 액션: 뒤로");
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "알림")), "tap notification");
    expect(statusText(view)).toBe("마지막 액션: 알림");
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "검색")), "tap search");
    expect(statusText(view)).toBe("마지막 액션: 검색");
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "닫기")), "tap close");
    expect(statusText(view)).toBe("마지막 액션: 닫기");
    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "검색·닫기 숨기기")),
      "hide extra actions",
    );
    expect(view.queryByText("검색·닫기 표시")).not.toBeNull();
    await expectRenderSnapshot(
      () => fireEvent.tap(getByText(view, "검색·닫기 표시")),
      "show extra actions",
    );
    expect(view.queryByText("검색·닫기 숨기기")).not.toBeNull();
  },
  "text-button": async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "취소")), "tap cancel");
    expect(statusText(view)).toBe("마지막 액션: 취소");
    await expectRenderSnapshot(() => fireEvent.tap(getByText(view, "완료")), "tap done");
    expect(statusText(view)).toBe("마지막 액션: 완료");
  },
  transparent: async (view) => {
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "뒤로")), "tap back");
    expect(view.queryByText("뒤로 버튼을 눌렀습니다")).not.toBeNull();
    await expectRenderSnapshot(() => fireEvent.tap(getByLabel(view, "닫기")), "tap close");
    expect(view.queryByText("닫기 버튼을 눌렀습니다")).not.toBeNull();
  },
});
