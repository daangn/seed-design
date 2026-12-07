import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByLabel, getByText, mountOnly } from "./scenarios";

describeScenarios("page-banner", import.meta.glob("../src/page-banner/*.tsx", { eager: true }), {
  preview: async (view) => {
    const actionable = getByLabel(view, "새로운 소식 확인");

    await expectRenderSnapshot(() => fireEvent.touchstart(actionable, {}), "press actionable");
    expect(actionable.className).toContain("pressed_true");

    await expectRenderSnapshot(() => fireEvent.touchend(actionable, {}), "release actionable");
    expect(actionable.className).not.toContain("pressed_true");

    const closeButton = getByLabel(view, "닫기");
    await expectRenderSnapshot(
      () => fireEvent.tap(closeButton, { eventType: "catchEvent" }),
      "dismiss",
    );
    expect(view.queryByText("닫을 수 있는 안내 메시지예요.")).toBeNull();
  },
  neutral: mountOnly,
  informative: mountOnly,
  positive: mountOnly,
  warning: mountOnly,
  critical: mountOnly,
  magic: mountOnly,
  "with-button": async (view) => {
    const button = getByText(view, "자세히 보기");
    await expectRenderSnapshot(
      () => fireEvent.tap(button, { eventType: "catchEvent" }),
      "tap button",
    );
    expect(view.queryByText("자세히 보기")).not.toBeNull();
  },
  "extend-safe-area": async (view) => {
    const extendSwitch = getByLabel(view, "안전 영역까지 확장");
    await expectRenderSnapshot(() => fireEvent.tap(extendSwitch), "enable extendSafeAreaX");
    expect(view.queryByText("확장 후 (TO BE) · extendSafeAreaX=true")).not.toBeNull();

    const actionable = getByText(view, "눌러서 배너의 움직임을 확인해 보세요.");
    await expectRenderSnapshot(() => fireEvent.tap(actionable), "tap actionable banner");
    expect(view.queryByText("배너를 1번 눌렀어요.")).not.toBeNull();
  },
});
